"""Add Gojo phonk ending to aw-purple-b: builds audio/mix_phonk.wav and cues_phonk.json from audio/mix.wav + KwnsLKeX-K8.wav."""
import json
import math
import subprocess
from pathlib import Path
import numpy as np

HERE = Path(__file__).parent
A = HERE / "audio"
PHONK_WAV = Path(r"D:\Projects\AGY\research\gojo-phonk\KwnsLKeX-K8.wav")
SR = 48000
BEAT = 0.6037
SONG_DROP = 48.646
END_CARD = 1.3
MANGA_BEATS = 22


def load_stereo(p: Path) -> np.ndarray:
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()


def main():
    cues = json.loads((HERE / "cues.json").read_text(encoding="utf-8"))
    words = cues["words"]
    drop = next(w["s"] for w in reversed(words) if w["w"].strip(".,?!").lower() == "still")
    line_end = next(w["e"] for w in reversed(words) if w["w"].strip(".,?!").lower() == "strongest")

    n_pre = math.ceil((line_end - drop) / BEAT)
    manga0_exact = drop + n_pre * BEAT
    manga0 = round(manga0_exact, 3)
    manga_end_exact = manga0_exact + MANGA_BEATS * BEAT
    total = round(manga0_exact + MANGA_BEATS * BEAT + END_CARD, 2)
    N = int(round(total * SR))

    # Base track from existing audio/mix.wav (honored_one already ended at 31.013s; voice remains untouched)
    mix_in = load_stereo(A / "mix.wav")
    base = np.zeros((N, 2), dtype=np.float32)
    m_len = min(len(mix_in), N)
    base[:m_len] = mix_in[:m_len]

    # Phonk enters 2 beats before drop (in its pre-drop dip); song's 48.646s drop aligns to drop
    p0 = drop - 2 * BEAT
    song_start = SONG_DROP - (drop - p0)
    ph_src = load_stereo(PHONK_WAV)
    i0 = int(round(p0 * SR))
    s0 = int(round(song_start * SR))
    n_ph = N - i0
    ph_seg = np.zeros((n_ph, 2), dtype=np.float32)
    avail = min(n_ph, len(ph_src) - s0)
    ph_seg[:avail] = ph_src[s0:s0 + avail]

    # Fade-in in pre-drop dip, fade-out over the 1.3s end card
    k_in = int(0.25 * SR)
    ph_seg[:k_in] *= np.linspace(0.0, 1.0, k_in, dtype=np.float32)[:, None]
    end_i = int(round(manga_end_exact * SR)) - i0
    k_out = min(n_ph - end_i, int(1.25 * SR))
    if k_out > 0 and end_i < n_ph:
        ph_seg[end_i:end_i + k_out] *= np.linspace(1.0, 0.0, k_out, dtype=np.float32)[:, None]
        ph_seg[end_i + k_out:] = 0.0

    # Envelope of base voice over [p0, manga0] to keep phonk ~8 dB under voice, then ramp loud at manga0
    base_mono = np.mean(np.abs(base), axis=1)
    w_ = int(0.22 * SR)
    cs = np.concatenate([[0.0], np.cumsum(base_mono)])
    idx = np.arange(N)
    env = (cs[np.clip(idx + w_ // 2, 0, N)] - cs[np.clip(idx - w_ // 2, 0, N)]) / w_
    speech_region = env[i0:int(round(manga0_exact * SR))]
    ref = np.percentile(speech_region[speech_region > 1e-4], 70) if np.any(speech_region > 1e-4) else 0.1
    env_norm = np.clip(env / (ref + 1e-9), 0.0, 1.0)

    # Gain schedule: -14.5 dB base under final lines, -3.5 dB extra duck under active words (~ -18 dB total -> ~8 dB under voice)
    gain = np.zeros(N, dtype=np.float32)
    m0_i = int(round(manga0_exact * SR))
    under_db = -14.5 - 3.5 * env_norm[i0:m0_i]
    gain[i0:m0_i] = 10.0 ** (under_db / 20.0)

    # Smooth 50ms ramp up at manga0 to -4.5 dB (loud manga edit level matching aw-wheel / bc-toilet)
    loud_g = 10.0 ** (-4.5 / 20.0)
    k_ramp = int(0.05 * SR)
    gain[m0_i:] = loud_g
    if m0_i + k_ramp <= N:
        gain[m0_i:m0_i + k_ramp] = np.linspace(float(gain[m0_i - 1]), loud_g, k_ramp, dtype=np.float32)

    phonk = np.zeros((N, 2), dtype=np.float32)
    phonk[i0:] = ph_seg * gain[i0:, None]

    # Diagnostic check: voice vs phonk RMS during active words in [drop, line_end]
    d0 = int(round(drop * SR))
    d1 = int(round(line_end * SR))
    speech_mask = env_norm[d0:d1] > 0.35
    vo_rms = 20 * np.log10(np.sqrt(np.mean(base[d0:d1][speech_mask] ** 2)) + 1e-9)
    ph_rms = 20 * np.log10(np.sqrt(np.mean(phonk[d0:d1][speech_mask] ** 2)) + 1e-9)
    print(f"Under final line: voice={vo_rms:.2f} dB, phonk={ph_rms:.2f} dB (diff={vo_rms - ph_rms:.2f} dB)")

    out_mix = base + phonk
    peak = np.abs(out_mix).max()
    if peak > 0.98:
        out_mix /= peak / 0.98

    raw = A / "mix_phonk_raw.f32"
    raw.write_bytes(out_mix.astype(np.float32).tobytes())
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw),
            "-af", "loudnorm=I=-14:TP=-1.5", "-ar", str(SR), "-ac", "2", str(A / "mix_phonk.wav"),
        ],
        check=True,
    )
    raw.unlink()

    cues_phonk = {
        "drop": round(drop, 3),
        "beat": BEAT,
        "manga0": manga0,
        "total": total,
    }
    (HERE / "cues_phonk.json").write_text(json.dumps(cues_phonk, indent=2) + "\n", encoding="utf-8")
    print("cues_phonk.json:", json.dumps(cues_phonk))


if __name__ == "__main__":
    main()
