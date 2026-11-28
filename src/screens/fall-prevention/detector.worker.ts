import { HAZARD_QUERIES, toHazards, type Detection, type ScanResponse } from './hazards'

// The model receives a local File in this worker. Network requests only fetch model assets.
const TRANSFORMERS_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1'
const MODEL = 'Xenova/owlvit-base-patch32'

type Detector = (photo: File, queries: string[], options: {
  percentage: boolean
  threshold: number
}) => Promise<Detection[]>

function respond(message: ScanResponse) {
  self.postMessage(message)
}

self.addEventListener('message', async ({ data: photo }: MessageEvent<File>) => {
  try {
    const { pipeline, RawImage } = await import(/* @vite-ignore */ TRANSFORMERS_URL)
    const detector: Detector = await pipeline('zero-shot-object-detection', MODEL, {
      dtype: 'q8',
      device: 'wasm',
    })
    respond({ status: 'scanning' })
    const image = await RawImage.fromBlob(photo)
    const detections = await detector(image, HAZARD_QUERIES, { percentage: true, threshold: 0.09 })
    respond({ status: 'done', hazards: toHazards(detections) })
  } catch {
    respond({ status: 'failed' })
  }
})
