"""Build Phase 3 audio and cues for films/bc-b ("Toilet Break") with animated story ending.

Removes the manga ending and phonk completely:
  - Reuses existing narration (films/bc-b/audio/vo.wav), words.json, shots s01..s15, and existing SFX
    (films/bc-toilet/audio/sfx.wav).
  - Extends s16 ("scrubbing") into a 2.75 s animated payoff ending after the last narration word
    ("scrubbing." ends at 30.653 s -> total 33.400 s):
      * Asta keeps scrubbing defeatedly.
      * Yami walks past in the background with his newspaper toward the bathroom door.
      * The door shuts with a crisp door-thud SFX at 32.400 s.
      * Short hold (32.40 -> 32.85) + quick fade to black (32.85 -> 33.35, total 33.400 s).
  - Black Catcher (films/bc-toilet/audio/black_catcher.mp3 from 26.0 s) plays through the entire reel
    (ducked under voice) and resolves with a smooth 1.50 s fade-out onto the final black.
  - Two-pass loudnorm I=-14 -> films/bc-b/audio/mix3.wav and writes films/bc-b/cues3.json.

Usage: python films/bc-b/make_audio3.py
"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SRC_AUDIO = HERE.parent / "bc-toilet" / "audio"
OUT_AUDIO = HERE / "audio"

SR = 48000
BC_OFFSET = 26.0
BC_FADE_OUT_DUR = 1.500

TOTAL = 33.400
YAMI_EXIT_START = 30.550
DOOR_SHUT_START = 32.050
DOOR_THUD_T = 32.400
FADE_BLACK0 = 32.850
FADE_BLACK1 = 33.350


def load_pcm_f32(path: Path, channels: int = 1, ss: float | None = None, dur: float | None = None) -> np.ndarray:
    """Decode any audio file via ffmpeg into float32 numpy array shaped (N,) or (N, channels)."""
    cmd = ["ffmpeg", "-v", "error"]
    if ss is not None:
        cmd += ["-ss", f"{ss:.6f}"]
    if dur is not None:
        cmd += ["-t", f"{dur:.6f}"]
    cmd += ["-i", str(path), "-f", "f32le", "-ac", str(channels), "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.float32).copy()
    return arr.reshape(-1, channels) if channels > 1 else arr


def save_wav_i16(path: Path, data: np.ndarray, channels: int = 1) -> None:
    """Write float32 audio in [-1, 1] to 16-bit PCM WAV."""
    clipped = np.clip(data, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def fade_edges(sig: np.ndarray, ms: float = 10.0) -> np.ndarray:
    """Apply short linear fade-in/out to avoid cut clicks."""
    out = sig.copy()
    n = min(int(SR * ms / 1000.0), len(out) // 4)
    if n > 0:
        ramp = np.linspace(0.0, 1.0, n, dtype=np.float32)
        if out.ndim == 2:
            ramp = ramp[:, None]
        out[:n] *= ramp
        out[-n:] *= ramp[::-1]
    return out


def rms_db(sig: np.ndarray) -> float:
    """Compute RMS level in dBFS."""
    return float(20.0 * np.log10(np.sqrt(np.mean(sig.astype(np.float64) ** 2)) + 1e-12))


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


def synth_door_thud() -> np.ndarray:
    """Synthesize a crisp heavy wooden bathroom door shut thud in stereo."""
    rng = np.random.default_rng(3240)
    dur = 0.34
    n = int(round(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR

    # Low wooden frame thump + sub resonance
    freqs = 46.0 + 96.0 * np.exp(-t * 28.0)
    thump = np.sin(2.0 * np.pi * np.cumsum(freqs) / SR) * np.exp(-t * 14.5)
    wood_body = bp_noise(n, 110.0, 520.0, rng) * np.exp(-t * 26.0) * 0.60
    latch_clack = bp_noise(n, 750.0, 2600.0, rng) * np.exp(-t * 95.0) * 0.38

    mono = thump + wood_body + latch_clack
    fade = int(0.025 * SR)
    mono[-fade:] *= np.linspace(1.0, 0.0, fade)
    peak = float(np.max(np.abs(mono)))
    if peak > 1e-12:
        mono = (mono / peak) * 0.58

    # Slight stereo panning slightly right to match door position on right wall
    st = np.empty((n, 2), dtype=np.float32)
    st[:, 0] = (mono * 0.88).astype(np.float32)
    st[:, 1] = (mono * 1.00).astype(np.float32)
    return st


def build_sfx(total_samples: int, shift3: float, shift4: float, shots: list[dict]) -> np.ndarray:
    """Build retimed stereo SFX track keeping all existing SFX plus the ending door-thud."""
    src_sfx = load_pcm_f32(SRC_AUDIO / "sfx.wav", channels=2)
    out = np.zeros((total_samples, 2), dtype=np.float32)

    keep_n = min(int(22.0 * SR), len(src_sfx), total_samples)
    out[:keep_n] += src_sfx[:keep_n]

    def place_slice(src_a: float, src_b: float, dst_t: float) -> None:
        clip = fade_edges(src_sfx[int(src_a * SR):int(src_b * SR)], ms=6.0)
        i0 = int(round(dst_t * SR))
        n = min(len(clip), total_samples - i0)
        if i0 >= 0 and n > 0:
            out[i0:i0 + n] += clip[:n]

    s12_t0 = shots[11]["t0"]
    place_slice(25.55, 25.95, s12_t0 - 0.32)
    place_slice(26.78, 27.15, s12_t0 - 0.12)
    place_slice(32.85, 33.60, 32.85 - shift3)
    place_slice(40.35, 40.85, 40.35 - shift4)

    # Door shut thud SFX at DOOR_THUD_T
    thud = synth_door_thud()
    i_thud = int(round(DOOR_THUD_T * SR))
    n_thud = min(len(thud), total_samples - i_thud)
    if i_thud >= 0 and n_thud > 0:
        out[i_thud:i_thud + n_thud] += thud[:n_thud]

    return out * 10.0 ** (-6.0 / 20.0)


def compute_voice_duck(vo_mono: np.ndarray, n_samples: int) -> np.ndarray:
    """Compute smooth ~3.5 dB extra ducking envelope during active speech."""
    w_len = int(0.25 * SR)
    vo_pad = np.zeros(n_samples, dtype=np.float32)
    n_cp = min(n_samples, len(vo_mono))
    vo_pad[:n_cp] = vo_mono[:n_cp]
    cs = np.concatenate([[0.0], np.cumsum(np.abs(vo_pad), dtype=np.float64)])
    idx = np.arange(n_samples)
    env = (cs[np.clip(idx + w_len // 2, 0, n_samples)] - cs[np.clip(idx - w_len // 2, 0, n_samples)]) / w_len
    ref = np.percentile(env[env > 1e-4], 60) + 1e-9
    return (1.0 - 0.33 * np.clip(env / ref, 0.0, 1.0)).astype(np.float32)


def build_music(vo_mono: np.ndarray, total_samples: int) -> tuple[np.ndarray, dict]:
    """Build continuous Black Catcher bed through TOTAL with smooth 1.5 s cosine fade-out."""
    vo_active = vo_mono[np.abs(vo_mono) > 0.01]
    vo_rms = rms_db(vo_active)

    bc = load_pcm_f32(SRC_AUDIO / "black_catcher.mp3", channels=2, ss=BC_OFFSET, dur=TOTAL + 0.1)
    if len(bc) < total_samples:
        bc = np.pad(bc, ((0, total_samples - len(bc)), (0, 0)))
    else:
        bc = bc[:total_samples]

    bc_rms_src = rms_db(bc)
    bc_gain_db = (vo_rms - 8.0) - bc_rms_src
    bc *= 10.0 ** (bc_gain_db / 20.0)

    # Fade in at start + voice ducking
    fade_in_n = int(0.25 * SR)
    bc[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]

    duck = compute_voice_duck(vo_mono, total_samples)
    bc *= duck[:, None]

    # Smooth 1.5 s cosine fade-out resolving onto the final black
    fade_out_n = int(round(BC_FADE_OUT_DUR * SR))
    u = np.linspace(0.0, 1.0, fade_out_n, dtype=np.float32)
    bc[-fade_out_n:] *= (0.5 * (1.0 + np.cos(np.pi * u)))[:, None]

    stats = {
        "vo_active_rms_dbfs": round(vo_rms, 2),
        "bc_gain_db": round(bc_gain_db, 2),
        "music_story_rms_dbfs": round(rms_db(bc[:total_samples - fade_out_n]), 2),
        "music_tail_rms_dbfs": round(rms_db(bc[-fade_out_n:]), 2),
    }
    return bc, stats


def main() -> None:
    OUT_AUDIO.mkdir(parents=True, exist_ok=True)
    orig_cues = json.loads((HERE / "cues.json").read_text(encoding="utf-8"))
    shifts = orig_cues["shifts"]
    shots = [dict(s) for s in orig_cues["shots"]]
    shots[-1]["t1"] = TOTAL
    shots[-1]["on"] = "scrubbing + Yami exits, door shuts, fade to black"

    vo_mono = load_pcm_f32(OUT_AUDIO / "vo.wav", channels=1)
    total_samples = int(round(TOTAL * SR))

    music, stats = build_music(vo_mono, total_samples)
    sfx = build_sfx(total_samples, shifts["s3"], shifts["s4"], shots)

    vo_st = np.zeros((total_samples, 2), dtype=np.float32)
    vo_n = min(len(vo_mono), total_samples)
    vo_st[:vo_n, 0] = vo_mono[:vo_n]
    vo_st[:vo_n, 1] = vo_mono[:vo_n]
    vo_stem = vo_st * 0.95

    raw_mix = vo_stem + music + sfx
    peak = float(np.abs(raw_mix).max())
    if peak > 0.95:
        raw_mix *= 0.95 / peak

    raw_f32 = OUT_AUDIO / "mix3_raw.f32"
    raw_f32.write_bytes(raw_mix.astype(np.float32).tobytes())
    p1 = subprocess.run(
        [
            "ffmpeg", "-v", "info", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw_f32),
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    js_start = p1.stderr.rfind("{")
    js_end = p1.stderr.rfind("}") + 1
    ln = json.loads(p1.stderr[js_start:js_end])
    ln_af = (
        f"loudnorm=I=-14:TP=-1.5:LRA=9:linear=true:"
        f"measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:"
        f"measured_LRA={ln['input_lra']}:measured_thresh={ln['input_thresh']}:"
        f"offset={ln['target_offset']}"
    )
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw_f32),
            "-af", ln_af,
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
            str(OUT_AUDIO / "mix3.wav"),
        ],
        check=True,
    )
    raw_f32.unlink()

    events = dict(orig_cues["events"])
    events.update({
        "yami_exit_start": YAMI_EXIT_START,
        "door_shut_start": DOOR_SHUT_START,
        "door_thud": DOOR_THUD_T,
        "fade_black0": FADE_BLACK0,
        "fade_black1": FADE_BLACK1,
    })

    cues3 = {
        "story_duration": TOTAL,
        "total": TOTAL,
        "duration": TOTAL,
        "bc_fade_out_start": round(TOTAL - BC_FADE_OUT_DUR, 3),
        "bc_fade_out_dur": BC_FADE_OUT_DUR,
        "levels": stats,
        "shifts": shifts,
        "shots": shots,
        "events": events,
    }
    (HERE / "cues3.json").write_text(json.dumps(cues3, indent=2) + "\n", encoding="utf-8")

    print(
        f"mix3.wav built | total={TOTAL:.3f}s | door_thud={DOOR_THUD_T:.3f}s | "
        f"bc_fade={TOTAL - BC_FADE_OUT_DUR:.3f}->{TOTAL:.3f}s | "
        f"fade_black={FADE_BLACK0:.3f}->{FADE_BLACK1:.3f}s"
    )
    for k, v in stats.items():
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
