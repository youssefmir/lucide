# /// script
# requires-python = ">=3.10"
# dependencies = ["edge-tts>=7", "numpy>=1.26", "miniaudio>=1.59", "lameenc>=1.7"]
# ///
"""Build the restaurant clip of the hearing simulator (issue 05).

Run from the repository root (uv installs the dependencies listed above):

    uv run scripts/audio-restaurant/build_restaurant.py

It writes public/audio/restaurant/dinner.mp3 and dinner.json (the transcript, with timings).

Every sound is made here, so there is no recording and no licence to check:
- the dinner: two English neural voices from edge-tts (Microsoft Edge's online text-to-speech),
  one line at a time, placed like a conversation;
- the babble: twelve more edge-tts voices talking at once, low and far away;
- the cutlery: synthetic clinks and clicks (decaying inharmonic partials);
- the room: a synthetic reverb and a faint room tone.

edge-tts needs an internet connection. The voices are cached in the temp folder, so a second
run only redoes the mix. The noise, the clinks and the reverb come from a seeded generator:
the same voices give the same clip.
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import tempfile
from dataclasses import dataclass
from pathlib import Path

import edge_tts
import lameenc
import miniaudio
import numpy as np

RATE = 44100
ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "audio" / "restaurant"

# The dinner: two friends ordering, then making plans. Times, names and numbers
# ("six", "eight", "seven thirty", "Sophie", "sea bass") carry the high-frequency
# consonants that age-related hearing loss takes first.
AVA = "en-US-AvaNeural"
ANDREW = "en-US-AndrewNeural"
SPEAKERS = {AVA: "Ava", ANDREW: "Andrew"}
PAN = {AVA: -0.3, ANDREW: 0.3}


@dataclass(frozen=True)
class Line:
    voice: str
    text: str
    gap: float  # seconds of silence before the line (negative: a small overlap)
    rate: str = "+0%"


DIALOGUE = [
    Line(AVA, "Okay, I think I'll have the sea bass. What are you getting?", 1.3, "+4%"),
    Line(ANDREW, "Probably the steak. Medium rare, with fries.", 0.35),
    Line(AVA, "Of course. Oh, did Sophie text you about Saturday?", 0.4, "+4%"),
    Line(ANDREW, "She did. Drinks at six, then the show at eight.", 0.3),
    Line(AVA, "Eight? I thought it started at seven thirty.", 0.2, "+6%"),
    Line(ANDREW, "She changed it. She got us seats in the second row.", 0.3),
    Line(AVA, "Fantastic! Should we split a bottle of white to celebrate?", 0.35, "+4%"),
    Line(ANDREW, "Sounds perfect. And let's save some room for dessert.", 0.3),
]
TAIL = 1.2  # seconds of room after the last line

# The other tables. Each talker gets one paragraph, read once and placed at a random offset.
BABBLE = [
    ("en-US-EmmaNeural", "So we finally booked the flights for August. Two weeks in Portugal, a little house near the beach. "
     "The kids want to learn to surf, which I find terrifying, but my brother says the waves are gentle in the morning. "
     "We'll see. I mostly want to read and sleep."),
    ("en-US-BrianNeural", "Honestly the meeting went on for three hours. Three hours! And at the end nobody had decided "
     "anything. I told them we should just write it down and vote on Monday, but you know how it is. "
     "Everybody wants to talk and nobody wants to choose."),
    ("en-US-JennyNeural", "Did you try the soup? It's lovely, a bit spicy. My sister made something like this last winter "
     "with roasted peppers and a lot of garlic. She keeps sending me recipes, and I keep promising I'll cook "
     "one of them this weekend. I never do."),
    ("en-US-GuyNeural", "The match was unbelievable in the second half. They were down two goals and then, out of nowhere, "
     "the young guy on the left scores twice in ten minutes. The whole bar was screaming. I lost my voice "
     "for a day, my wife was not impressed."),
    ("en-US-AriaNeural", "I'm thinking of changing jobs, actually. Nothing dramatic, just something closer to home. "
     "The commute is killing me, an hour each way, and the trains are always late. "
     "If I could walk to work I think I'd be a different person."),
    ("en-US-ChristopherNeural", "We redid the kitchen in the spring. It took twice as long as they said, of course, "
     "and cost more than we planned, but now it's so bright. We open the window in the morning and have coffee "
     "by the plants. It was worth every argument."),
    ("en-GB-SoniaNeural", "She's started at the new school and she loves it, which is such a relief. "
     "The first week she cried every evening, and now she won't stop talking about her friends and her teacher. "
     "Children are amazing, aren't they? They just adapt."),
    ("en-GB-RyanNeural", "I've been cycling to the office since the spring. It's about twenty minutes along the river. "
     "The first month was hard, my legs were dead, but now I miss it on the days I take the car. "
     "And I sleep much better."),
    ("en-AU-NatashaNeural", "We went to that little market on Sunday, the one by the station. Fresh bread, cheese, "
     "flowers, and a man playing the accordion. We spent far too much, obviously. "
     "But the strawberries were the best I've had in years."),
    ("en-CA-LiamNeural", "My dad turned seventy last week, so we threw him a party in the garden. "
     "The whole family came, even my cousins from abroad. He gave a speech that went on forever "
     "and everybody cried a little. It was a good day."),
    ("en-IE-EmilyNeural", "I joined a choir in September, can you believe it? Thursday evenings, in the old church. "
     "I was so nervous the first time, but everyone is lovely, and we're doing a concert before Christmas. "
     "You have to come."),
    ("en-GB-ThomasNeural", "The traffic on the way here was absolutely awful, there was an accident on the bridge. "
     "We sat there for forty minutes not moving at all. I nearly called to cancel, "
     "but I'm glad we came, this place is great."),
]

# Mix levels, in dB relative to the dinner voices.
BABBLE_DB = -8.0
CLINKS_DB = -15.0
ROOM_TONE_DB = -34.0
MIX_RMS_DBFS = -20.0
PEAK_DBFS = -1.0
FADE_S = 0.4
MP3_KBPS = 128


def db(value: float) -> float:
    return 10 ** (value / 20)


def rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(np.square(x)))) if x.size else 0.0


def active_rms(x: np.ndarray, floor_db: float = -40.0) -> float:
    """RMS over the 20 ms frames that are not silence: the level of speech while it is spoken."""
    frame = int(0.02 * RATE)
    n = len(x) // frame
    if n == 0:
        return rms(x)
    frames = x[: n * frame].reshape(n, frame)
    levels = np.sqrt(np.mean(np.square(frames), axis=1))
    loud = levels > levels.max() * db(floor_db)
    return float(np.sqrt(np.mean(np.square(frames[loud]))))


# Text to speech.

def cache_path(cache: Path, voice: str, text: str, rate: str) -> Path:
    key = hashlib.sha256(f"{voice}|{rate}|{text}".encode()).hexdigest()[:20]
    return cache / f"{voice}-{key}.mp3"


async def synthesize(jobs: list[tuple[str, str, str]], cache: Path, refresh: bool) -> None:
    cache.mkdir(parents=True, exist_ok=True)
    for voice, text, rate in jobs:
        path = cache_path(cache, voice, text, rate)
        if path.exists() and path.stat().st_size > 0 and not refresh:
            continue
        print(f"  edge-tts {voice}: {text[:48]}...")
        partial = path.with_suffix(".part")
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, voice, rate=rate).save(str(partial))
                partial.replace(path)
                break
            except edge_tts.exceptions.EdgeTTSException as error:
                if attempt == 3:
                    raise
                print(f"    retrying after: {error}")
                await asyncio.sleep(2 + 3 * attempt)


def load_voice(path: Path) -> np.ndarray:
    """Decodes an edge-tts MP3 to mono float at RATE and trims the silence around the speech."""
    decoded = miniaudio.decode(path.read_bytes(), output_format=miniaudio.SampleFormat.FLOAT32, nchannels=1,
                               sample_rate=RATE)
    x = np.asarray(decoded.samples, dtype=np.float32)
    frame = int(0.01 * RATE)
    n = len(x) // frame
    levels = np.sqrt(np.mean(np.square(x[: n * frame].reshape(n, frame)), axis=1))
    loud = np.flatnonzero(levels > levels.max() * db(-45))
    start = max(0, loud[0] * frame - int(0.02 * RATE))
    end = min(len(x), (loud[-1] + 1) * frame + int(0.06 * RATE))
    return x[start:end]


# Signal helpers.

def pan(x: np.ndarray, position: float) -> np.ndarray:
    """Equal-power pan, position from -1 (left) to 1 (right)."""
    angle = (position + 1) * np.pi / 4
    return np.stack([x * np.cos(angle), x * np.sin(angle)], axis=1)


def shape_spectrum(x: np.ndarray, gain_at) -> np.ndarray:
    """Zero-phase filtering in the frequency domain, gain_at(freqs) in linear gain."""
    spectrum = np.fft.rfft(x, axis=0)
    freqs = np.fft.rfftfreq(x.shape[0], 1 / RATE)
    gains = gain_at(freqs)
    spectrum *= gains[:, None] if x.ndim == 2 else gains
    return np.fft.irfft(spectrum, n=x.shape[0], axis=0)


def convolve(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    """Stereo FFT convolution, cut to the length of x (the bed is made circular later)."""
    size = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    out = np.empty_like(x)
    for ch in range(2):
        out[:, ch] = np.fft.irfft(np.fft.rfft(x[:, ch], size) * np.fft.rfft(ir[:, ch], size), size)[: len(x)]
    return out


def room_impulse(rng: np.random.Generator, rt60_low: float = 0.8, rt60_high: float = 0.45) -> np.ndarray:
    """A synthetic dining-room reverb: early reflections, then a tail that loses its highs faster."""
    n = int(1.4 * RATE)
    t = np.arange(n) / RATE
    ir = np.zeros((n, 2))
    for ch in range(2):
        noise = rng.standard_normal(n)
        low = shape_spectrum(noise, lambda f: 1.0 / np.sqrt(1 + (f / 1500) ** 4))
        high = noise - low
        tail = low * np.exp(-6.91 * t / rt60_low) + high * np.exp(-6.91 * t / rt60_high)
        tail[: int(0.012 * RATE)] = 0  # pre-delay
        ir[:, ch] = tail
        for delay_ms, gain in [(7, 0.6), (11, 0.45), (17, 0.35), (23, 0.3), (31, 0.25)]:
            ir[int(delay_ms * RATE / 1000) + ch * 11, ch] += gain * rng.choice([-1, 1]) * 3
    return ir / np.sqrt(np.sum(np.square(ir)) / 2)


def clink(rng: np.random.Generator) -> np.ndarray:
    """One cutlery or glass sound: a short tick, then a few inharmonic partials that ring and fade."""
    kind = rng.choice(["glass", "plate", "fork"], p=[0.15, 0.5, 0.35])
    length = int(0.6 * RATE)
    t = np.arange(length) / RATE
    if kind == "glass":
        base = rng.uniform(2200, 3600)
        partials = [(base, 1.0, rng.uniform(0.1, 0.22)), (base * rng.uniform(2.3, 2.7), 0.5, 0.08),
                    (base * rng.uniform(4.1, 4.6), 0.25, 0.04)]
        tick = 0.3
    elif kind == "plate":
        base = rng.uniform(1600, 3000)
        partials = [(base, 0.6, rng.uniform(0.03, 0.07)), (base * rng.uniform(1.6, 2.1), 0.5, 0.04),
                    (base * rng.uniform(2.9, 3.6), 0.4, 0.025)]
        tick = 1.0
    else:
        base = rng.uniform(4000, 6500)
        partials = [(base, 0.8, rng.uniform(0.05, 0.12)), (base * rng.uniform(1.4, 1.6), 0.5, 0.05)]
        tick = 0.6
    x = np.zeros(length)
    for freq, amp, tau in partials:
        x += amp * np.sin(2 * np.pi * freq * t + rng.uniform(0, 2 * np.pi)) * np.exp(-t / tau)
    x += tick * rng.standard_normal(length) * np.exp(-t / 0.0015)
    x *= np.minimum(1, t / 0.0005)  # a clean onset
    return x / np.max(np.abs(x))


def babble_bed(rng: np.random.Generator, voices: list[np.ndarray], length: int) -> np.ndarray:
    """The other tables: each talker at a random place and level, read in a loop from a random point."""
    bed = np.zeros((length, 2))
    for voice in voices:
        voice = voice / active_rms(voice)
        stream = np.concatenate([voice, np.zeros(int(rng.uniform(0.8, 2.0) * RATE))])
        reps = int(np.ceil(length / len(stream))) + 1
        looped = np.tile(stream, reps)
        start = int(rng.uniform(0, len(stream)))
        part = looped[start : start + length]
        bed += pan(part * db(rng.uniform(-6, 0)), rng.uniform(-0.9, 0.9))
    # Far away: the highs fade with distance.
    return shape_spectrum(bed, lambda f: 1.0 / np.sqrt(1 + (f / 5000) ** 2))


def clinks_bed(rng: np.random.Generator, length: int) -> np.ndarray:
    bed = np.zeros((length, 2))
    t = rng.uniform(0.1, 0.5)
    while t < length / RATE:
        sound = clink(rng) * db(rng.uniform(-12, 0))
        start = int(t * RATE)
        end = min(length, start + len(sound))
        bed[start:end] += pan(sound[: end - start], rng.uniform(-1, 1))
        if rng.random() < 0.25:  # a second touch right after the first
            t += rng.uniform(0.08, 0.2)
        else:
            t += rng.exponential(0.75) + 0.15
    return bed


def make_circular(x: np.ndarray, overlap: int) -> np.ndarray:
    """Crossfades the end into the start, so the bed loops without a seam."""
    head = x[:overlap].copy()
    tail = x[-overlap:]
    ramp = np.linspace(0, 1, overlap)[:, None]
    x = x[:-overlap].copy()
    x[:overlap] = head * np.sqrt(ramp) + tail * np.sqrt(1 - ramp)
    return x


def encode_mp3(stereo: np.ndarray) -> bytes:
    pcm = (np.clip(stereo, -1, 1) * 32767).astype("<i2")
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(MP3_KBPS)
    encoder.set_in_sample_rate(RATE)
    encoder.set_channels(2)
    encoder.set_quality(2)
    return bytes(encoder.encode(pcm.tobytes()) + encoder.flush())


def octave_levels(x: np.ndarray) -> str:
    """Energy per octave band, for the report."""
    mono = x.mean(axis=1) if x.ndim == 2 else x
    spectrum = np.abs(np.fft.rfft(mono)) ** 2
    freqs = np.fft.rfftfreq(len(mono), 1 / RATE)
    total = spectrum.sum()
    bands = []
    for centre in [125, 250, 500, 1000, 2000, 4000, 8000, 16000]:
        band = (freqs >= centre / np.sqrt(2)) & (freqs < centre * np.sqrt(2))
        bands.append(f"{centre}:{10 * np.log10(spectrum[band].sum() / total + 1e-12):.0f}")
    return " ".join(bands) + " (dB of the total)"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cache", type=Path, default=Path(tempfile.gettempdir()) / "lucide-restaurant-tts")
    parser.add_argument("--refresh", action="store_true", help="synthesize the voices again")
    args = parser.parse_args()
    rng = np.random.default_rng(2026_11_28)

    print("Voices")
    jobs = [(line.voice, line.text, line.rate) for line in DIALOGUE] + [(v, t, "+0%") for v, t in BABBLE]
    asyncio.run(synthesize(jobs, args.cache, args.refresh))

    # The dinner, line by line.
    lines = [load_voice(cache_path(args.cache, line.voice, line.text, line.rate)) for line in DIALOGUE]
    speech_level = np.mean([active_rms(x) for x in lines])
    placed: list[tuple[int, np.ndarray, Line]] = []
    cursor = 0
    for line, audio in zip(DIALOGUE, lines):
        start = cursor + int(line.gap * RATE)
        placed.append((start, audio * (speech_level / active_rms(audio)), line))
        cursor = start + len(audio)
    length = cursor + int(TAIL * RATE)

    ir = room_impulse(rng)
    dinner = np.zeros((length, 2))
    transcript = []
    for start, audio, line in placed:
        dinner[start : start + len(audio)] += pan(audio, PAN[line.voice])
        transcript.append({
            "speaker": SPEAKERS[line.voice],
            "text": line.text,
            "start": round(start / RATE, 2),
            "end": round((start + len(audio)) / RATE, 2),
        })
    dinner = dinner + db(-15) * convolve(dinner, ir)  # the same room, close by
    dinner_level = active_rms(dinner.mean(axis=1))

    # The room: babble, cutlery and a faint tone, built a little longer and made circular.
    overlap = int(1.5 * RATE)
    babble_voices = [load_voice(cache_path(args.cache, v, t, "+0%")) for v, t in BABBLE]
    babble = babble_bed(rng, babble_voices, length + overlap)
    babble = 0.35 * babble + convolve(babble, ir)
    babble *= dinner_level * db(BABBLE_DB) / rms(babble.mean(axis=1))
    clinks = clinks_bed(rng, length + overlap)
    clinks = 0.6 * clinks + 0.5 * convolve(clinks, ir)
    clinks *= dinner_level * db(CLINKS_DB) / rms(clinks.mean(axis=1))
    tone = shape_spectrum(rng.standard_normal((length + overlap, 2)), lambda f: 1.0 / np.sqrt(1 + (f / 400) ** 2))
    tone *= dinner_level * db(ROOM_TONE_DB) / rms(tone.mean(axis=1))
    bed = make_circular(babble + clinks + tone, overlap)

    mix = dinner + bed
    mix *= db(MIX_RMS_DBFS) / rms(mix)
    peak = np.max(np.abs(mix))
    if peak > db(PEAK_DBFS):
        mix *= db(PEAK_DBFS) / peak
    fade = int(FADE_S * RATE)
    ramp = np.sin(np.linspace(0, np.pi / 2, fade)) ** 2
    mix[:fade] *= ramp[:, None]
    mix[-fade:] *= ramp[::-1, None]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    mp3 = encode_mp3(mix)
    (OUT_DIR / "dinner.mp3").write_bytes(mp3)
    meta = {
        "about": "Built by scripts/audio-restaurant/build_restaurant.py. Synthetic: edge-tts voices, "
                 "synthetic cutlery and reverb.",
        "duration": round(length / RATE, 2),
        "voices": {name: voice for voice, name in SPEAKERS.items()},
        "lines": transcript,
    }
    (OUT_DIR / "dinner.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")

    check = miniaudio.decode(mp3, output_format=miniaudio.SampleFormat.FLOAT32, nchannels=2, sample_rate=RATE)
    decoded = np.asarray(check.samples, dtype=np.float32).reshape(-1, 2)
    snr = 20 * np.log10(dinner_level / rms((babble + clinks).mean(axis=1)))
    print(f"Wrote {OUT_DIR / 'dinner.mp3'}: {length / RATE:.1f} s, {len(mp3) / 1024:.0f} KB")
    print(f"  mix RMS {20 * np.log10(rms(mix)):.1f} dBFS, peak {20 * np.log10(np.max(np.abs(mix))):.1f} dBFS, "
          f"dinner over the room {snr:.1f} dB")
    print(f"  dinner {octave_levels(dinner)}")
    print(f"  room   {octave_levels(bed)}")
    print(f"  decoded back: {len(decoded) / RATE:.2f} s")


if __name__ == "__main__":
    main()
