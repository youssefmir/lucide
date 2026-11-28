# /// script
# requires-python = ">=3.10"
# dependencies = ["edge-tts>=7", "numpy>=1.26", "scipy>=1.11", "soundfile>=0.12"]
# ///
"""Build the audio of the Lucide hearing test: eight spoken digits and a speech-shaped noise.

Run it from the repository root, once (the outputs are committed):

    uv run --no-project scripts/audio-digits/build_audio.py

or, without the inline metadata:

    uv run --no-project --with edge-tts --with numpy --with scipy --with soundfile \
        python scripts/audio-digits/build_audio.py

What it does:

1. Text to speech. Each digit 1, 2, 3, 4, 5, 6, 8 and 9 is spoken by a neural English voice through
   edge-tts (MP3, 24 kHz, mono). Zero and seven are left out: they have two syllables, as in Pulsar
   and in the digits-in-noise test of Smits, Kapteyn and Houtgast (2004). This needs the network.
2. Trim. The silence before and after each word is cut: we keep from the first to the last 5 ms
   frame within 40 dB of the loudest one, plus a 20 ms margin, with 5 ms raised-cosine fades.
3. Normalise. Every digit is scaled to the same RMS level, TARGET_DBFS.
4. Noise. Speech-shaped noise: the long-term average spectrum of the eight normalised digits
   (Welch), with random phases, made by one inverse FFT so that the buffer loops without a click.
   It is scaled to the same RMS as the digits, so a gain ratio in the app is the signal-to-noise
   ratio: SNR = 20 log10(digit gain / noise gain).

Outputs, 16-bit PCM WAV, mono, 24 kHz:
    public/audio/digits/<digit>.wav
    public/audio/noise.wav
"""

from __future__ import annotations

import argparse
import asyncio
import io
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import welch

VOICE = "en-US-JennyNeural"
WORDS = {1: "One.", 2: "Two.", 3: "Three.", 4: "Four.", 5: "Five.", 6: "Six.", 8: "Eight.", 9: "Nine."}
SAMPLE_RATE = 24_000
# RMS level of every digit and of the noise. Low enough that the loudest digit, played at full gain
# in the app, keeps its peaks under -3 dBFS (checked below).
TARGET_DBFS = -22.0
MAX_PEAK_DBFS = -3.0
FRAME_S = 0.005
TRIM_BELOW_PEAK_DB = 40.0
MARGIN_S = 0.020
FADE_S = 0.005
NOISE_SECONDS = 5.0
NOISE_SEED = 2004  # Smits, Kapteyn and Houtgast, 2004

ROOT = Path(__file__).resolve().parents[2]
DIGITS_DIR = ROOT / "public" / "audio" / "digits"
NOISE_PATH = ROOT / "public" / "audio" / "noise.wav"


def dbfs(value: float) -> float:
    return 20.0 * float(np.log10(max(value, 1e-12)))


def rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(np.square(x, dtype=np.float64))))


async def speak(text: str, voice: str) -> bytes:
    import edge_tts

    audio = bytearray()
    async for chunk in edge_tts.Communicate(text, voice).stream():
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
    if not audio:
        raise RuntimeError(f"edge-tts returned no audio for {text!r}")
    return bytes(audio)


def decode_mp3(data: bytes) -> np.ndarray:
    """MP3 bytes to float mono at SAMPLE_RATE: libsndfile if it reads MP3, else ffmpeg."""
    try:
        x, rate = sf.read(io.BytesIO(data), dtype="float32", always_2d=True)
        if rate == SAMPLE_RATE:
            return x.mean(axis=1)
    except (sf.LibsndfileError, RuntimeError, TypeError):
        pass
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("Cannot decode MP3: install ffmpeg, or a soundfile build with MP3 support.")
    raw = subprocess.run(
        [ffmpeg, "-v", "error", "-i", "pipe:0", "-f", "f32le", "-ac", "1", "-ar", str(SAMPLE_RATE), "pipe:1"],
        input=data,
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype="<f4").copy()


def trim(x: np.ndarray) -> np.ndarray:
    """Cut the silence around the word, keep a short margin, fade both ends."""
    frame = int(FRAME_S * SAMPLE_RATE)
    count = len(x) // frame
    frames = x[: count * frame].reshape(count, frame)
    level = 20.0 * np.log10(np.sqrt(np.mean(frames.astype(np.float64) ** 2, axis=1)) + 1e-12)
    loud = np.flatnonzero(level > level.max() - TRIM_BELOW_PEAK_DB)
    margin = int(MARGIN_S * SAMPLE_RATE)
    start = max(0, loud[0] * frame - margin)
    end = min(len(x), (loud[-1] + 1) * frame + margin)
    y = x[start:end].astype(np.float64)
    fade = int(FADE_S * SAMPLE_RATE)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0.0, np.pi, fade))
    y[:fade] *= ramp
    y[-fade:] *= ramp[::-1]
    return y


def normalise(x: np.ndarray, target_dbfs: float = TARGET_DBFS) -> np.ndarray:
    return x * (10.0 ** (target_dbfs / 20.0) / rms(x))


def speech_shaped_noise(speech: np.ndarray, seconds: float = NOISE_SECONDS, seed: int = NOISE_SEED) -> np.ndarray:
    """Noise with the long-term average spectrum of `speech`, periodic so that it loops cleanly."""
    freqs, psd = welch(speech, fs=SAMPLE_RATE, window="hann", nperseg=2048, noverlap=1536)
    n = int(round(seconds * SAMPLE_RATE))
    grid = np.fft.rfftfreq(n, d=1.0 / SAMPLE_RATE)
    magnitude = np.sqrt(np.interp(grid, freqs, psd))
    magnitude[0] = 0.0  # no DC
    phases = np.random.default_rng(seed).uniform(0.0, 2.0 * np.pi, len(grid))
    spectrum = magnitude * np.exp(1j * phases)
    spectrum[-1] = abs(spectrum[-1])  # the Nyquist bin of an even-length signal is real
    noise = np.fft.irfft(spectrum, n=n)
    return normalise(noise)


def write_wav(path: Path, x: np.ndarray) -> None:
    peak = float(np.max(np.abs(x)))
    if dbfs(peak) > MAX_PEAK_DBFS:
        raise RuntimeError(f"{path.name}: peak {dbfs(peak):.1f} dBFS is above {MAX_PEAK_DBFS} dBFS")
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(path, x.astype(np.float32), SAMPLE_RATE, subtype="PCM_16")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--voice", default=VOICE, help=f"edge-tts voice (default {VOICE})")
    args = parser.parse_args()

    digits: dict[int, np.ndarray] = {}
    for digit, word in WORDS.items():
        raw = decode_mp3(asyncio.run(speak(word, args.voice)))
        digits[digit] = normalise(trim(raw))

    for digit, x in digits.items():
        write_wav(DIGITS_DIR / f"{digit}.wav", x)
        print(
            f"{digit}.wav  {len(x) / SAMPLE_RATE * 1000:5.0f} ms  "
            f"rms {dbfs(rms(x)):6.1f} dBFS  peak {dbfs(float(np.max(np.abs(x)))):6.1f} dBFS"
        )

    noise = speech_shaped_noise(np.concatenate(list(digits.values())))
    write_wav(NOISE_PATH, noise)
    print(
        f"noise.wav {len(noise) / SAMPLE_RATE * 1000:5.0f} ms  "
        f"rms {dbfs(rms(noise)):6.1f} dBFS  peak {dbfs(float(np.max(np.abs(noise)))):6.1f} dBFS"
    )
    print(f"voice {args.voice}, {SAMPLE_RATE} Hz")
    return 0


if __name__ == "__main__":
    sys.exit(main())
