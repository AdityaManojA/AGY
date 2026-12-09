"""Deterministic 48 kHz 16-bit stereo music and SFX synthesizer for stickman-engine."""
import argparse
import json
import math
import sys
import warnings
import wave
import zlib
from pathlib import Path

import numpy as np

SR = 48000

# D major scale MIDI notes: D4=62 .. F#5=78
D_MAJOR_MELODY = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78]
# 8-bar nautical/curious progression in D major: D, A, Bm, G, D, G, Em, A
CHORDS_D_MAJOR = [
    [62, 66, 69],  # D
    [61, 64, 69],  # A
    [62, 66, 71],  # Bm
    [62, 67, 71],  # G
    [62, 66, 69],  # D
    [62, 67, 71],  # G
    [64, 67, 71],  # Em
    [61, 64, 69],  # A
]
BASS_D_MAJOR = [
    (38, 45),  # D2, A2
    (45, 40),  # A2, E2
    (47, 42),  # B2, F#2
    (43, 50),  # G2, D3
    (38, 45),  # D2, A2
    (43, 50),  # G2, D3
    (40, 47),  # E2, B2
    (45, 40),  # A2, E2
]
KEY_OFFSETS = {
    "C": -2, "C#": -1, "Db": -1, "D": 0, "D#": 1, "Eb": 1, "E": 2,
    "F": 3, "F#": 4, "Gb": 4, "G": 5, "G#": 6, "Ab": 6, "A": 7,
    "A#": 8, "Bb": 8, "B": 9,
}


def rng_for(name: str) -> np.random.Generator:
    """Return a deterministic Generator seeded uniquely for `name`."""
    return np.random.default_rng(zlib.crc32(name.encode("utf-8")) & 0xFFFFFFFF)


def midi_to_hz(midi: float) -> float:
    """Convert MIDI note number to frequency in Hz."""
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def bp_noise(n: int, lo: float, hi: float, rng: np.random.Generator) -> np.ndarray:
    """Generate unit-peak band-passed white noise via FFT."""
    if n <= 0:
        return np.zeros(0, dtype=np.float64)
    x = rng.standard_normal(n)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    spec[(freqs < lo) | (freqs > hi)] = 0.0
    y = np.fft.irfft(spec, n)
    peak = float(np.max(np.abs(y)))
    return y / peak if peak > 1e-12 else y


def one_pole_lp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    """Apply a one-pole low-pass filter in the frequency domain."""
    n = x.size
    if n == 0:
        return x
    alpha = 1.0 - math.exp(-2.0 * math.pi * cutoff_hz / SR)
    w = 2.0 * math.pi * np.fft.rfftfreq(n, 1.0 / SR)
    h = alpha / (1.0 - (1.0 - alpha) * np.exp(-1j * w))
    return np.fft.irfft(np.fft.rfft(x) * h, n)


def sweep_sine(freqs: np.ndarray, phase0: float = 0.0) -> np.ndarray:
    """Generate a continuous-phase sine wave from a per-sample frequency array."""
    return np.sin(2.0 * math.pi * np.cumsum(freqs) / SR + phase0)


def env_ad(n: int, attack_s: float, decay_s: float) -> np.ndarray:
    """Exponential attack-decay envelope."""
    t = np.arange(n, dtype=np.float64) / SR
    att = np.minimum(t / max(attack_s, 1e-4), 1.0)
    return att * np.exp(-t / max(decay_s, 1e-4))


def karplus_pluck(freq: float, dur: float, rng: np.random.Generator, damp: float = 0.992) -> np.ndarray:
    """Synthesize a pizzicato-style pluck using block-vectorized Karplus-Strong."""
    n = max(1, int(round(dur * SR)))
    period = max(2, int(round(SR / freq)))
    out = np.zeros(n, dtype=np.float64)
    buf = rng.uniform(-1.0, 1.0, period)
    buf -= np.mean(buf)
    idx = 0
    while idx < n:
        end = min(n, idx + period)
        out[idx:end] = buf[:end - idx]
        buf = 0.5 * (buf + np.roll(buf, 1)) * damp
        idx += period
    # Short woody noise-transient attack and clean tail taper
    t = np.arange(n, dtype=np.float64) / SR
    out *= np.exp(-t * 4.5)
    fade = min(n, int(0.015 * SR))
    if fade > 0:
        out[-fade:] *= np.linspace(1.0, 0.0, fade)
    peak = float(np.max(np.abs(out)))
    return out / peak if peak > 1e-12 else out


def soft_bass(freq: float, dur: float) -> np.ndarray:
    """Synthesize a soft acoustic bass pluck."""
    n = max(1, int(round(dur * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    tone = 0.85 * np.sin(2.0 * math.pi * freq * t) + 0.20 * np.sin(2.0 * math.pi * freq * 2.0 * t)
    env = np.minimum(t / 0.008, 1.0) * np.exp(-t * 4.0)
    fade = min(n, int(0.02 * SR))
    if fade > 0:
        env[-fade:] *= np.linspace(1.0, 0.0, fade)
    return tone * env


def resonant_lp(x: np.ndarray, cutoff_hz: float, q: float = 2.5) -> np.ndarray:
    """Apply a 2-pole resonant low-pass filter in the frequency domain."""
    n = x.size
    if n == 0:
        return x
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    s = 1j * (freqs / max(cutoff_hz, 20.0))
    h = 1.0 / (1.0 + s / max(q, 0.5) + s * s)
    return np.fft.irfft(np.fft.rfft(x) * h, n)


def concertina_chord(freqs: list[float], n: int, phase_offset: float = 0.0) -> np.ndarray:
    """Synthesize a concertina-like pad from two detuned saws through a one-pole low-pass."""
    t = np.arange(n, dtype=np.float64) / SR
    acc = np.zeros(n, dtype=np.float64)
    for idx, f in enumerate(freqs):
        ph1 = (f * 0.996 * t + phase_offset + idx * 0.17) % 1.0
        ph2 = (f * 1.004 * t + phase_offset * 1.3 + idx * 0.31) % 1.0
        saw1 = 2.0 * ph1 - 1.0
        saw2 = 2.0 * ph2 - 1.0
        acc += 0.5 * (saw1 + saw2)
    acc /= max(1, len(freqs))
    return one_pole_lp(acc, 1100.0)


def build_melody(rng: np.random.Generator, key_shift: int) -> tuple[list[int | None], list[int | None]]:
    """Build an 8-bar scale-walk melody (bars 1-4 + varied bars 5-8) with no 3x pitch repeats."""
    scale = [m + key_shift for m in D_MAJOR_MELODY]
    bars_1_4: list[int | None] = []
    idx = 4  # start near A4
    pitches_only: list[int] = []
    for step in range(32):  # 4 bars * 8 eighth notes
        if step % 8 == 0:
            # Anchor downbeat on chord tone
            cand = scale[0] if step in (0, 16) else scale[idx]
        elif rng.random() < 0.28:
            bars_1_4.append(None)
            continue
        else:
            for _ in range(12):
                delta = int(rng.choice([-2, -1, -1, 1, 1, 2, 3, -3]))
                next_idx = max(0, min(len(scale) - 1, idx + delta))
                cand = scale[next_idx]
                if not (len(pitches_only) >= 2 and cand == pitches_only[-1] == pitches_only[-2]):
                    idx = next_idx
                    break
        # Enforce no 3 consecutive identical pitches
        if len(pitches_only) >= 2 and cand == pitches_only[-1] == pitches_only[-2]:
            idx = (idx + 1) % len(scale)
            cand = scale[idx]
        pitches_only.append(cand)
        bars_1_4.append(cand)

    # Melodic variation for bars 5-8: keep motif, alter second half and cadence
    bars_5_8: list[int | None] = []
    pitches_5_8: list[int] = []
    for step, note in enumerate(bars_1_4):
        if note is None:
            bars_5_8.append(None)
            continue
        s_idx = scale.index(note) if note in scale else 4
        if step >= 16:
            shift = int(rng.choice([-1, 0, 1, 2]))
            s_idx = max(0, min(len(scale) - 1, s_idx + shift))
        cand = scale[s_idx]
        if len(pitches_5_8) >= 2 and cand == pitches_5_8[-1] == pitches_5_8[-2]:
            s_idx = (s_idx + 1) % len(scale)
            cand = scale[s_idx]
        pitches_5_8.append(cand)
        bars_5_8.append(cand)
    return bars_1_4, bars_5_8


# ---------------- 18 Contract Sound Effects ----------------

def sfx_coins(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Brass coins clinking into a purse: 4 staggered metallic high-frequency partials with fast decay.
    t = np.arange(int(0.42 * sr)) / sr
    y = np.zeros_like(t)
    for i, t_hit in enumerate((0.0, 0.075, 0.145, 0.23)):
        mask = t >= t_hit
        dt = t[mask] - t_hit
        f0 = 3100.0 + i * 370.0 + rng.uniform(-80.0, 80.0)
        ping = (
            np.sin(2.0 * np.pi * f0 * dt)
            + 0.65 * np.sin(2.0 * np.pi * (f0 * 1.47) * dt)
            + 0.35 * np.sin(2.0 * np.pi * (f0 * 2.13) * dt)
        ) * np.exp(-dt * 28.0)
        y[mask] += ping * (0.85 - 0.1 * i)
    return y


def sfx_groan(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A straining iron ship hull: low FM-modulated descending tone plus filtered hull rumble.
    n = int(0.85 * sr)
    t = np.arange(n) / sr
    freq = 92.0 - 28.0 * (t / 0.85) + 4.0 * np.sin(2.0 * np.pi * 6.0 * t)
    hull = sweep_sine(freq) + 0.45 * sweep_sine(freq * 1.5)
    rumble = bp_noise(n, 60.0, 260.0, rng) * 0.4
    env = np.minimum(t / 0.12, 1.0) * np.exp(-t * 2.2)
    return (hull + rumble) * env


def sfx_bubbles(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Underwater bubbles rising: a burst of 9 short upward-chirping sine blips.
    n = int(0.62 * sr)
    y = np.zeros(n, dtype=np.float64)
    for i in range(9):
        t0 = float(rng.uniform(0.0, 0.44))
        dur = float(rng.uniform(0.04, 0.075))
        bn = int(dur * sr)
        tt = np.arange(bn) / sr
        f_start = float(rng.uniform(340.0, 780.0))
        blip = sweep_sine(f_start * (1.0 + 1.4 * (tt / dur))) * np.sin(np.pi * tt / dur)
        a = int(t0 * sr)
        b = min(n, a + bn)
        y[a:b] += blip[:b - a] * float(rng.uniform(0.5, 1.0))
    return y


def sfx_gull(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A distant harbour seagull cry: two descending nasal sine-triangle sweeps around 1.4 kHz.
    n = int(0.58 * sr)
    y = np.zeros(n, dtype=np.float64)
    for t0, dur, f_hi in ((0.0, 0.22, 1650.0), (0.28, 0.26, 1480.0)):
        cn = int(dur * sr)
        tt = np.arange(cn) / sr
        f = f_hi * (1.0 - 0.32 * (tt / dur) ** 1.4) + 25.0 * np.sin(2.0 * np.pi * 24.0 * tt)
        cry = (sweep_sine(f) + 0.3 * sweep_sine(f * 2.0)) * np.sin(np.pi * tt / dur) ** 0.7
        a = int(t0 * sr)
        b = min(n, a + cn)
        y[a:b] += cry[:b - a] * (0.9 + 0.1 * rng.uniform(-1.0, 1.0))
    return y


def sfx_thud(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A heavy wooden crate landing on deck: 75 Hz pitch-dropping sine thump plus low wood knock.
    n = int(0.24 * sr)
    t = np.arange(n) / sr
    body = sweep_sine(55.0 + 95.0 * np.exp(-t * 32.0)) * np.exp(-t * 16.0)
    knock = bp_noise(n, 140.0, 700.0, rng) * np.exp(-t * 45.0) * 0.45
    return body + knock


def sfx_creak(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Timber straining under load: slow-pulsed resonant wood squeak with narrowband noise.
    n = int(0.55 * sr)
    t = np.arange(n) / sr
    pulse = 0.5 * (1.0 + np.sin(2.0 * np.pi * 11.0 * t))
    squeak = sweep_sine(310.0 + 45.0 * np.sin(2.0 * np.pi * 5.0 * t)) * 0.55
    scrape = bp_noise(n, 400.0, 1600.0, rng) * 0.55
    env = np.sin(np.pi * t / 0.55) ** 0.8 * (0.4 + 0.6 * pulse)
    return (squeak + scrape) * env


def sfx_stamp_slam(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A rubber stamp hitting a desk: a 60 Hz thump with a fast decay plus a 4 ms noise click.
    t = np.arange(int(0.22 * sr)) / sr
    thump = np.sin(2.0 * np.pi * 60.0 * t * (1.0 - 0.5 * t)) * np.exp(-t * 28.0)
    click = rng.standard_normal(t.size) * np.exp(-t * 900.0)
    return 0.9 * thump + 0.35 * click


def sfx_paper(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A stiff document slapped onto a desk: crisp mid-high bandpassed noise snap with 60 ms tail.
    n = int(0.18 * sr)
    t = np.arange(n) / sr
    snap = bp_noise(n, 1200.0, 6500.0, rng) * env_ad(n, 0.002, 0.045)
    body = bp_noise(n, 350.0, 1100.0, rng) * np.exp(-t * 35.0) * 0.35
    return snap + body


def sfx_flutter(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A handkerchief waving in the breeze: amplitude-modulated broadband fabric noise.
    n = int(0.45 * sr)
    t = np.arange(n) / sr
    lfo = 0.55 + 0.45 * np.sin(2.0 * np.pi * 14.0 * t)
    cloth = bp_noise(n, 450.0, 3200.0, rng)
    env = np.sin(np.pi * t / 0.45) ** 0.9 * lfo
    return cloth * env


def sfx_horn(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A distant steamship horn: low-passed brassy chord (147 Hz + 220 Hz) with gentle swell.
    n = int(0.88 * sr)
    t = np.arange(n) / sr
    raw = (
        0.7 * np.sin(2.0 * np.pi * 146.8 * t)
        + 0.45 * np.sin(2.0 * np.pi * 220.0 * t)
        + 0.2 * np.sin(2.0 * np.pi * 293.7 * t)
    )
    air = bp_noise(n, 180.0, 600.0, rng) * 0.08
    env = np.minimum(t / 0.14, 1.0) * np.minimum((0.88 - t) / 0.22, 1.0)
    return one_pole_lp((raw + air) * env, 550.0)


def sfx_whoosh(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Air rushing past the camera: band-passed noise shaped by an asymmetric swell envelope.
    n = int(0.32 * sr)
    tt = np.linspace(0.0, 1.0, n)
    peak = 0.45
    env = np.where(tt < peak, (tt / peak) ** 2.0, ((1.0 - tt) / (1.0 - peak)) ** 1.7)
    return bp_noise(n, 280.0, 2800.0, rng) * env


def sfx_slam(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A rolled paper or fist slamming a lectern: 85 Hz body impact plus short wood-clack noise.
    n = int(0.28 * sr)
    t = np.arange(n) / sr
    thump = sweep_sine(65.0 + 110.0 * np.exp(-t * 25.0)) * np.exp(-t * 14.0)
    clack = bp_noise(n, 700.0, 4200.0, rng) * np.exp(-t * 55.0) * 0.6
    return thump + clack


def sfx_brush(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A wet paint brush sweeping across iron hull plates: high-mid bristle friction noise.
    n = int(0.38 * sr)
    t = np.arange(n) / sr
    bristles = bp_noise(n, 1600.0, 7500.0, rng)
    env = np.sin(np.pi * t / 0.38) ** 1.1
    return bristles * env


def sfx_drip(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A single heavy paint drop: 80 ms upward resonant sine chirp from 520 Hz to 1350 Hz.
    n = int(0.09 * sr)
    t = np.arange(n) / sr
    freq = 520.0 + 830.0 * (t / 0.09) ** 1.5
    blip = sweep_sine(freq) * env_ad(n, 0.002, 0.022)
    return blip * (0.95 + 0.05 * rng.uniform(-1.0, 1.0))


def sfx_rustle(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Turning or unfolding a law sheet: two quick bursts of crisp high-passed paper noise.
    n = int(0.34 * sr)
    t = np.arange(n) / sr
    env = np.exp(-((t - 0.08) / 0.045) ** 2) + 0.8 * np.exp(-((t - 0.22) / 0.055) ** 2)
    return bp_noise(n, 1800.0, 8200.0, rng) * env


def sfx_slide_whistle(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A comic slide whistle dropping in pitch: pure sine sweep from 1400 Hz down to 360 Hz.
    n = int(0.46 * sr)
    t = np.arange(n) / sr
    freq = 1400.0 * (0.26 ** (t / 0.46))
    breath = bp_noise(n, 900.0, 2400.0, rng) * 0.06
    env = np.minimum(t / 0.02, 1.0) * np.minimum((0.46 - t) / 0.05, 1.0)
    return (sweep_sine(freq) + breath) * env


def sfx_splash(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Water splashing against the hull: broadband burst with rapid onset and foamy 0.5 s decay.
    n = int(0.56 * sr)
    t = np.arange(n) / sr
    spray = bp_noise(n, 600.0, 7200.0, rng) * env_ad(n, 0.008, 0.14)
    low = bp_noise(n, 120.0, 500.0, rng) * np.exp(-t * 10.0) * 0.65
    return spray + low


def sfx_sting(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A bright comic brass-pluck button sting: D5 major triad pluck plus chime overtone.
    n = int(0.65 * sr)
    t = np.arange(n) / sr
    notes = (midi_to_hz(74), midi_to_hz(78), midi_to_hz(81))
    chord = sum(np.sin(2.0 * np.pi * f * t) + 0.25 * np.sin(4.0 * np.pi * f * t) for f in notes) / 3.0
    transient = bp_noise(n, 1500.0, 6000.0, rng) * np.exp(-t * 120.0) * 0.25
    return chord * env_ad(n, 0.004, 0.20) + transient


# ---------------- 10 New Emu-War Sound Effects ----------------

def sfx_machine_gun_burst(sr: int, rng: np.random.Generator, dur: float = 0.6) -> np.ndarray:
    # Lewis machine gun burst at 10 shots/s: sharp noise transient, low punch, and short metallic ring per shot.
    dur = max(0.1, float(dur))
    n = int(round(dur * sr))
    y = np.zeros(n, dtype=np.float64)
    n_shots = max(1, int(round(dur * 10.0)))
    for i in range(n_shots):
        t0 = i * 0.1
        a = int(round(t0 * sr))
        if a >= n:
            break
        sn = min(n - a, int(0.095 * sr))
        dt = np.arange(sn, dtype=np.float64) / sr
        crack = bp_noise(sn, 1200.0, 6500.0, rng) * np.exp(-dt * 180.0)
        punch = sweep_sine(145.0 * np.exp(-dt * 42.0) + 45.0) * np.exp(-dt * 65.0) * 0.75
        ring = np.sin(2.0 * np.pi * (1820.0 + rng.uniform(-70.0, 70.0)) * dt) * np.exp(-dt * 38.0) * 0.28
        y[a:a + sn] += (crack + punch + ring) * float(rng.uniform(0.88, 1.0))
    return y


def sfx_gun_jam(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A jammed Lewis gun bolt: a heavy metallic clack followed 140 ms later by a dry trigger tick.
    n = int(0.28 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    clack_n = bp_noise(n, 1400.0, 5200.0, rng) * np.exp(-t * 85.0)
    clack_m = (np.sin(2.0 * np.pi * 1080.0 * t) + 0.6 * np.sin(2.0 * np.pi * 2420.0 * t)) * np.exp(-t * 65.0)
    dt = np.maximum(0.0, t - 0.14)
    tick_mask = (t >= 0.14).astype(np.float64)
    tick = (bp_noise(n, 2600.0, 7200.0, rng) + 0.5 * np.sin(2.0 * np.pi * 3150.0 * dt)) * np.exp(-dt * 210.0) * tick_mask
    return 0.7 * clack_n + 0.45 * clack_m + 0.85 * tick


def sfx_truck_engine(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A 1932 army truck chugging along rough dirt: 1.2 s low engine rumble with irregular exhaust pops.
    n = int(1.2 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    chug = 0.65 + 0.35 * np.sin(2.0 * np.pi * 13.5 * t)
    rumble = (
        0.75 * np.sin(2.0 * np.pi * 42.0 * t)
        + 0.45 * np.sin(2.0 * np.pi * 84.0 * t)
        + 0.22 * np.sin(2.0 * np.pi * 126.0 * t)
        + 0.40 * bp_noise(n, 50.0, 220.0, rng)
    ) * chug
    y = rumble * np.minimum(t / 0.08, 1.0) * np.minimum((1.2 - t) / 0.12, 1.0)
    for t_pop in sorted(rng.uniform(0.12, 1.05, size=6)):
        a = int(round(float(t_pop) * sr))
        pn = min(n - a, int(0.06 * sr))
        if pn > 0:
            dt = np.arange(pn, dtype=np.float64) / sr
            pop = (bp_noise(pn, 180.0, 950.0, rng) + 0.5 * np.sin(2.0 * np.pi * 92.0 * dt)) * np.exp(-dt * 55.0)
            y[a:a + pn] += pop * float(rng.uniform(0.45, 0.85))
    return y


def sfx_truck_bounce(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Truck suspension bottoming out on a rut: a heavy low thud with a loose metal tray rattle.
    n = int(0.36 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    thud = sweep_sine(48.0 + 88.0 * np.exp(-t * 28.0)) * np.exp(-t * 13.0)
    rattle = np.zeros(n, dtype=np.float64)
    for t_hit in (0.04, 0.10, 0.17, 0.24):
        a = int(round(t_hit * sr))
        rn = min(n - a, int(0.07 * sr))
        if rn > 0:
            dt = np.arange(rn, dtype=np.float64) / sr
            f0 = float(rng.uniform(1450.0, 2600.0))
            clink = (bp_noise(rn, 1600.0, 5200.0, rng) * 0.55 + np.sin(2.0 * np.pi * f0 * dt) * 0.45) * np.exp(-dt * 45.0)
            rattle[a:a + rn] += clink
    return 0.85 * thud + 0.55 * rattle


def sfx_emu_boom(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Low drumming emu throat-sac boom: a 0.8 s pulse train sweeping between 60 and 90 Hz.
    n = int(0.8 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    pulse_env = np.zeros(n, dtype=np.float64)
    for t_p in (0.04, 0.21, 0.39, 0.57):
        pulse_env += np.exp(-((t - t_p) / 0.055) ** 2)
    freq = 72.0 + 14.0 * np.sin(2.0 * np.pi * 5.2 * t)
    boom = sweep_sine(freq) + 0.35 * sweep_sine(freq * 2.0) + 0.12 * bp_noise(n, 60.0, 180.0, rng)
    fade = np.minimum(t / 0.03, 1.0) * np.minimum((0.8 - t) / 0.08, 1.0)
    return boom * pulse_env * fade


def sfx_emu_run(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Fast light emu footfalls sprinting across dry wheat stubble: rapid staggered dirt scuffs.
    n = int(0.65 * sr)
    y = np.zeros(n, dtype=np.float64)
    for i in range(10):
        t_step = i * 0.062 + float(rng.uniform(-0.006, 0.006))
        a = max(0, int(round(t_step * sr)))
        fn = min(n - a, int(0.055 * sr))
        if fn <= 0:
            continue
        dt = np.arange(fn, dtype=np.float64) / sr
        thump = np.sin(2.0 * np.pi * (115.0 + rng.uniform(-15.0, 15.0)) * dt) * np.exp(-dt * 65.0)
        scuff = bp_noise(fn, 320.0, 1650.0, rng) * np.exp(-dt * 55.0) * 0.65
        y[a:a + fn] += (thump + scuff) * float(rng.uniform(0.7, 1.0))
    return y


def sfx_chalk(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Chalk hitting and dragging on a tally board: a crisp tap followed by a brief 2.8 kHz squeak.
    n = int(0.26 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    tap = (bp_noise(n, 1200.0, 4800.0, rng) + 0.5 * np.sin(2.0 * np.pi * 1750.0 * t)) * np.exp(-t * 95.0)
    sq_env = np.exp(-((t - 0.13) / 0.042) ** 2)
    sq_freq = 2780.0 + 190.0 * np.sin(2.0 * np.pi * 28.0 * t)
    squeak = (sweep_sine(sq_freq) * 0.6 + bp_noise(n, 2300.0, 4100.0, rng) * 0.4) * sq_env
    return 0.7 * tap + 0.75 * squeak


def sfx_wrench(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Bolting a machine gun to a truck tray: two sharp metallic ratchet clicks.
    n = int(0.24 * sr)
    y = np.zeros(n, dtype=np.float64)
    for t_click, pitch in ((0.0, 2350.0), (0.11, 2680.0)):
        a = int(round(t_click * sr))
        cn = min(n - a, int(0.06 * sr))
        dt = np.arange(cn, dtype=np.float64) / sr
        ping = (np.sin(2.0 * np.pi * pitch * dt) + 0.6 * np.sin(2.0 * np.pi * (pitch * 1.65) * dt)) * np.exp(-dt * 110.0)
        snap = bp_noise(cn, 2600.0, 6800.0, rng) * np.exp(-dt * 160.0)
        y[a:a + cn] += 0.6 * ping + 0.7 * snap
    return y


def sfx_crowd_murmur(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A short 1 s parliamentary murmur built from overlapping vocal-band filtered noise bursts.
    n = int(1.0 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    low_band = bp_noise(n, 220.0, 620.0, rng) * (0.55 + 0.45 * np.sin(2.0 * np.pi * 4.3 * t))
    mid_band = bp_noise(n, 700.0, 1650.0, rng) * (0.55 + 0.45 * np.sin(2.0 * np.pi * 6.1 * t + 1.1))
    env = np.minimum(t / 0.14, 1.0) * np.minimum((1.0 - t) / 0.18, 1.0)
    return (0.65 * low_band + 0.45 * mid_band) * env


def sfx_newspaper_spin(sr: int, rng: np.random.Generator) -> np.ndarray:
    # A spinning newspaper flying at the camera: fluttered paper whoosh ending in a crisp slap.
    n = int(0.48 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    whoosh_env = np.where(t < 0.36, (t / 0.36) ** 1.6, np.exp(-(t - 0.36) * 40.0))
    flutter = 0.6 + 0.4 * np.sin(2.0 * np.pi * 11.5 * t)
    whoosh = bp_noise(n, 400.0, 3600.0, rng) * whoosh_env * flutter
    dt = np.maximum(0.0, t - 0.36)
    slap_mask = (t >= 0.36).astype(np.float64)
    slap = (bp_noise(n, 1400.0, 6500.0, rng) * np.exp(-dt * 75.0) + 0.4 * np.sin(2.0 * np.pi * 190.0 * dt) * np.exp(-dt * 45.0)) * slap_mask
    return 0.65 * whoosh + 0.9 * slap


def sfx_thunder(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Close lightning: a bright crack, then a low rolling rumble.
    n = int(2.2 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    crack = bp_noise(n, 1800.0, 9000.0, rng) * np.exp(-t * 38.0)
    roll = 0.75 + 0.25 * np.sin(2.0 * np.pi * 3.1 * t) * np.sin(2.0 * np.pi * 0.9 * t)
    rumble = bp_noise(n, 35.0, 260.0, rng) * np.minimum(1.0, t / 0.05) * np.exp(-t * 1.6) * roll
    return 0.8 * crack + 1.6 * rumble


def sfx_level_up(sr: int, rng: np.random.Generator) -> np.ndarray:
    # Game level-up: a quick rising major arpeggio with a bright tail.
    n = int(0.9 * sr)
    t = np.arange(n, dtype=np.float64) / sr
    out = np.zeros(n)
    for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
        d = np.maximum(0.0, t - 0.07 * i)
        out += (d > 0) * np.sin(2.0 * np.pi * f * d) * np.exp(-d * 5.0) * (0.5 + 0.5 * np.sin(2.0 * np.pi * 2 * f * d))
    return 0.35 * out


SOUNDS = {
    "coins": sfx_coins,
    "groan": sfx_groan,
    "bubbles": sfx_bubbles,
    "gull": sfx_gull,
    "thud": sfx_thud,
    "creak": sfx_creak,
    "stampSlam": sfx_stamp_slam,
    "paper": sfx_paper,
    "flutter": sfx_flutter,
    "horn": sfx_horn,
    "whoosh": sfx_whoosh,
    "slam": sfx_slam,
    "brush": sfx_brush,
    "drip": sfx_drip,
    "rustle": sfx_rustle,
    "slideWhistle": sfx_slide_whistle,
    "splash": sfx_splash,
    "sting": sfx_sting,
    "machineGunBurst": sfx_machine_gun_burst,
    "gunJam": sfx_gun_jam,
    "truckEngine": sfx_truck_engine,
    "truckBounce": sfx_truck_bounce,
    "emuBoom": sfx_emu_boom,
    "emuRun": sfx_emu_run,
    "chalk": sfx_chalk,
    "wrench": sfx_wrench,
    "crowdMurmur": sfx_crowd_murmur,
    "newspaperSpin": sfx_newspaper_spin,
    "thunder": sfx_thunder,
    "levelUp": sfx_level_up,
}


def find_pivot_shots(film: dict, pivots_arg: str | None) -> list[dict]:
    """Return ordered list of pivot shots from --pivots comma list (default empty)."""
    if not pivots_arg:
        return []
    by_id = {s["id"]: s for s in film["shots"]}
    found: list[dict] = []
    for raw in pivots_arg.split(","):
        pid = raw.strip()
        if not pid:
            continue
        if pid not in by_id:
            raise ValueError(f"Pivot shot id {pid!r} not found in film.json")
        found.append(by_id[pid])
    found.sort(key=lambda s: float(s["t0"]))
    return found


def march_snare_rim(rng: np.random.Generator) -> np.ndarray:
    """Crisp snare rim click from band-passed noise plus woody ping."""
    n = int(0.055 * SR)
    t = np.arange(n, dtype=np.float64) / SR
    click = bp_noise(n, 1300.0, 4800.0, rng) * np.exp(-t * 140.0)
    wood = np.sin(2.0 * math.pi * 1760.0 * t) * np.exp(-t * 120.0) * 0.4
    return click + wood


def march_snare_hit(rng: np.random.Generator, dur: float = 0.11) -> np.ndarray:
    """Filtered-noise military snare hit with 185 Hz drum body."""
    n = max(1, int(round(dur * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    wires = bp_noise(n, 900.0, 6200.0, rng) * np.exp(-t * 42.0)
    body = np.sin(2.0 * math.pi * 185.0 * t) * np.exp(-t * 48.0) * 0.45
    return wires + body


def march_bass_drum(rng: np.random.Generator) -> np.ndarray:
    """2/4 march bass drum thump on beat 1."""
    n = int(0.22 * SR)
    t = np.arange(n, dtype=np.float64) / SR
    thump = sweep_sine(48.0 + 72.0 * np.exp(-t * 36.0)) * np.exp(-t * 14.0)
    skin = bp_noise(n, 75.0, 320.0, rng) * np.exp(-t * 55.0) * 0.25
    return thump + skin


def march_tuba(freq: float, dur: float) -> np.ndarray:
    """Tuba-like bass: low sine plus soft second harmonic with a buzzy attack."""
    n = max(1, int(round(dur * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    fund = np.sin(2.0 * math.pi * freq * t)
    second = 0.32 * np.sin(2.0 * math.pi * (2.0 * freq) * t)
    buzz = 0.24 * np.sin(2.0 * math.pi * (3.0 * freq) * t) * np.exp(-t * 28.0)
    env = np.minimum(t / 0.014, 1.0) * np.exp(-t * 5.2)
    fade = min(n, int(0.018 * SR))
    if fade > 0:
        env[-fade:] *= np.linspace(1.0, 0.0, fade)
    return (fund + second + buzz) * env


def march_bugle(freq: float, dur: float) -> np.ndarray:
    """Bugle-like lead: band-limited square mixed with sine and light vibrato."""
    n = max(1, int(round(dur * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    vib_depth = 0.004 * np.minimum(t / 0.06, 1.0)
    inst_f = freq * (1.0 + vib_depth * np.sin(2.0 * math.pi * 5.2 * t))
    ph = 2.0 * math.pi * np.cumsum(inst_f) / SR
    sq = (
        np.sin(ph)
        + 0.33 * np.sin(3.0 * ph)
        + 0.18 * np.sin(5.0 * ph)
        + 0.09 * np.sin(7.0 * ph)
    ) * 0.72
    sine = 0.45 * np.sin(ph)
    env = np.minimum(t / 0.015, 1.0) * np.exp(-t * 3.8)
    fade = min(n, int(0.02 * SR))
    if fade > 0:
        env[-fade:] *= np.linspace(1.0, 0.0, fade)
    return (sq + sine) * env


def march_bassoon(freq: float, dur: float) -> np.ndarray:
    """Comic bassoon-like reed: sawtooth through a resonant low-pass filter."""
    n = max(1, int(round(dur * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    saw = 2.0 * ((freq * t) % 1.0) - 1.0
    reed = resonant_lp(saw, cutoff_hz=max(240.0, freq * 2.5), q=2.8)
    env = np.minimum(t / 0.018, 1.0) * np.exp(-t * 4.2)
    fade = min(n, int(0.02 * SR))
    if fade > 0:
        env[-fade:] *= np.linspace(1.0, 0.0, fade)
    peak = float(np.max(np.abs(reed)))
    if peak > 1e-12:
        reed = reed / peak
    return reed * env


def march_trombone_deflate(dur: float = 0.45) -> np.ndarray:
    """Deflating trombone-like slide down for the final frame."""
    n = max(1, int(round(dur * SR)))
    t = np.arange(n, dtype=np.float64) / SR
    freqs = 233.08 * (0.37 ** ((t / dur) ** 1.15))
    ph = 2.0 * math.pi * np.cumsum(freqs) / SR
    saw = (
        np.sin(ph)
        + 0.50 * np.sin(2.0 * ph)
        + 0.30 * np.sin(3.0 * ph)
        + 0.18 * np.sin(4.0 * ph)
    ) * 0.55
    toned = resonant_lp(saw, cutoff_hz=520.0, q=2.0)
    env = np.minimum(t / 0.015, 1.0) * np.minimum((dur - t) / 0.035, 1.0)
    peak = float(np.max(np.abs(toned)))
    if peak > 1e-12:
        toned = toned / peak
    return toned * env


def build_march_phrase(rng: np.random.Generator, key_shift: int) -> tuple[list[int | None], list[int | None]]:
    """Build an 8-bar 2/4 march phrase (32 eighth steps): bugle walk on even bars, bassoon -3 st on odd bars."""
    pentatonic = [m + key_shift for m in (70, 72, 74, 77, 79, 82)]  # Bb4, C5, D5, F5, G5, Bb5
    bugle_steps: list[int | None] = [None] * 32
    bassoon_steps: list[int | None] = [None] * 32
    pitches: list[int] = []
    idx = 2  # start near D5
    for bar in range(0, 8, 2):
        bar_notes: list[int | None] = []
        for sub in range(4):
            if sub == 0:
                cand = pentatonic[idx]
            elif rng.random() < 0.22:
                bar_notes.append(None)
                continue
            else:
                for _ in range(12):
                    delta = int(rng.choice([-2, -1, 1, 2]))
                    next_idx = max(0, min(len(pentatonic) - 1, idx + delta))
                    cand = pentatonic[next_idx]
                    if not (len(pitches) >= 2 and cand == pitches[-1] == pitches[-2]):
                        idx = next_idx
                        break
            if len(pitches) >= 2 and cand == pitches[-1] == pitches[-2]:
                idx = (idx + 1) % len(pentatonic)
                cand = pentatonic[idx]
            pitches.append(cand)
            bar_notes.append(cand)
        for sub, note in enumerate(bar_notes):
            bugle_steps[bar * 4 + sub] = note
            # Bassoon answers one bar later, a minor third (3 semitones) lower
            bassoon_steps[(bar + 1) * 4 + sub] = (note - 3) if note is not None else None
    return bugle_steps, bassoon_steps


def synthesize_march_music(
    duration: float,
    fps: int,
    shots: list[dict],
    pivot_times: list[float],
    tempo: float,
    key_name: str,
    bed_db: float,
) -> np.ndarray:
    """Synthesize 112 BPM Bb-major 2/4 military march with 0.4 s pivot stops and final-frame deflate."""
    n = round(duration * SR)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    key_shift = KEY_OFFSETS.get(key_name, 8) - 8  # Bb is default (0 extra shift)
    beat_dur = 60.0 / tempo
    eighth_dur = beat_dur * 0.5
    bar_dur = beat_dur * 2.0

    # Precompute dead-stop intervals [t0, t_next_beat) where band stops for >= 0.4 s
    stop_windows: list[tuple[float, float]] = []
    for t0 in pivot_times:
        t_restart = math.ceil((t0 + 0.4 - 1e-9) / beat_dur) * beat_dur
        stop_windows.append((t0, t_restart))

    def in_stop(t_sec: float) -> bool:
        return any(a - 0.008 <= t_sec < b - 0.008 for a, b in stop_windows)

    def place_lr(sig: np.ndarray, t_sec: float, pan: float = 0.5, gain: float = 1.0) -> None:
        a = int(round(t_sec * SR))
        if a >= n or a + sig.size <= 0:
            return
        src_start = max(0, -a)
        dst_start = max(0, a)
        copy_len = min(sig.size - src_start, n - dst_start)
        if copy_len <= 0:
            return
        seg = sig[src_start:src_start + copy_len] * gain
        left[dst_start:dst_start + copy_len] += seg * math.cos(pan * math.pi * 0.5)
        right[dst_start:dst_start + copy_len] += seg * math.sin(pan * math.pi * 0.5)

    # 4 phrase variants (8 bars each), chosen in seeded order
    variants = [build_march_phrase(rng_for(f"march:phrase:{v}"), key_shift) for v in range(4)]
    order_rng = rng_for("march:phrase-order")
    phrase_order: list[int] = []
    total_phrases = max(1, int(math.ceil(duration / (8.0 * bar_dur))))
    while len(phrase_order) < total_phrases:
        block = [0, 1, 2, 3]
        order_rng.shuffle(block)
        phrase_order.extend(block)

    last_frame_t = max(0.0, (round(duration * fps) - 1) / fps)
    deflate_dur = 0.45
    t_deflate = max(0.0, last_frame_t - deflate_dur)
    build_start = max(0.0, duration - 3.0)

    # 1. Bass drum on beat 1, tuba on 1 and off-beat (beat 2), snare rim clicks & rolls
    total_beats = int(math.ceil(duration / beat_dur))
    for beat in range(total_beats):
        t_b = beat * beat_dur
        if t_b >= t_deflate or in_stop(t_b):
            continue
        is_downbeat = (beat % 2 == 0)
        if is_downbeat:
            bd = march_bass_drum(rng_for(f"march:bd:{beat}"))
            place_lr(bd, t_b, pan=0.5, gain=0.52)
            tuba_midi = 34 + key_shift  # Bb1
        else:
            tuba_midi = 41 + key_shift  # F2 (off-beat fifth)
        tuba = march_tuba(midi_to_hz(tuba_midi), beat_dur * 0.85)
        place_lr(tuba, t_b, pan=0.5, gain=0.46)

        if is_downbeat:
            rim = march_snare_rim(rng_for(f"march:rim:{beat}"))
            place_lr(rim, t_b, pan=0.42, gain=0.22)
        else:
            sn = march_snare_hit(rng_for(f"march:sn:{beat}"), dur=0.10)
            place_lr(sn, t_b, pan=0.58, gain=0.32)
            # Snare roll pickup at end of every 4th bar (and during final 3 s build)
            if (beat % 8 == 7) or t_b >= build_start:
                for sub in range(3):
                    t_roll = t_b + (sub + 1) * (beat_dur * 0.25)
                    if t_roll < t_deflate and not in_stop(t_roll):
                        roll_hit = march_snare_hit(rng_for(f"march:roll:{beat}:{sub}"), dur=0.07)
                        place_lr(roll_hit, t_roll, pan=0.58, gain=0.18 + 0.08 * sub)

    # 2. Shot-following snare rim accents on energetic shot boundaries
    for shot in shots:
        t_s = float(shot["t0"])
        if t_s <= 0.05 or t_s >= t_deflate or in_stop(t_s):
            continue
        t_type = (shot.get("transitionIn") or {}).get("type", "open")
        if t_type in ("whip", "wipeForeground", "cut"):
            rim = march_snare_rim(rng_for(f"march:shot:{shot['id']}"))
            place_lr(rim, t_s, pan=0.35, gain=0.26)

    # 3. Bugle lead + bassoon minor-third answer one bar later
    total_eighths = int(math.floor(duration / eighth_dur))
    for step in range(total_eighths):
        t_e = step * eighth_dur
        if t_e >= t_deflate or in_stop(t_e):
            continue
        phrase_idx = step // 32
        var_idx = phrase_order[phrase_idx]
        bugle_steps, bassoon_steps = variants[var_idx]
        sub_step = step % 32
        b_note = bugle_steps[sub_step]
        if b_note is not None:
            sig = march_bugle(midi_to_hz(b_note), eighth_dur * 0.92)
            place_lr(sig, t_e, pan=0.36, gain=0.32)
        a_note = bassoon_steps[sub_step]
        if a_note is not None:
            sig = march_bassoon(midi_to_hz(a_note), eighth_dur * 0.92)
            place_lr(sig, t_e, pan=0.66, gain=0.34)

    # 4. Enforce exact 0.4 s+ dead stops (silence in music only until next beat)
    declick = int(0.005 * SR)
    for t0, t_restart in stop_windows:
        a = max(0, int(round(t0 * SR)))
        b = min(n, int(round(t_restart * SR)))
        if a > declick:
            ramp = np.linspace(1.0, 0.0, declick)
            left[a - declick:a] *= ramp
            right[a - declick:a] *= ramp
        if b > a:
            left[a:b] = 0.0
            right[a:b] = 0.0
        if b + declick <= n:
            ramp_in = np.linspace(0.0, 1.0, declick)
            left[b:b + declick] *= ramp_in
            right[b:b + declick] *= ramp_in

    # 5. Final 3 s build, then cut band and play deflating trombone slide down on the last frame
    t_arr = np.arange(n, dtype=np.float64) / SR
    build_span = max(t_deflate - build_start, 1e-4)
    rise_env = np.where((t_arr >= build_start) & (t_arr < t_deflate), 7.0 * ((t_arr - build_start) / build_span), 0.0)
    gain_lin = 10.0 ** ((bed_db + rise_env) / 20.0)
    left *= gain_lin
    right *= gain_lin

    cut_idx = min(n, int(round(t_deflate * SR)))
    if cut_idx > declick:
        left[cut_idx - declick:cut_idx] *= np.linspace(1.0, 0.0, declick)
        right[cut_idx - declick:cut_idx] *= np.linspace(1.0, 0.0, declick)
    left[cut_idx:] = 0.0
    right[cut_idx:] = 0.0

    trombone = march_trombone_deflate(deflate_dur) * (10.0 ** ((bed_db + 5.0) / 20.0))
    place_lr(trombone, t_deflate, pan=0.5, gain=0.85)

    stereo = np.stack([left, right], axis=1)
    fade_n = min(n, round(0.030 * SR))
    if fade_n > 0:
        stereo[-fade_n:, :] *= np.linspace(1.0, 0.0, fade_n)[:, None]

    peak = float(np.max(np.abs(stereo)))
    if peak > 0.98:
        stereo *= 0.98 / peak
    return stereo


def find_pivot_shot(film: dict, words_data: dict, pivot_arg: str | None) -> dict:
    """Return the pivot shot from --pivot, else the shot with 'So' at a sentence start, else middle."""
    shots = film["shots"]
    if pivot_arg:
        for s in shots:
            if s["id"] == pivot_arg:
                return s
        raise ValueError(f"Pivot shot id {pivot_arg!r} not found in film.json")

    words = words_data.get("words", [])
    for idx, item in enumerate(words):
        w = item.get("w", "").strip()
        clean = w.strip(".,!?;:\"'")
        prev_w = words[idx - 1].get("w", "").strip() if idx > 0 else "."
        if clean == "So" and (idx == 0 or prev_w.endswith((".", "!", "?"))):
            t_word = float(item["t0"])
            for s in shots:
                if float(s["t0"]) <= t_word < float(s["t1"]):
                    return s
    return shots[len(shots) // 2]


def synthesize_music(
    duration: float,
    fps: int,
    pivot_t0: float,
    tempo: float,
    key_name: str,
    bed_db: float,
    swell_db: float,
) -> np.ndarray:
    """Synthesize stereo music bed with pivot swell, 3 s ending rise, and final-frame pluck."""
    n = round(duration * SR)
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    key_shift = KEY_OFFSETS.get(key_name, 0)
    beat_dur = 60.0 / tempo
    eighth_dur = beat_dur * 0.5
    bar_dur = beat_dur * 4.0

    rng = rng_for("music:d-major")
    bars_1_4, bars_5_8 = build_melody(rng, key_shift)
    full_pattern = bars_1_4 + bars_5_8  # 64 eighth-note steps = 8 bars

    def place_lr(sig: np.ndarray, t_sec: float, pan: float = 0.5, gain: float = 1.0) -> None:
        a = int(round(t_sec * SR))
        if a >= n or a + sig.size <= 0:
            return
        src_start = max(0, -a)
        dst_start = max(0, a)
        copy_len = min(sig.size - src_start, n - dst_start)
        if copy_len <= 0:
            return
        seg = sig[src_start:src_start + copy_len] * gain
        left[dst_start:dst_start + copy_len] += seg * math.cos(pan * math.pi * 0.5)
        right[dst_start:dst_start + copy_len] += seg * math.sin(pan * math.pi * 0.5)

    # 1. Concertina pad: continuous from sample 0 (no fade-in) across 1-bar chords
    num_bars = int(math.ceil(duration / bar_dur))
    for bar in range(num_bars):
        t_start = bar * bar_dur
        t_end = min(duration, (bar + 1) * bar_dur)
        a = int(round(t_start * SR))
        b = int(round(t_end * SR))
        if b <= a:
            continue
        chord_midi = [m + key_shift for m in CHORDS_D_MAJOR[bar % 8]]
        # Hold final tonic chord across the last bar for a resolved ending
        if t_end >= duration - 0.05:
            chord_midi = [m + key_shift for m in CHORDS_D_MAJOR[0]]
        freqs = [midi_to_hz(m) for m in chord_midi]
        pad_l = concertina_chord(freqs, b - a, phase_offset=0.0)
        pad_r = concertina_chord(freqs, b - a, phase_offset=0.19)
        left[a:b] += pad_l * 0.24
        right[a:b] += pad_r * 0.24

    # 2. Soft bass on beats 1 and 3
    total_beats = int(math.ceil(duration / beat_dur))
    for beat in range(total_beats):
        if beat % 2 != 0:
            continue
        bar = (beat // 4) % 8
        bass_pair = BASS_D_MAJOR[bar]
        note = bass_pair[0 if (beat % 4 == 0) else 1] + key_shift
        sig = soft_bass(midi_to_hz(note), beat_dur * 0.9)
        place_lr(sig, beat * beat_dur, pan=0.5, gain=0.45)

    # 3. Pizzicato plucks along the 8-bar seeded walk
    total_eighths = int(math.floor(duration / eighth_dur))
    for step in range(total_eighths):
        note = full_pattern[step % len(full_pattern)]
        if note is None:
            continue
        pan = 0.38 if (step % 2 == 0) else 0.62
        pluck = karplus_pluck(midi_to_hz(note), 0.38, rng_for(f"pluck:{step}"), damp=0.992)
        place_lr(pluck, step * eighth_dur, pan=pan, gain=0.34)

    # 4. Single pluck on the film's last frame
    last_frame_t = max(0.0, (round(duration * fps) - 1) / fps)
    final_pluck = karplus_pluck(midi_to_hz(74 + key_shift), 0.35, rng_for("pluck:final"), damp=0.994)
    place_lr(final_pluck, last_frame_t, pan=0.5, gain=0.55)

    # 5. Dynamic gain envelope: steady bed, +8 dB pivot swell (±0.5 s), +10 dB last 3 s rise
    t = np.arange(n, dtype=np.float64) / SR
    pivot_env = np.where(
        np.abs(t - pivot_t0) <= 0.5,
        swell_db * 0.5 * (1.0 + np.cos(np.pi * (t - pivot_t0) / 0.5)),
        0.0,
    )
    rise_start = max(0.0, duration - 3.0)
    rise_span = max(duration - rise_start, 1e-4)
    rise_env = np.where(t >= rise_start, 10.0 * ((t - rise_start) / rise_span), 0.0)
    gain_db = bed_db + np.maximum(pivot_env, rise_env)
    gain_lin = 10.0 ** (gain_db / 20.0)

    stereo = np.stack([left * gain_lin, right * gain_lin], axis=1)

    # 60 ms fade-out at the very end only (no fade-in)
    fade_n = min(n, round(0.060 * SR))
    if fade_n > 0:
        stereo[-fade_n:, :] *= np.linspace(1.0, 0.0, fade_n)[:, None]

    # Soft safety limit to prevent clipping
    peak = float(np.max(np.abs(stereo)))
    if peak > 0.98:
        stereo *= 0.98 / peak
    return stereo


def synthesize_sfx(film: dict, duration: float, sfx_gain_db: float) -> tuple[np.ndarray, int, int]:
    """Synthesize stereo SFX bus with explicit cues, auto-whooshes, and 8-hits/10 s cap."""
    n = round(duration * SR)
    fps = int(film.get("fps", 30))
    bus = np.zeros((n, 2), dtype=np.float64)
    hits = 0

    target_peak_lin = 10.0 ** ((-9.0 + sfx_gain_db) / 20.0)

    def place_sfx(sig: np.ndarray, t_sec: float, extra_gain: float = 1.0) -> None:
        nonlocal hits
        peak = float(np.max(np.abs(sig)))
        if peak > 1e-12:
            sig = sig * (target_peak_lin / peak) * extra_gain
        a = int(round(t_sec * SR))
        if a >= n or a + sig.size <= 0:
            return
        src_start = max(0, -a)
        dst_start = max(0, a)
        copy_len = min(sig.size - src_start, n - dst_start)
        if copy_len <= 0:
            return
        seg = sig[src_start:src_start + copy_len]
        bus[dst_start:dst_start + copy_len, 0] += seg
        bus[dst_start:dst_start + copy_len, 1] += seg
        hits += 1

    events: list[dict] = []
    explicit_times: list[float] = []
    for shot in film["shots"]:
        t0 = float(shot["t0"])
        for e in shot.get("sfx", []):
            name = e["name"]
            if name not in SOUNDS:
                warnings.warn(f"Unknown sfx name {name!r} in shot {shot['id']!r}; skipping")
                continue
            t_abs = t0 + float(e["t"])
            explicit_times.append(t_abs)
            rng = rng_for(f"{name}:{shot['id']}:{e['t']}")
            if name == "machineGunBurst":
                sig = sfx_machine_gun_burst(SR, rng, dur=float(e.get("dur", 0.6)))
            else:
                sig = SOUNDS[name](SR, rng)
            events.append({
                "idx": len(events),
                "t_sec": t_abs,
                "sig": sig,
                "extra_gain": float(e.get("gain", 1.0)),
                "is_auto": False,
            })

    # Automatic whooshes for whip, wipeForeground, or fast camera.arrive (<= 9 frames)
    for shot in film["shots"]:
        t0 = float(shot["t0"])
        trans = shot.get("transitionIn") or {}
        t_type = trans.get("type", "open")
        arrive = (shot.get("camera") or {}).get("arrive") or {}
        arrive_frames = arrive.get("frames")
        if t_type in ("whip", "wipeForeground") or (arrive_frames is not None and arrive_frames <= 9):
            default_frames = 6 if t_type in ("whip", "wipeForeground") else 8
            n_frames = int(trans.get("frames", default_frames))
            t_mid = max(0.0, t0 - 0.5 * (n_frames / fps))
            if not any(abs(t_ex - t_mid) <= 0.15 for t_ex in explicit_times):
                explicit_times.append(t_mid)
                events.append({
                    "idx": len(events),
                    "t_sec": t_mid,
                    "sig": sfx_whoosh(SR, rng_for(f"auto-whoosh:{shot['id']}")),
                    "extra_gain": 0.55,
                    "is_auto": True,
                })

    # Density cap: at most 8 hits in any 10-second window (drop auto-whooshes first, then quietest)
    dropped = 0
    while True:
        by_time = sorted(events, key=lambda ev: ev["t_sec"])
        over_window: list[dict] | None = None
        for i, ev in enumerate(by_time):
            t_start = ev["t_sec"]
            window = [w for w in by_time[i:] if w["t_sec"] - t_start <= 10.0]
            if len(window) > 8:
                over_window = window
                break
        if over_window is None:
            break
        victim = min(over_window, key=lambda ev: (0 if ev["is_auto"] else 1, ev["extra_gain"], -ev["idx"]))
        events.remove(victim)
        dropped += 1

    print(f"Density cap: dropped {dropped} SFX hit(s)", file=sys.stderr)

    for ev in events:
        place_sfx(ev["sig"], ev["t_sec"], extra_gain=ev["extra_gain"])

    peak = float(np.max(np.abs(bus)))
    if peak > 0.98:
        bus *= 0.98 / peak
    return bus, hits, dropped


def write_wav_stereo_16(path: Path, stereo: np.ndarray) -> None:
    """Write a float64 [-1, 1] stereo array as 48 kHz 16-bit PCM WAV."""
    pcm = np.round(np.clip(stereo, -1.0, 1.0) * 32767.0).astype("<i2")
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def peak_dbfs(arr: np.ndarray) -> float:
    """Return peak level in dBFS."""
    peak = float(np.max(np.abs(arr)))
    return round(20.0 * math.log10(max(peak, 1e-12)), 2)


def main() -> None:
    parser = argparse.ArgumentParser(description="Synthesize deterministic music and SFX WAVs.")
    parser.add_argument("--film", required=True, type=Path, help="Path to film.json")
    parser.add_argument("--words", required=True, type=Path, help="Path to words.json")
    parser.add_argument("--out", required=True, type=Path, help="Output audio directory")
    parser.add_argument("--style", default="nautical", choices=("nautical", "march"), help="Music style")
    parser.add_argument("--pivot", default=None, help="Optional pivot shot id (nautical)")
    parser.add_argument("--pivots", default=None, help="Comma list of pivot shot ids for 0.4 s stops (march)")
    parser.add_argument("--sfx-gain", type=float, default=0.0, help="SFX gain trim in dB")
    parser.add_argument("--tempo", type=float, default=None, help="Music tempo in BPM (default 104 nautical, 112 march)")
    parser.add_argument("--key", default=None, help="Musical key (default D nautical, Bb march)")
    parser.add_argument("--bed-db", type=float, default=-18.0, help="Music bed level in dBFS")
    parser.add_argument("--swell-db", type=float, default=8.0, help="Pivot swell amount in dB")
    args = parser.parse_args()

    film = json.loads(args.film.read_text(encoding="utf-8"))
    words_data = json.loads(args.words.read_text(encoding="utf-8"))
    duration = max(float(s["t1"]) for s in film["shots"])
    fps = int(film.get("fps", 30))

    tempo = args.tempo if args.tempo is not None else (112.0 if args.style == "march" else 104.0)
    key_name = args.key if args.key is not None else ("Bb" if args.style == "march" else "D")

    if args.style == "march":
        pivot_shots = find_pivot_shots(film, args.pivots)
        music = synthesize_march_music(
            duration=duration,
            fps=fps,
            shots=film["shots"],
            pivot_times=[float(s["t0"]) for s in pivot_shots],
            tempo=tempo,
            key_name=key_name,
            bed_db=args.bed_db,
        )
        pivot_info: str | list[str] = [s["id"] for s in pivot_shots]
    else:
        pivot_shot = find_pivot_shot(film, words_data, args.pivot)
        music = synthesize_music(
            duration=duration,
            fps=fps,
            pivot_t0=float(pivot_shot["t0"]),
            tempo=tempo,
            key_name=key_name,
            bed_db=args.bed_db,
            swell_db=args.swell_db,
        )
        pivot_info = pivot_shot["id"]

    sfx, hits, dropped = synthesize_sfx(film, duration, args.sfx_gain)

    write_wav_stereo_16(args.out / "music.wav", music)
    write_wav_stereo_16(args.out / "sfx.wav", sfx)

    summary = {
        "duration": round(duration, 4),
        "samples": round(duration * SR),
        "style": args.style,
        "pivot_shot": pivot_info,
        "sfx_hits": hits,
        "sfx_dropped": dropped,
        "music_peak_dbfs": peak_dbfs(music),
        "sfx_peak_dbfs": peak_dbfs(sfx),
    }
    print(json.dumps(summary))


if __name__ == "__main__":
    main()
