FROM pytorch/pytorch:2.8.0-cuda12.6-cudnn9-runtime

WORKDIR /benchmark
RUN pip install --no-cache-dir transformers==4.57.1

ENV HF_HOME=/tmp/huggingface XDG_CACHE_HOME=/tmp/benchmark-cache PYTHONUNBUFFERED=1
COPY gpu/benchmark.py ./
COPY public/images/fall-prevention-hallway.webp public/images/fall-prevention-bathroom.webp public/images/fall-prevention-hallway-after.webp ./images/
USER 10001
EXPOSE 8080
CMD ["python", "benchmark.py"]
