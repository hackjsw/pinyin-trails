from __future__ import annotations

from pathlib import Path
import math
import subprocess
import wave

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "assets" / "audio"
SAMPLE_RATE = 22_050
DURATION = 48


def frequency(midi: float) -> float:
    return 440 * 2 ** ((midi - 69) / 12)


def pan_gains(pan: float) -> tuple[float, float]:
    angle = (pan + 1) * math.pi / 4
    return math.cos(angle), math.sin(angle)


def add_voice(track: np.ndarray, start: float, duration: float, signal: np.ndarray, pan: float, amplitude: float) -> None:
    start_index = round(start * SAMPLE_RATE)
    end_index = min(track.shape[0], start_index + len(signal), round((start + duration) * SAMPLE_RATE))
    if end_index <= start_index:
        return
    left, right = pan_gains(pan)
    voice = signal[:end_index - start_index] * amplitude
    track[start_index:end_index, 0] += voice * left
    track[start_index:end_index, 1] += voice * right


def pluck(midi: float, duration: float) -> np.ndarray:
    t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
    freq = frequency(midi)
    body = np.sin(2 * np.pi * freq * t) + 0.38 * np.sin(2 * np.pi * freq * 2.01 * t) + 0.16 * np.sin(2 * np.pi * freq * 3.02 * t)
    envelope = (1 - np.exp(-55 * t)) * np.exp(-4.8 * t)
    return body * envelope


def flute(midi: float, duration: float) -> np.ndarray:
    t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
    freq = frequency(midi)
    vibrato = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)
    phase = 2 * np.pi * np.cumsum(freq * vibrato) / SAMPLE_RATE
    body = np.sin(phase) + 0.16 * np.sin(phase * 2) + 0.05 * np.sin(phase * 3)
    attack = np.minimum(1, t / 0.25)
    release = np.minimum(1, np.maximum(0, duration - t) / 0.5)
    breath = np.random.default_rng(round(midi * 10)).normal(0, 0.025, len(t))
    return (body + breath) * attack * release * 0.72


def bell(midi: float, duration: float) -> np.ndarray:
    t = np.arange(round(duration * SAMPLE_RATE)) / SAMPLE_RATE
    freq = frequency(midi)
    partials = [(1, 1, 2.2), (2.01, 0.42, 3.1), (2.74, 0.24, 4.0), (3.88, 0.13, 5.0)]
    return sum(amplitude * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-decay * t) for ratio, amplitude, decay in partials)


def add_drone(track: np.ndarray, midi: float, amplitude: float) -> None:
    t = np.arange(track.shape[0]) / SAMPLE_RATE
    freq = frequency(midi)
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 12 - math.pi / 2) ** 2
    signal = (np.sin(2 * np.pi * freq * t) + 0.24 * np.sin(2 * np.pi * freq * 2 * t)) * swell * amplitude
    track[:, 0] += signal * 0.72
    track[:, 1] += signal * 0.72


def compose(style: str) -> np.ndarray:
    track = np.zeros((SAMPLE_RATE * DURATION, 2), dtype=np.float64)
    pentatonic = [0, 2, 5, 7, 9]
    motifs = {
        "valley": [0, 2, 4, 2, 1, 0, 3, 2],
        "reeds": [0, 1, 3, 4, 3, 1, 2, 0],
        "summit": [0, 3, 4, 2, 4, 3, 1, 0],
        "workshop": [0, 2, 1, 3, 2, 4, 1, 0],
        "moon": [0, 4, 3, 1, 2, 4, 2, 0],
    }
    roots = {"valley": 50, "reeds": 52, "summit": 55, "workshop": 48, "moon": 57}
    add_drone(track, roots[style] - 12, 0.055)

    for measure in range(12):
        motif = motifs[style]
        for step in range(4):
            note_index = motif[(measure * 2 + step) % len(motif)]
            octave = 12 if step == 3 and measure % 3 == 2 else 0
            midi = roots[style] + pentatonic[note_index] + octave
            start = measure * 4 + step * 0.92
            pan = -0.34 + ((measure + step) % 5) * 0.17
            if style in ("reeds", "moon") and step in (0, 2):
                add_voice(track, start, 2.8, flute(midi + 12, 2.8), pan, 0.14)
            else:
                add_voice(track, start, 2.1, pluck(midi, 2.1), pan, 0.16 if style != "summit" else 0.13)
        if style in ("summit", "moon") or measure % 4 == 3:
            add_voice(track, measure * 4 + 2.7, 4.0, bell(roots[style] + 12 + pentatonic[(measure + 2) % 5], 4.0), 0.22, 0.12)
        if style == "workshop":
            add_voice(track, measure * 4 + 1.8, 1.8, bell(roots[style] + pentatonic[(measure + 1) % 5], 1.8), -0.18, 0.07)

    ambience = np.random.default_rng(20260716).normal(0, 0.0035, track.shape[0])
    kernel = np.ones(140) / 140
    ambience = np.convolve(ambience, kernel, mode="same")
    track[:, 0] += ambience
    track[:, 1] += np.roll(ambience, 230)
    fade = np.minimum(1, np.arange(track.shape[0]) / SAMPLE_RATE / 1.5)
    fade *= np.minimum(1, (track.shape[0] - np.arange(track.shape[0])) / SAMPLE_RATE / 1.5)
    track *= fade[:, None]
    peak = max(0.001, np.max(np.abs(track)))
    return np.clip(track / peak * 0.9, -1, 1)


def write_track(name: str, style: str) -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    wav_path = OUTPUT / f"{name}.wav"
    mp3_path = OUTPUT / f"{name}.mp3"
    pcm = np.round(compose(style) * 32767).astype("<i2")
    with wave.open(str(wav_path), "wb") as stream:
        stream.setnchannels(2)
        stream.setsampwidth(2)
        stream.setframerate(SAMPLE_RATE)
        stream.writeframes(pcm.tobytes())
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
        "-codec:a", "libmp3lame", "-b:a", "96k", str(mp3_path),
    ], check=True)
    wav_path.unlink()
    print(f"{mp3_path.relative_to(ROOT)}\t{mp3_path.stat().st_size}")


def main() -> None:
    write_track("valley-breeze", "valley")
    write_track("reed-water", "reeds")
    write_track("summit-bells", "summit")
    write_track("workshop-clockwork", "workshop")
    write_track("moonlit-terrace", "moon")


if __name__ == "__main__":
    main()
