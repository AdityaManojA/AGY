"""Verify audio/phonk2_stem.wav, audio/old_bed_stem.wav, and audio/mix_phonk2.wav using ffmpeg."""
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).parent
A = HERE / "audio"


def ffmpeg_rms_peak(wav: Path, ss: float, t: float) -> tuple[float, float]:
    r = subprocess.run(
        [
            "ffmpeg", "-v", "info", "-ss", f"{ss:.4f}", "-t", f"{t:.4f}",
            "-i", str(wav), "-af", "astats=metadata=0:reset=0", "-f", "null", "-",
        ],
        capture_output=True, text=True, check=True,
    )
    # Use the "Overall" block at the end of astats output
    idx = r.stderr.rfind("Overall")
    tail = r.stderr[idx:] if idx != -1 else r.stderr
    m_rms = re.search(r"RMS level dB:\s*([-\d.inf]+)", tail)
    m_pk = re.search(r"Peak level dB:\s*([-\d.inf]+)", tail)
    rms = -180.0 if (not m_rms or "inf" in m_rms.group(1)) else float(m_rms.group(1))
    pk = -180.0 if (not m_pk or "inf" in m_pk.group(1)) else float(m_pk.group(1))
    return rms, pk


def main():
    cues = json.loads((HERE / "cues_phonk2.json").read_text(encoding="utf-8"))
    p0 = cues["phonk_entry"]
    manga0 = cues["manga0"]
    phonk_stem = A / "phonk2_stem.wav"
    bed_stem = A / "old_bed_stem.wav"
    mix_wav = A / "mix_phonk2.wav"

    print(f"=== 1. Phonk stem 1s windows from entry ({p0}s) to manga0 ({manga0}s) ===")
    t = p0
    while t < manga0 - 0.05:
        dur = min(1.0, manga0 - t)
        ph_rms, ph_pk = ffmpeg_rms_peak(phonk_stem, t, dur)
        mx_rms, _ = ffmpeg_rms_peak(mix_wav, t, dur)
        print(f"  {t:6.3f}-{t+dur:6.3f}s (dur={dur:.3f}s): phonk_rms={ph_rms:7.2f} dB, phonk_peak={ph_pk:7.2f} dB | mix_rms={mx_rms:7.2f} dB (diff={mx_rms - ph_rms:5.2f} dB)")
        t += 1.0

    # Also check first second after drop
    ph_post, ph_post_pk = ffmpeg_rms_peak(phonk_stem, manga0, 1.0)
    print(f"  {manga0:6.3f}-{manga0+1.0:6.3f}s (post-drop 1s): phonk_rms={ph_post:7.2f} dB, phonk_peak={ph_post_pk:7.2f} dB")

    print(f"\n=== 2. Drop onset check around {manga0}s (+/- 0.05s) in 20ms bins ===")
    onset_t = None
    for i in range(-10, 10):
        ws = manga0 + i * 0.020
        rms, pk = ffmpeg_rms_peak(phonk_stem, ws, 0.020)
        mark = ""
        if rms > -16.0 and onset_t is None:
            onset_t = ws
            mark = " <-- ONSET"
        print(f"  {ws:7.3f}s: rms={rms:7.2f} dB, peak={pk:7.2f} dB{mark}")
    print(f"Detected drop onset: {onset_t:.3f}s (target {manga0:.3f}s, delta={onset_t - manga0:+.3f}s)")

    print("\n=== 3. Old OST/wind bed stem fade-out check ===")
    for ws, wt, label in [
        (25.0, 5.0, "25-30s (honored_one OST)"),
        (34.4, 3.0, "34.4-37.4s (wind bed)"),
        (38.0, 2.4, "38.0-40.4s (last ~2.4s before 40.4)"),
        (40.4, 0.262, "40.4-40.662s (must be < -45 dB)"),
        (40.4, 14.8, "40.4-55.2s (after 40.4s)"),
    ]:
        rms, pk = ffmpeg_rms_peak(bed_stem, ws, wt)
        print(f"  {label:36s}: rms={rms:7.2f} dB, peak={pk:7.2f} dB")

    print("\n=== 4. mix_phonk2.wav loudnorm verification ===")
    r = subprocess.run(
        ["ffmpeg", "-v", "info", "-i", str(mix_wav), "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    print(m.group(0) if m else r.stderr)


if __name__ == "__main__":
    main()
