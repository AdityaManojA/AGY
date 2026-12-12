import json
from pathlib import Path
import librosa
import numpy as np
from scipy.signal import butter, sosfilt

DIR = Path(r"D:\Projects\AGY\research\gojo-phonk")

TRACKS = [
    {"id": "KwnsLKeX-K8", "title": "NO BATIDÃO [SUPER SLOWED] [SATORU GOJO]"},
    {"id": "FEwtt7sMcgQ", "title": 'DIA DE FIESTA (ULTRA SLOWED + REVERB) | "Satoru Gojo" EDIT'},
]


def analyze_track(track):
    wav = DIR / f"{track['id']}.wav"
    y, sr = librosa.load(str(wav), sr=22050, mono=True)
    dur = float(len(y) / sr)

    # Beat tracking
    onset_env = librosa.onset.onset_strength(y=y, sr=sr)
    tempo, beat_frames = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, trim=False)
    bpm = float(np.atleast_1d(tempo)[0])
    beat_times = librosa.frames_to_time(beat_frames, sr=sr)

    # Median IBI check for tighter beat period
    ibis = np.diff(beat_times)
    med_ibi = float(np.median(ibis)) if len(ibis) else (60.0 / bpm)
    eff_bpm = 60.0 / med_ibi

    # Low-end bass energy (<160 Hz) and full-band RMS per beat
    sos_bass = butter(2, 160.0, btype="low", fs=sr, output="sos")
    y_bass = sosfilt(sos_bass, y)

    beat_stats = []
    for k, bt in enumerate(beat_times):
        i0 = int(bt * sr)
        i1 = int((beat_times[k + 1] if k + 1 < len(beat_times) else min(dur, bt + med_ibi)) * sr)
        if i1 <= i0:
            continue
        seg = y[i0:i1]
        seg_b = y_bass[i0:i1]
        rms = float(np.sqrt(np.mean(seg ** 2)))
        bass_rms = float(np.sqrt(np.mean(seg_b ** 2)))
        peak = float(np.max(np.abs(seg)))
        beat_stats.append({
            "beat": k,
            "t": round(float(bt), 4),
            "rms": round(rms, 4),
            "bass": round(bass_rms, 4),
            "peak": round(peak, 4),
        })

    # Find drop candidates: look for a beat with high RMS & bass preceded by a quiet dip (2-6 beats prior)
    candidates = []
    for k in range(4, len(beat_stats) - 8):
        pre_rms = np.mean([beat_stats[j]["rms"] for j in range(max(0, k - 4), k)])
        pre_bass = np.mean([beat_stats[j]["bass"] for j in range(max(0, k - 4), k)])
        min_pre_rms = min(beat_stats[j]["rms"] for j in range(max(0, k - 3), k))
        post_rms = np.mean([beat_stats[j]["rms"] for j in range(k, min(len(beat_stats), k + 6))])
        post_bass = np.mean([beat_stats[j]["bass"] for j in range(k, min(len(beat_stats), k + 6))])
        jump = (post_rms + 1e-5) / (min_pre_rms + 1e-4)
        bass_jump = (post_bass + 1e-5) / (pre_bass + 1e-4)
        score = float(post_rms * (jump ** 0.5) * (bass_jump ** 0.5))
        candidates.append({
            "beat": beat_stats[k]["beat"],
            "t": beat_stats[k]["t"],
            "score": round(score, 4),
            "pre_rms": round(float(pre_rms), 4),
            "min_pre_rms": round(float(min_pre_rms), 4),
            "post_rms": round(float(post_rms), 4),
            "pre_bass": round(float(pre_bass), 4),
            "post_bass": round(float(post_bass), 4),
        })

    # Deduplicate nearby candidates (within 3s) keeping highest score
    candidates.sort(key=lambda x: x["score"], reverse=True)
    top_drops = []
    for c in candidates:
        if all(abs(c["t"] - d["t"]) > 3.0 for d in top_drops):
            top_drops.append(c)
        if len(top_drops) >= 5:
            break

    # Also build 0.25s RMS timeline for manual inspection
    hop_s = 0.25
    env_timeline = []
    t_cur = 0.0
    while t_cur < dur:
        s0 = int(t_cur * sr)
        s1 = min(len(y), int((t_cur + hop_s) * sr))
        if s1 > s0:
            r = float(np.sqrt(np.mean(y[s0:s1] ** 2)))
            b = float(np.sqrt(np.mean(y_bass[s0:s1] ** 2)))
            env_timeline.append([round(t_cur, 2), round(r, 4), round(b, 4)])
        t_cur += hop_s

    main_drop = top_drops[0]["t"] if top_drops else 0.0
    return {
        "id": track["id"],
        "title": track["title"],
        "wav": str(wav),
        "duration": round(dur, 3),
        "librosa_bpm": round(bpm, 3),
        "effective_bpm": round(eff_bpm, 3),
        "beat_interval": round(med_ibi, 4),
        "main_drop": main_drop,
        "top_drop_candidates": top_drops,
        "beat_grid": [round(float(x), 4) for x in beat_times],
        "beat_stats": beat_stats,
        "env_025s": env_timeline,
    }


def main():
    results = [analyze_track(t) for t in TRACKS]
    out = {"tracks": results}
    (DIR / "phonk.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    for r in results:
        print(f"=== {r['id']} | {r['title']} ===")
        print(f"  dur={r['duration']}s | librosa_bpm={r['librosa_bpm']} | eff_bpm={r['effective_bpm']} | beat={r['beat_interval']}s | beats={len(r['beat_grid'])}")
        print("  Top drop candidates:")
        for c in r["top_drop_candidates"]:
            print(f"    t={c['t']}s (beat {c['beat']}) score={c['score']} pre_rms={c['pre_rms']} (min {c['min_pre_rms']}) -> post_rms={c['post_rms']} | bass {c['pre_bass']} -> {c['post_bass']}")


if __name__ == "__main__":
    main()
