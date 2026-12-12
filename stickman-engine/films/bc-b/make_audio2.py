"""Build revised Phase 1 music/mix for films/bc-b ("Toilet Break") with crossfaded phonk build-up.

Reuses the existing narration (films/bc-b/audio/vo.wav), words.json, shots/events (cues.json),
and SFX (films/bc-toilet/audio/sfx.wav), while replacing the hard-cut phonk transition with a
smooth equal-power crossfade into SLAVA FUNK x ASTA (Slowed & Reverb):
  - Black Catcher fades out smoothly over 2.5 s and is fully gone ~1 beat before manga0 (31.1 s).
  - The phonk build-up enters underneath 8.0 s before manga0 (23.1 s), ducked ~8 dB under VO,
    and crossfades with Black Catcher's fade so two tracks never clash at full level.
  - The phonk drop (song 21.2309 s) lands exactly on manga0 = 31.100 s.
  - Plays loud through the 11.75 s manga section and fades out across the 1.30 s THE END card.
  - Normalizes with loudnorm I=-14 -> films/bc-b/audio/mix2.wav, keeps intermediate stems,
    and writes films/bc-b/cues2.json.

Usage: python films/bc-b/make_audio2.py
"""
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RESEARCH_PHONK = ROOT.parent / "research" / "blackclover" / "phonk2"
SRC_AUDIO = HERE.parent / "bc-toilet" / "audio"
OUT_AUDIO = HERE / "audio"

SR = 48000
BC_OFFSET = 26.0

PHONK_PATH = RESEARCH_PHONK / "slava_funk_bc_mD0Wp1XH6Xk.wav"
PHONK_ID = "mD0Wp1XH6Xk"
PHONK_TITLE = "SLAVA FUNK x ASTA (Slowed & Reverb)"
PHONK_BPM = 117.45
PHONK_BEAT = 0.5108
PHONK_DROP = 21.2309

MANGA0 = 31.100
MANGA_LEN = 11.750
END_CARD_LEN = 1.300
TOTAL = round(MANGA0 + MANGA_LEN + END_CARD_LEN, 3)  # 44.150 s

# Transition parameters
BUILD_LEAD = 8.000       # phonk build-up enters 8.0 s before manga0 (at 23.100 s)
BC_FADE_DUR = 2.500      # Black Catcher smooth fade-out duration
BC_END_GAP = PHONK_BEAT  # BC fully gone ~1 beat before manga0
BC_END = round(MANGA0 - BC_END_GAP, 4)          # 30.5892 s
BC_FADE_START = round(BC_END - BC_FADE_DUR, 4)  # 28.0892 s
PHONK_ENTER = round(MANGA0 - BUILD_LEAD, 4)     # 23.1000 s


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


def build_sfx(total_samples: int, shift3: float, shift4: float, shots: list[dict]) -> np.ndarray:
    """Build retimed stereo SFX track identical to films/bc-b/make_audio.py."""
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


def build_music(vo_mono: np.ndarray, total_samples: int) -> tuple[np.ndarray, np.ndarray, np.ndarray, dict]:
    """Build Black Catcher + crossfaded Slava Funk phonk stems and combined music track."""
    n_bc = int(round(BC_END * SR))
    i_enter = int(round(PHONK_ENTER * SR))
    i_fade0 = int(round(BC_FADE_START * SR))
    i_bc_end = n_bc
    i_manga0 = int(round(MANGA0 * SR))

    vo_active = vo_mono[np.abs(vo_mono) > 0.01]
    vo_rms = rms_db(vo_active)

    # 1. Black Catcher: 0 to BC_END, base level vo_rms - 8 dB
    bc_raw = load_pcm_f32(SRC_AUDIO / "black_catcher.mp3", channels=2, ss=BC_OFFSET, dur=BC_END)[:n_bc]
    bc_rms_src = rms_db(bc_raw)
    bc_gain_db = (vo_rms - 8.0) - bc_rms_src
    bc_raw *= 10.0 ** (bc_gain_db / 20.0)

    fade_in_n = int(0.25 * SR)
    bc_raw[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]

    # 2. Phonk: enters at PHONK_ENTER (song_t = PHONK_DROP - BUILD_LEAD), drop lands at MANGA0
    phonk_song_start = PHONK_DROP - BUILD_LEAD
    phonk_dur = TOTAL - PHONK_ENTER
    ph_raw = load_pcm_f32(PHONK_PATH, channels=2, ss=phonk_song_start, dur=phonk_dur)
    n_ph_avail = total_samples - i_enter
    if len(ph_raw) < n_ph_avail:
        ph_raw = np.pad(ph_raw, ((0, n_ph_avail - len(ph_raw)), (0, 0)))
    else:
        ph_raw = ph_raw[:n_ph_avail]

    # Normalize the phonk build-up section to the same vo_rms - 8 dB base bed as Black Catcher
    n_build = i_manga0 - i_enter
    ph_build_rms_src = rms_db(ph_raw[:n_build])
    ph_build_gain_db = (vo_rms - 8.0) - ph_build_rms_src
    ph_raw *= 10.0 ** (ph_build_gain_db / 20.0)

    # Equal-power crossfade curves (g_bc^2 + g_ph^2 == 1.0 across i_enter .. i_bc_end):
    #   [0 .. i_enter]:         g_bc = 1.0,                      g_ph = 0.0
    #   [i_enter .. i_fade0]:   g_ph eases 0 -> 0.5 (-6 dB),     g_bc = sqrt(1 - g_ph^2) (1.0 -> 0.866)
    #   [i_fade0 .. i_bc_end]:  theta pi/6 -> pi/2: g_bc = cos(theta) -> 0.0, g_ph = sin(theta) -> 1.0
    #   [i_bc_end .. i_manga0]: g_bc = 0.0,                      g_ph = 1.0 (pure phonk riser at -8 dB)
    g_bc = np.zeros(total_samples, dtype=np.float32)
    g_ph = np.zeros(total_samples, dtype=np.float32)

    g_bc[:i_enter] = 1.0
    n_sneak = i_fade0 - i_enter
    u1 = np.linspace(0.0, 1.0, n_sneak, dtype=np.float32)
    theta1 = (np.pi / 6.0) * 0.5 * (1.0 - np.cos(np.pi * u1))
    g_bc[i_enter:i_fade0] = np.cos(theta1)
    g_ph[i_enter:i_fade0] = np.sin(theta1)

    n_xfade = i_bc_end - i_fade0
    u2 = np.linspace(0.0, 1.0, n_xfade, dtype=np.float32)
    theta2 = (np.pi / 6.0) + (np.pi / 3.0) * 0.5 * (1.0 - np.cos(np.pi * u2))
    g_bc[i_fade0:i_bc_end] = np.cos(theta2)
    g_ph[i_fade0:i_bc_end] = np.sin(theta2)

    g_ph[i_bc_end:] = 1.0

    # Apply voice-envelope ducking across the story (0 .. MANGA0)
    duck = compute_voice_duck(vo_mono, i_manga0)
    g_bc[:i_manga0] *= duck
    g_ph[:i_manga0] *= duck

    # Boost phonk cleanly into the drop right at MANGA0 (30ms ramp ending on MANGA0) to play loud
    drop_boost_db = 8.0
    drop_boost_lin = float(10.0 ** (drop_boost_db / 20.0))
    ramp_n = int(0.030 * SR)
    g_ph[i_manga0 - ramp_n:i_manga0] *= np.linspace(1.0, drop_boost_lin, ramp_n, dtype=np.float32)
    g_ph[i_manga0:] *= drop_boost_lin

    # Smooth fade-out across the 1.30 s THE END card
    end_fade_n = int(1.25 * SR)
    g_ph[-end_fade_n:] *= 0.5 * (1.0 + np.cos(np.pi * np.linspace(0.0, 1.0, end_fade_n, dtype=np.float32)))

    bc_stem = np.zeros((total_samples, 2), dtype=np.float32)
    bc_stem[:n_bc] = bc_raw * g_bc[:n_bc, None]

    ph_stem = np.zeros((total_samples, 2), dtype=np.float32)
    ph_stem[i_enter:i_enter + n_ph_avail] = ph_raw * g_ph[i_enter:i_enter + n_ph_avail, None]

    music = bc_stem + ph_stem

    stats = {
        "vo_active_rms_dbfs": round(vo_rms, 2),
        "bc_gain_db": round(bc_gain_db, 2),
        "bc_pre_fade_rms_dbfs": round(rms_db(bc_stem[:i_enter]), 2),
        "bc_fade_window_rms_dbfs": round(rms_db(bc_stem[i_fade0:i_bc_end]), 2),
        "phonk_build_gain_db": round(ph_build_gain_db, 2),
        "phonk_drop_boost_db": drop_boost_db,
        "phonk_build_rms_dbfs": round(rms_db(ph_stem[i_enter:i_manga0]), 2),
        "phonk_drop_rms_dbfs": round(rms_db(ph_stem[i_manga0:total_samples - end_fade_n]), 2),
        "music_story_rms_dbfs": round(rms_db(music[:i_manga0]), 2),
        "music_manga_rms_dbfs": round(rms_db(music[i_manga0:total_samples - end_fade_n]), 2),
    }
    return music, bc_stem, ph_stem, stats


def main() -> None:
    OUT_AUDIO.mkdir(parents=True, exist_ok=True)
    orig_cues = json.loads((HERE / "cues.json").read_text(encoding="utf-8"))
    shifts = orig_cues["shifts"]
    shots = orig_cues["shots"]

    vo_mono = load_pcm_f32(OUT_AUDIO / "vo.wav", channels=1)
    total_samples = int(round(TOTAL * SR))

    music, bc_stem, ph_stem, stats = build_music(vo_mono, total_samples)
    sfx = build_sfx(total_samples, shifts["s3"], shifts["s4"], shots)

    vo_st = np.zeros((total_samples, 2), dtype=np.float32)
    vo_n = min(len(vo_mono), total_samples)
    vo_st[:vo_n, 0] = vo_mono[:vo_n]
    vo_st[:vo_n, 1] = vo_mono[:vo_n]
    vo_stem = vo_st * 0.95

    # Save intermediate stems for level verification
    save_wav_i16(OUT_AUDIO / "music2.wav", music, channels=2)
    save_wav_i16(OUT_AUDIO / "vo2.wav", vo_stem, channels=2)
    save_wav_i16(OUT_AUDIO / "bc2.wav", bc_stem, channels=2)
    save_wav_i16(OUT_AUDIO / "phonk2.wav", ph_stem, channels=2)
    save_wav_i16(OUT_AUDIO / "sfx2.wav", sfx, channels=2)

    raw_mix = vo_stem + music + sfx
    peak = float(np.abs(raw_mix).max())
    if peak > 0.95:
        raw_mix *= 0.95 / peak

    raw_f32 = OUT_AUDIO / "mix2_raw.f32"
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
            str(OUT_AUDIO / "mix2.wav"),
        ],
        check=True,
    )
    raw_f32.unlink()

    cues2 = {
        "story_duration": MANGA0,
        "manga0": MANGA0,
        "beat": PHONK_BEAT,
        "manga_beat": orig_cues["beat"],
        "manga_beats": orig_cues["manga_beats"],
        "manga_len": MANGA_LEN,
        "end_card": END_CARD_LEN,
        "total": TOTAL,
        "duration": TOTAL,
        "phonk": {
            "id": PHONK_ID,
            "title": PHONK_TITLE,
            "bpm": PHONK_BPM,
            "beat": PHONK_BEAT,
            "song_drop": PHONK_DROP,
            "song_enter": round(PHONK_DROP - BUILD_LEAD, 4),
            "film_enter": PHONK_ENTER,
            "bc_fade_start": BC_FADE_START,
            "bc_fade_end": BC_END,
            "drop_at": MANGA0,
        },
        "levels": stats,
        "stems": {
            "mix": "audio/mix2.wav",
            "music": "audio/music2.wav",
            "voice": "audio/vo2.wav",
            "black_catcher": "audio/bc2.wav",
            "phonk": "audio/phonk2.wav",
            "sfx": "audio/sfx2.wav",
        },
        "shifts": shifts,
        "shots": shots,
        "events": orig_cues["events"],
    }
    (HERE / "cues2.json").write_text(json.dumps(cues2, indent=2) + "\n", encoding="utf-8")

    print(
        f"mix2.wav built | manga0={MANGA0:.3f}s | total={TOTAL:.3f}s | "
        f"phonk_enter={PHONK_ENTER:.3f}s | bc_fade={BC_FADE_START:.3f}->{BC_END:.3f}s"
    )
    for k, v in stats.items():
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
