"""Re-timed Gojo phonk audio for aw-purple-b:
- Phonk enters ~13.3 s before manga0 (27.381 s, matching song 35.365 s)
- Slow fade-in from silence, very subtle (~18-20 dB under narration/music at first, ~10 dB under voice by manga0 - 2 s)
- Song drop (48.646 s) lands on manga0 = 40.662 s with a 30 ms ramp to full manga level
- Old OST/wind bed fades out smoothly over the last ~2.5 s before manga0 (<= -45 dB by 40.4 s)
- Narration, show clips, and SFX kept untouched; two-pass loudnorm I=-14 TP=-1.5
Outputs: audio/mix_phonk2.wav, cues_phonk2.json, plus stems audio/phonk2_stem.wav and audio/old_bed_stem.wav for verification.
"""
import json
import math
import re
import subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

import make_audio as ma

HERE = Path(__file__).parent
A = HERE / "audio"
PHONK_WAV = Path(r"D:\Projects\AGY\research\gojo-phonk\KwnsLKeX-K8.wav")
SR = ma.SR
BEAT = 0.6037
SONG_DROP = 48.646
END_CARD = 1.3
MANGA_BEATS = 22
PRE_PHONK_BEATS = 22  # 22 * 0.6037 = 13.281 s before manga0 -> film ~27.381 s


def load_stereo(p: Path) -> np.ndarray:
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()


def build_base_stems(N_total: int):
    """Reproduce make_audio.py foreground (VO + show clips + non-wind SFX) and old bed (OSTs + wind)."""
    t = 0.2
    words = []
    parts = []
    beats = {}
    clip_times = {}

    for i, item in enumerate(ma.SEGS):
        kind = item[0]
        if kind == "beat":
            beats[str(item[1])] = round(t, 3)
            continue
        if kind == "gap":
            t += item[1]
            continue
        if kind == "clip":
            fname, c0, c1, cw, tag = item[1]
            a = ma.load(ma.RESEARCH / fname)[int(c0 * SR):int(c1 * SR)]
            a = ma.fade(a / (np.abs(a).max() + 1e-9) * 0.85, 0.02, 0.04)
            for wtok, ws, we in cw:
                words.append({
                    "w": wtok,
                    "s": round(t + ws, 3),
                    "e": round(t + we, 3),
                    "brk": wtok[-1] in ".,!?:;",
                })
            clip_times[tag] = {
                "file": fname, "in": c0, "out": c1,
                "at": round(t, 3), "end": round(t + len(a) / SR, 3),
            }
            parts.append((t, a))
            t += len(a) / SR + 0.12
            continue

        mp3 = ma.VO_DIR / f"seg_{i}.mp3"
        a = ma.load(mp3)
        w = json.loads(mp3.with_suffix(".words.json").read_text(encoding="utf-8"))
        lead = np.where(np.abs(a) > 0.01)[0][0] / SR
        a = ma.trim(a)
        w = [
            {
                "w": p,
                "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()),
                "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split()),
            }
            for x in w
            for k, p in enumerate(x["w"].split())
        ]
        toks = item[1].split()
        assert len(toks) == len(w)
        for x, tok in zip(w, toks):
            words.append({
                "w": tok,
                "s": round(t + max(0.0, x["s"] - lead), 3),
                "e": round(t + max(0.0, x["e"] - lead), 3),
                "brk": tok[-1] in ".,!?",
            })
        parts.append((t, ma.fade(a / (np.abs(a).max() + 1e-9) * 0.85, 0.005, 0.01)))
        t += len(a) / SR + 0.18

    dur_story = round(t, 2)
    N = int(dur_story * SR)
    vo = np.zeros(N, dtype=np.float32)
    for s, a in parts:
        idx = int(s * SR)
        n = min(len(a), N - idx)
        if n > 0:
            vo[idx:idx + n] += a[:n]

    def at(word: str, n: int = 0) -> float:
        return [x["s"] for x in words if x["w"].strip(".,?!:;").lower() == word][n]

    def end_at(word: str, n: int = 0) -> float:
        return [x["e"] for x in words if x["w"].strip(".,?!:;").lower() == word][n]

    flash5 = round(end_at("survives") + 0.14, 3)
    buzz1 = round(end_at("dorm", 0) + 0.08, 3)
    slap_t0 = round(end_at("times") + 0.15, 3)
    slaps = [round(slap_t0 + 0.28 * k, 3) for k in range(3)]
    honored_clip = clip_times["honored"]["at"]
    honored_word = round(at("honored"), 3)
    nuke_at = beats["10"]
    wind_at = beats["11"]
    buzz2 = beats["12"]
    blue_hit = round(clip_times["blue"]["at"] + 1.63, 3)
    red_hit = round(clip_times["red"]["at"] + 1.56, 3)

    # Old OSTs
    hp_ost = ma.load(ma.RESEARCH / "zcQvAy3oi0E.wav")
    hp_ost /= np.abs(hp_ost).max() + 1e-9
    music = np.zeros(N, dtype=np.float32)

    hp_src0 = max(0.0, 31.90 - flash5)
    hp_end = round(flash5 + 0.40, 3)
    i0, i1 = 0, min(N, int(hp_end * SR))
    s0 = int(hp_src0 * SR)
    seg1 = hp_ost[s0:s0 + (i1 - i0)].copy()
    k_in, k_out = int(0.15 * SR), int(0.18 * SR)
    seg1[:k_in] *= np.linspace(0.0, 1.0, k_in)
    seg1[-k_out:] *= np.linspace(1.0, 0.0, k_out)
    music[i0:i0 + len(seg1)] += seg1

    ho_ost = ma.load(ma.RESEARCH / "yox2Yz4Ni2o.wav")
    ho_ost /= np.abs(ho_ost).max() + 1e-9
    ho_src0 = 76.56 - (honored_word - honored_clip)
    ho_start = honored_clip
    ho_end = nuke_at + 0.06
    j0, j1 = int(ho_start * SR), min(N, int(ho_end * SR))
    hs0 = int(ho_src0 * SR)
    seg2 = ho_ost[hs0:hs0 + (j1 - j0)].copy()
    k2_in, k2_out = int(0.50 * SR), int(0.08 * SR)
    seg2[:k2_in] *= np.linspace(0.0, 1.0, k2_in)
    seg2[-k2_out:] *= np.linspace(1.0, 0.0, k2_out)
    music[j0:j0 + len(seg2)] += seg2

    w_ = int(0.25 * SR)
    cs = np.concatenate([[0.0], np.cumsum(np.abs(vo))])
    env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
    env_norm = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0.0, 1.0)
    duck = 1.0 - 0.40 * env_norm
    music *= duck * (10.0 ** (-8.5 / 20.0))
    drop_idx = int((honored_word - 0.03) * SR)
    music[drop_idx:j1] *= 10.0 ** (1.5 / 20.0)

    # SFX (identical rng seed to make_audio.py)
    rng = np.random.default_rng(7)
    sfx_fg = np.zeros(N, dtype=np.float32)
    wind_arr = np.zeros(N, dtype=np.float32)

    def place(dst: np.ndarray, idx_t: float, sound: np.ndarray, gain: float):
        pos = int(idx_t * SR)
        if pos >= N:
            return
        n = min(len(sound), N - pos)
        if n > 0:
            dst[pos:pos + n] += gain * sound[:n]

    tb = np.arange(int(0.45 * SR)) / SR
    blue_sfx = ma.filt(rng.standard_normal(len(tb)), [120, 900], "band") * np.sin(np.pi * tb / tb[-1]) ** 1.5
    blue_sfx += 0.5 * np.sin(2 * np.pi * (180 - 110 * tb) * tb) * np.exp(-tb / 0.14)
    blue_sfx /= np.abs(blue_sfx).max() + 1e-9
    place(sfx_fg, blue_hit - 0.08, blue_sfx, 0.45)

    tr = np.arange(int(0.45 * SR)) / SR
    red_sfx = (np.sin(2 * np.pi * (140 - 120 * tr) * tr) + 0.7 * ma.filt(rng.standard_normal(len(tr)), 1200, "low")) * np.exp(-tr / 0.10)
    red_sfx /= np.abs(red_sfx).max() + 1e-9
    place(sfx_fg, red_hit - 0.04, red_sfx, 0.55)

    tf = np.arange(int(0.40 * SR)) / SR
    hit5 = (np.sin(2 * np.pi * (95 - 70 * tf) * tf) + 0.5 * ma.filt(rng.standard_normal(len(tf)), 700, "low")) * np.exp(-tf / 0.08)
    hit5 /= np.abs(hit5).max() + 1e-9
    place(sfx_fg, flash5, hit5, 0.70)

    def make_buzz(dur_s: float, freq_base: float = 610.0, pitch_sweep: float = 0.0) -> np.ndarray:
        t_b = np.arange(int(dur_s * SR)) / SR
        f_inst = freq_base + pitch_sweep * (t_b / dur_s) + 22.0 * np.sin(2 * np.pi * 6.5 * t_b)
        ph = 2 * np.pi * np.cumsum(f_inst) / SR
        sig = 0.65 * np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
        am = 0.7 + 0.3 * np.sin(2 * np.pi * 24.0 * t_b)
        env_b = np.sin(np.pi * np.clip(t_b / dur_s, 0, 1)) ** 0.45
        sig = sig * am * env_b
        sig = ma.filt(sig, [350, 3200], "band")
        return (sig / (np.abs(sig).max() + 1e-9)).astype(np.float32)

    place(sfx_fg, buzz1, make_buzz(0.60, 620.0, -35.0), 0.38)
    place(sfx_fg, buzz2, make_buzz(0.58, 590.0, 75.0), 0.40)

    ts = np.arange(int(0.16 * SR)) / SR
    slap = (
        0.85 * ma.filt(rng.standard_normal(len(ts)), [700, 3600], "band") * np.exp(-ts / 0.025)
        + 0.45 * np.sin(2 * np.pi * (190 - 240 * ts) * ts) * np.exp(-ts / 0.03)
    )
    slap /= np.abs(slap).max() + 1e-9
    for st in slaps:
        place(sfx_fg, st, slap, 0.75)

    nuke_raw = ma.load(ma.RESEARCH / "Xb6j68OUuw8.wav")[int(0.38 * SR):int(3.80 * SR)]
    nuke_sfx = ma.fade(nuke_raw / (np.abs(nuke_raw).max() + 1e-9), 0.015, 0.45)
    place(sfx_fg, nuke_at, nuke_sfx, 0.92)

    wind_dur = max(1.0, buzz2 - wind_at)
    tw = np.arange(int(wind_dur * SR)) / SR
    wind = ma.filt(rng.standard_normal(len(tw)), [220, 850], "band")
    wind *= (0.65 + 0.35 * np.sin(2 * np.pi * 0.45 * tw)) * np.sin(np.pi * tw / tw[-1]) ** 0.5
    wind /= np.abs(wind).max() + 1e-9
    place(wind_arr, wind_at, wind, 0.16)

    fg_mono = vo * 0.9 + sfx_fg
    bed_mono = music + wind_arr
    norm_scale = max(1.0, float(np.abs(fg_mono + bed_mono).max()) / 0.95)
    fg_mono /= norm_scale
    bed_mono /= norm_scale

    fg = np.zeros((N_total, 2), dtype=np.float32)
    bed = np.zeros((N_total, 2), dtype=np.float32)
    vo_out = np.zeros(N_total, dtype=np.float32)
    n_copy = min(N, N_total)
    fg[:n_copy] = fg_mono[:n_copy, None]
    bed[:n_copy] = bed_mono[:n_copy, None]
    vo_out[:n_copy] = (vo * 0.9 / norm_scale)[:n_copy]
    return words, fg, bed, vo_out


def write_wav_f32(path: Path, data: np.ndarray) -> None:
    raw = path.with_suffix(".f32")
    raw.write_bytes(data.astype(np.float32).tobytes())
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw), str(path)],
        check=True,
    )
    raw.unlink()


def two_pass_loudnorm(in_arr: np.ndarray, out_wav: Path) -> dict:
    raw = out_wav.with_suffix(".raw.f32")
    raw.write_bytes(in_arr.astype(np.float32).tobytes())
    p1 = subprocess.run(
        [
            "ffmpeg", "-v", "info", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw),
            "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    assert m, p1.stderr
    stats = json.loads(m.group(0))
    flt = (
        f"loudnorm=I=-14:TP=-1.5:linear=true:"
        f"measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
        f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}"
    )
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw),
            "-af", flt, "-ar", str(SR), "-ac", "2", str(out_wav),
        ],
        check=True,
    )
    raw.unlink()
    return stats


def main():
    cues = json.loads((HERE / "cues.json").read_text(encoding="utf-8"))
    words = cues["words"]
    drop = next(w["s"] for w in reversed(words) if w["w"].strip(".,?!").lower() == "still")
    line_end = next(w["e"] for w in reversed(words) if w["w"].strip(".,?!").lower() == "strongest")

    n_pre = math.ceil((line_end - drop) / BEAT)
    manga0_exact = drop + n_pre * BEAT
    manga0 = round(manga0_exact, 3)  # 40.662
    manga_end_exact = manga0 + MANGA_BEATS * BEAT
    total = round(manga0_exact + MANGA_BEATS * BEAT + END_CARD, 2)  # 55.24
    N = int(round(total * SR))

    _, fg, old_bed, vo_only = build_base_stems(N)

    # Smooth fade-out of old OST/wind bed over the last ~2.5 s before manga0, reaching 0 by 40.4 s
    fade_s = int(round((manga0 - 2.5) * SR))
    fade_e = int(round(40.4 * SR))
    fade_n = fade_e - fade_s
    t_norm = np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
    old_bed[fade_s:fade_e] *= (0.5 * (1.0 + np.cos(np.pi * t_norm)))[:, None]
    old_bed[fade_e:] = 0.0
    # Zero foreground after manga0 so only phonk plays over the manga + end card
    m0_i = int(round(manga0 * SR))
    fg[m0_i:] = 0.0

    # Phonk alignment: song drop (48.646 s) lands EXACTLY on manga0 (40.662 s)
    p0 = round(manga0 - PRE_PHONK_BEATS * BEAT, 3)  # 27.381 s (~13.28 s before manga0)
    song_start = SONG_DROP - (manga0 - p0)          # 35.365 s
    ph_src = load_stereo(PHONK_WAV)
    i0 = int(round(p0 * SR))
    s0 = int(round(song_start * SR))
    n_ph = N - i0
    ph_seg = np.zeros((n_ph, 2), dtype=np.float32)
    avail = min(n_ph, len(ph_src) - s0)
    ph_seg[:avail] = ph_src[s0:s0 + avail]

    # Pre-drop processing on [p0, manga0]:
    # 1) Gentle high-pass (140 Hz) before 31.5 s so pre-breakdown bass never clashes with purple clip / nuke
    m0_rel = m0_i - i0
    hp_sos = butter(2, 140.0, "highpass", fs=SR, output="sos")
    ph_hp = sosfilt(hp_sos, ph_seg[:m0_rel], axis=0).astype(np.float32)
    hp_blend = np.ones(m0_rel, dtype=np.float32)
    b0 = int(round((30.5 - p0) * SR))
    b1 = int(round((32.0 - p0) * SR))
    hp_blend[b0:b1] = np.linspace(1.0, 0.0, b1 - b0, dtype=np.float32)
    hp_blend[b1:] = 0.0
    ph_pre = ph_hp * hp_blend[:, None] + ph_seg[:m0_rel] * (1.0 - hp_blend[:, None])

    # 2) Level-ride slow source dynamics so 1s RMS rises smoothly even across the song's 38.4s breakdown
    pre_mono_sq = np.mean(ph_pre ** 2, axis=1)
    win = int(1.0 * SR)
    cs = np.concatenate([[0.0], np.cumsum(pre_mono_sq, dtype=np.float64)])
    idx_pre = np.arange(m0_rel)
    lo = np.clip(idx_pre - win // 2, 0, m0_rel)
    hi = np.clip(idx_pre + win // 2, 0, m0_rel)
    local_rms = np.sqrt(np.maximum((cs[hi] - cs[lo]) / np.maximum(hi - lo, 1), 1e-10))
    # Reference breakdown RMS (around song 40-48 s -> film 32-40 s)
    ref_s = int(round((32.5 - p0) * SR))
    ref_e = int(round((40.0 - p0) * SR))
    ref_rms = float(np.median(local_rms[ref_s:ref_e]))
    comp = np.clip(ref_rms / np.maximum(local_rms, 1e-4), 0.30, 1.15).astype(np.float32)
    # Crossfade comp -> 1.0 over last 0.15 s before manga0
    k_c = int(0.15 * SR)
    comp[-k_c:] = np.linspace(float(comp[-k_c]), 1.0, k_c, dtype=np.float32)
    ph_pre_norm = ph_pre * comp[:, None]

    # Measure active voice + clip RMS in [p0, manga0] to calibrate exact dB offsets
    base_pre = fg + old_bed
    base_rms_db = 20.0 * np.log10(np.sqrt(np.mean(base_pre[int(27.5 * SR):int(30.8 * SR)] ** 2)) + 1e-9)
    vo_act = vo_only[int(34.37 * SR):int(40.28 * SR)]
    vo_act_rms_db = 20.0 * np.log10(np.sqrt(np.mean(vo_act[np.abs(vo_act) > 0.015] ** 2)) + 1e-9)
    ph_ref_db = 20.0 * np.log10(ref_rms + 1e-9)

    # Target phonk pre-drop RMS curve (relative to base/voice):
    # - Slow fade-in from silence over 3.0 s (27.381 -> 30.381 s) reaching ~20 dB below existing music/clip
    # - Holds subtly (~19-20 dB under base/nuke) through 33.8 s so it never competes with purple clip or nuke SFX
    # - Rises smoothly in dB from 33.8 s -> 38.662 s (manga0 - 2 s) to ~10 dB under active voice
    # - Gently continues rising from -10 dB under voice at 38.662 s to -8 dB under voice at 40.662 s
    t_pre = p0 + np.arange(m0_rel, dtype=np.float64) / SR
    db_low = base_rms_db - 20.0          # ~ -36 dBFS (pre-loudnorm)
    db_2s_pre = vo_act_rms_db - 10.0     # ~ -25 dBFS (~10 dB under voice)
    db_drop_pre = vo_act_rms_db - 8.0    # ~ -23 dBFS right before drop

    # Piecewise-smooth target dB curve
    knots_t = np.array([p0, 30.4, 33.8, manga0 - 2.0, manga0], dtype=np.float64)
    knots_db = np.array([db_low - 6.0, db_low, db_low + 1.5, db_2s_pre, db_drop_pre], dtype=np.float64)
    target_db = np.interp(t_pre, knots_t, knots_db)
    gain_pre = (10.0 ** ((target_db - ph_ref_db) / 20.0)).astype(np.float32)

    # Smooth fade-in from exact 0 over the first 2.8 s (cosine half-bell so entry starts at silence)
    k_fadein = int(2.8 * SR)
    fade_win = 0.5 * (1.0 - np.cos(np.pi * np.linspace(0.0, 1.0, k_fadein, dtype=np.float32)))
    gain_pre[:k_fadein] *= fade_win

    # Full manga level at manga0: 30 ms ramp from gain_pre[-1] up to -4.5 dB raw phonk gain
    loud_g = 10.0 ** (-4.5 / 20.0)
    gain_post = np.full(n_ph - m0_rel, loud_g, dtype=np.float32)
    k_ramp = int(0.030 * SR)
    gain_post[:k_ramp] = np.linspace(float(gain_pre[-1]), loud_g, k_ramp, dtype=np.float32)

    # Fade out smoothly over the 1.3 s end card
    end_rel = int(round(manga_end_exact * SR)) - i0
    k_out = min(len(gain_post) - end_rel, int(1.25 * SR))
    if k_out > 0 and end_rel < len(gain_post):
        t_out = np.linspace(0.0, 1.0, k_out, dtype=np.float32)
        gain_post[end_rel:end_rel + k_out] *= 0.5 * (1.0 + np.cos(np.pi * t_out))
        gain_post[end_rel + k_out:] = 0.0

    phonk = np.zeros((N, 2), dtype=np.float32)
    phonk[i0:m0_i] = ph_pre_norm * gain_pre[:, None]
    phonk[m0_i:] = ph_seg[m0_rel:] * gain_post[:, None]

    out_mix = fg + old_bed + phonk
    peak = float(np.abs(out_mix).max())
    master_scale = 1.0
    if peak > 0.98:
        master_scale = 0.98 / peak
        out_mix *= master_scale
        phonk *= master_scale
        old_bed *= master_scale

    # Two-pass linear loudnorm I=-14 TP=-1.5 so relative stem balances are preserved exactly
    stats = two_pass_loudnorm(out_mix, A / "mix_phonk2.wav")

    # Apply the exact same linear gain from loudnorm to the separate verification stems
    ln_gain_db = float(stats["target_offset"]) + (-14.0 - float(stats["input_i"]))
    # Actually measure exact linear gain between out_mix and mix_phonk2.wav in a clean speech window
    mix_final = load_stereo(A / "mix_phonk2.wav")
    w0, w1 = int(42.0 * SR), int(50.0 * SR)
    exact_scale = float(
        np.sqrt(np.mean(mix_final[w0:w1] ** 2)) / (np.sqrt(np.mean(out_mix[w0:w1] ** 2)) + 1e-12)
    )
    write_wav_f32(A / "phonk2_stem.wav", phonk * exact_scale)
    write_wav_f32(A / "old_bed_stem.wav", old_bed * exact_scale)

    cues_phonk2 = {
        "drop": round(drop, 3),
        "beat": BEAT,
        "manga0": manga0,
        "total": total,
        "phonk_entry": p0,
        "phonk_song_start": round(song_start, 3),
        "song_drop": SONG_DROP,
    }
    (HERE / "cues_phonk2.json").write_text(json.dumps(cues_phonk2, indent=2) + "\n", encoding="utf-8")
    print("cues_phonk2.json:", json.dumps(cues_phonk2))
    print("loudnorm stats:", json.dumps(stats))
    print(f"exact_scale={exact_scale:.5f} (pre-norm base_rms={base_rms_db:.2f} dB, vo_act_rms={vo_act_rms_db:.2f} dB)")


if __name__ == "__main__":
    main()
