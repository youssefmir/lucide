import { HAZARD_QUERIES, toHazards, type Detection, type Hazard, type ScanRequest, type ScanResponse } from './hazards'
import { maskOutline } from './masks'

// The worker receives a local File. Network requests only fetch model assets.
const TRANSFORMERS_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1'
const DETECTOR_MODEL = 'Xenova/owlvit-base-patch32'
const SEGMENTER_MODEL = 'Xenova/slimsam-77-uniform'
const SEGMENTER_REVISION = '7c8459c48dabad6291b384c97be46c451c25d6c4'

type Detector = {
  (photo: unknown, queries: string[], options: { percentage: boolean; threshold: number }): Promise<Detection[]>
  dispose(): Promise<void>
}

interface PhotoImage {
  width: number
  height: number
  resize(width: number, height: number): Promise<PhotoImage>
}

interface MaskTensor {
  dims: number[]
  data: ArrayLike<number>
  slice(...ranges: Array<[number, number] | null>): MaskTensor
}

type ImageSizes = [number, number][]
interface SegmentationInputs {
  original_sizes: ImageSizes
  reshaped_input_sizes: ImageSizes
}

interface MaskProcessor {
  (image: PhotoImage, prompts: {
    input_boxes: number[][][]
    input_points: number[][][][]
    input_labels: number[][][]
  }): Promise<SegmentationInputs>
  post_process_masks(masks: MaskTensor, original: ImageSizes, resized: ImageSizes): Promise<MaskTensor[]>
}

interface Segmenter {
  (inputs: SegmentationInputs): Promise<{ iou_scores: MaskTensor; pred_masks: MaskTensor }>
  dispose(): Promise<void>
}

interface SegmentationLibrary {
  RawImage: { fromBlob(photo: File): Promise<PhotoImage> }
  SamModel: { from_pretrained(model: string, options: { dtype: 'q8'; device: 'wasm'; revision: string }): Promise<Segmenter> }
  AutoProcessor: { from_pretrained(model: string, options: { revision: string }): Promise<MaskProcessor> }
}

function respond(message: ScanResponse) {
  self.postMessage(message)
}

async function addMasks(
  photo: File, hazards: Hazard[], { RawImage, SamModel, AutoProcessor }: SegmentationLibrary,
): Promise<Hazard[]> {
  const original = await RawImage.fromBlob(photo)
  const scale = Math.min(1, 640 / Math.max(original.width, original.height))
  const image = scale === 1 ? original : await original.resize(
    Math.max(1, Math.round(original.width * scale)), Math.max(1, Math.round(original.height * scale)),
  )

  const model = await SamModel.from_pretrained(SEGMENTER_MODEL, { dtype: 'q8', device: 'wasm', revision: SEGMENTER_REVISION })
  try {
    const processor = await AutoProcessor.from_pretrained(SEGMENTER_MODEL, { revision: SEGMENTER_REVISION })
    const boxes = hazards.map(({ box }) => [
      box.xmin * image.width, box.ymin * image.height,
      box.xmax * image.width, box.ymax * image.height,
    ])
    const inputs = await processor(image, {
      input_boxes: [boxes],
      // The ONNX decoder also expects a point input. Label -1 ignores it.
      input_points: [boxes.map(() => [[0, 0]])],
      input_labels: [boxes.map(() => [-1])],
    })
    const output = await model(inputs)
    const maskCount = output.iou_scores.dims.at(-1)
    const scores = output.iou_scores.data as Float32Array
    if (!maskCount || scores.length !== hazards.length * maskCount) return hazards

    const result: Hazard[] = []
    for (const [index, hazard] of hazards.entries()) {
      const offset = index * maskCount
      const best = scores.subarray(offset, offset + maskCount)
        .reduce((selected, score, i, values) => score > values[selected] ? i : selected, 0)
      const selected = output.pred_masks.slice(null, [index, index + 1], [best, best + 1])
      const [mask] = await processor.post_process_masks(selected, inputs.original_sizes, inputs.reshaped_input_sizes)
      const outline = maskOutline(mask.data, image.width, image.height, hazard.box)
      result.push(outline ? { ...hazard, mask: outline } : hazard)
    }
    return result
  } finally {
    await model.dispose()
  }
}

self.addEventListener('message', async ({ data: { photo, hazards: given } }: MessageEvent<ScanRequest>) => {
  let hazards = given
  try {
    const transformers = await import(/* @vite-ignore */ TRANSFORMERS_URL)
    if (!hazards) {
      const detector: Detector = await transformers.pipeline('zero-shot-object-detection', DETECTOR_MODEL, {
        dtype: 'q8',
        device: 'wasm',
      })
      try {
        respond({ status: 'scanning' })
        const image = await transformers.RawImage.fromBlob(photo)
        const detections = await detector(image, HAZARD_QUERIES, { percentage: true, threshold: 0.09 })
        hazards = toHazards(detections)
      } finally {
        await detector.dispose()
      }
      respond({ status: 'detected', hazards })
    }
    if (!hazards.length) {
      respond({ status: 'done', hazards })
      return
    }
    respond({ status: 'segmenting' })
    const segmented = await addMasks(photo, hazards, transformers)
    respond({ status: 'done', hazards: segmented })
  } catch {
    respond(hazards ? { status: 'done', hazards } : { status: 'failed' })
  }
})
