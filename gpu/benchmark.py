"""One-shot CPU/CUDA comparison on Lucide's public demo images."""

import io
import json
import logging
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from statistics import median
from threading import Thread
from time import perf_counter

import torch
from PIL import Image
from torchvision.ops import nms
from transformers import AutoModelForZeroShotObjectDetection, AutoProcessor, Sam2Model, Sam2Processor


# https://arxiv.org/abs/2303.05499 and https://arxiv.org/abs/2408.00714
DETECTOR = "IDEA-Research/grounding-dino-tiny"
SEGMENTER = "facebook/sam2.1-hiera-tiny"
CANDIDATES = [["floor rug", "bath mat", "power cable", "cardboard box", "slippers", "crumpled towel"]]
SCENES = ("hallway", "bathroom", "hallway-after")
COLORS = ((41, 221, 177), (255, 170, 65), (134, 172, 255), (249, 132, 174))
CPU_THREADS = 2
SAMPLES = 3
REPORT = {"status": "warming_up"}
PREVIEWS = {}


def milliseconds(start):
    return (perf_counter() - start) * 1000


@torch.inference_mode()
def scan(image, device, detection_processor, detector, mask_processor, segmenter):
    start = perf_counter()
    height, width = image.height, image.width
    inputs = detection_processor(images=image, text=CANDIDATES, return_tensors="pt").to(device)
    detection = detection_processor.post_process_grounded_object_detection(
        detector(**inputs), inputs.input_ids, threshold=0.4, text_threshold=0.25, target_sizes=[(height, width)],
    )[0]
    boxes = detection["boxes"].cpu()
    scores = detection["scores"].cpu()
    boxes[:, 0::2].clamp_(0, width)
    boxes[:, 1::2].clamp_(0, height)
    # These demo photos are framed toward the floor. Exclude wall-only regions
    # and large regions that take up most of the scene before asking for masks.
    areas = (boxes[:, 2] - boxes[:, 0]) * (boxes[:, 3] - boxes[:, 1])
    plausible = (boxes[:, 3] >= 0.26 * height) & (areas > 0) & (areas <= 0.65 * width * height)
    labels = [label for label, keep in zip(detection["text_labels"], plausible) if keep]
    boxes = boxes[plausible]
    scores = scores[plausible]
    selected = nms(boxes, scores, 0.5)[:len(COLORS)].tolist()
    objects = [
        {"label": labels[index], "score": round(scores[index].item(), 3),
         "box": [round(value, 1) for value in boxes[index].tolist()]}
        for index in selected
    ]
    detected_ms = milliseconds(start)
    if not selected:
        return {"detection": detected_ms, "segmentation": None, "total": detected_ms}, objects, []

    inputs = mask_processor(images=image, input_boxes=[boxes[selected].tolist()], return_tensors="pt")
    original_sizes = inputs["original_sizes"].tolist()
    masks = segmenter(**inputs.to(device), multimask_output=False).pred_masks.cpu()
    masks = mask_processor.post_process_masks(masks, original_sizes)[0][:, 0]
    total_ms = milliseconds(start)
    return {"detection": detected_ms, "segmentation": total_ms - detected_ms, "total": total_ms}, objects, masks


def benchmark(device, images, detection_processor, detector, mask_processor, segmenter):
    detector.to(device)
    segmenter.to(device)
    results = {}
    for scene, image in images.items():
        arguments = (image, device, detection_processor, detector, mask_processor, segmenter)
        scan(*arguments)
        samples = []
        for _ in range(SAMPLES):
            timings, objects, masks = scan(*arguments)
            samples.append(timings)
        for obj, mask in zip(objects, masks):
            obj["mask_pixels"] = int(mask.sum().item())
        stage_medians = {}
        for stage in samples[0]:
            values = [sample[stage] for sample in samples if sample[stage] is not None]
            stage_medians[stage] = round(median(values), 1) if values else None
        results[scene] = {"objects": objects, "median_ms": stage_medians}
        if device == "cuda":
            preview = image.copy()
            for mask, color in zip(masks, COLORS):
                alpha = Image.fromarray(mask.numpy()).convert("L").point(lambda value: 110 if value else 0)
                preview.paste(Image.new("RGB", image.size, color), mask=alpha)
            buffer = io.BytesIO()
            preview.save(buffer, format="PNG")
            PREVIEWS[scene] = buffer.getvalue()
    return results


def load_models():
    detection_processor = AutoProcessor.from_pretrained(DETECTOR)
    detector = AutoModelForZeroShotObjectDetection.from_pretrained(DETECTOR, disable_custom_kernels=True).eval()
    mask_processor = Sam2Processor.from_pretrained(SEGMENTER)
    segmenter = Sam2Model.from_pretrained(SEGMENTER).eval()
    return detection_processor, detector, mask_processor, segmenter


def run():
    global REPORT
    try:
        if not torch.cuda.is_available():
            raise RuntimeError("PyTorch cannot access a CUDA GPU")
        torch.set_num_threads(CPU_THREADS)
        gpu_name = torch.cuda.get_device_name()
        print(f"CUDA device: {gpu_name}", flush=True)
        images = {}
        for scene in SCENES:
            with Image.open(Path(__file__).parent / "images" / f"fall-prevention-{scene}.webp") as source:
                images[scene] = source.convert("RGB")
                images[scene].thumbnail((768, 768))
        models = load_models()
        cuda = benchmark("cuda", images, *models)
        print(f"CUDA results: {json.dumps(cuda)}", flush=True)
        cpu = benchmark("cpu", images, *models)
        REPORT = {"status": "ready", "gpu": gpu_name, "samples_per_scene": SAMPLES, "cpu_threads": CPU_THREADS,
                  "models": [DETECTOR, SEGMENTER], "cuda": cuda, "cpu": cpu}
        print(json.dumps(REPORT), flush=True)
    except Exception:
        logging.exception("GPU benchmark failed")
        REPORT = {"status": "failed"}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path in ("/", "/healthz"):
            report = REPORT
            status = 200 if report["status"] == "ready" else 503
            self.send_payload(status, "application/json", json.dumps(report).encode())
        elif self.path.endswith(".png") and self.path[1:-4] in PREVIEWS:
            self.send_payload(200, "image/png", PREVIEWS[self.path[1:-4]])
        else:
            self.send_error(404)

    def send_payload(self, status, content_type, payload):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    with ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8080"))), Handler) as server:
        Thread(target=run, daemon=True).start()
        server.serve_forever()
