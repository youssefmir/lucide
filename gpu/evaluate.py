"""Evaluate Lucide's benchmark models on local photos and sampled video frames."""

import argparse
import io
import json
import math
import subprocess
from pathlib import Path

from PIL import Image, ImageOps
import torch

from gpu.benchmark import CPU_THREADS, load_models, scan


def load_image(path, seconds, ffmpeg):
    if seconds is None:
        with Image.open(path) as source:
            return ImageOps.exif_transpose(source).convert("RGB")

    command = [ffmpeg, "-nostdin", "-v", "error", "-ss", str(seconds), "-i", str(path),
               "-frames:v", "1", "-an", "-c:v", "png", "-f", "image2pipe", "pipe:1"]
    frame = subprocess.run(command, check=True, capture_output=True, timeout=30).stdout
    if not frame:
        raise ValueError(f"No frame at {seconds:g}s in {path.name}")
    with Image.open(io.BytesIO(frame)) as source:
        return source.convert("RGB")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("photos", nargs="*", type=Path)
    parser.add_argument("--video", nargs=2, metavar=("FILE", "SECONDS"), action="append", default=[])
    parser.add_argument("--ffmpeg", default="ffmpeg", help="FFmpeg executable for video input")
    parser.add_argument("--device", choices=("cpu", "cuda"), default="cpu")
    args = parser.parse_args()
    samples = [(path, None) for path in args.photos]
    for name, timestamp in args.video:
        try:
            seconds = float(timestamp)
            if not math.isfinite(seconds) or seconds < 0:
                raise ValueError
        except ValueError:
            parser.error(f"Invalid frame time: {timestamp}")
        samples.append((Path(name), seconds))
    if not samples:
        parser.error("Provide at least one photo or video frame")
    if args.device == "cuda" and not torch.cuda.is_available():
        parser.error("CUDA is unavailable")
    torch.set_num_threads(CPU_THREADS)
    detection_processor, detector, mask_processor, segmenter = load_models()
    detector.to(args.device)
    segmenter.to(args.device)

    for path, seconds in samples:
        image = load_image(path, seconds, args.ffmpeg)
        image.thumbnail((768, 768))
        timings, objects, masks = scan(image, args.device, detection_processor, detector, mask_processor, segmenter)
        for obj, mask in zip(objects, masks):
            obj["mask_pixels"] = int(mask.sum().item())
        print(json.dumps({"file": path.name, "seconds": seconds, "device": args.device,
                          "objects": objects, "elapsed_ms": round(timings["total"], 1)}), flush=True)


if __name__ == "__main__":
    main()
