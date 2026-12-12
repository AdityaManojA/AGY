"""Refine drop onset, build-up start, and drop-region BPM/beat grid for all 3 tracks in phonk2.json."""
import json
from pathlib import Path
import librosa
import numpy as np
from scipy.signal import butter, sosfilt

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\phonk2")
data = json.loads((OUT_DIR / "phonk2.json").read_text(encoding="utf-8"))

for tr in data["tracks"]:
    y, sr = librosa.load(tr["wav_path"], sr=22050, mono=True)
    dur = float(len(y) / sr)

    # Check drop-region BPM around primary drop (drop .. drop + 18s)
    d_est = tr["drop_time"]
    y_drop = y[int(max(0, d_est - 1.0) * sr):int(min(dur, d_est + 18.0) * sr)]
    tempo_drop, beats_drop = librosa.beat.beat_track(y=y_drop, sr=sr, units="time")
    beats_drop_abs = beats_drop + max(0.0, d_est - 1.0)
    beat_diff_drop = float(np.median(np.diff(beats_drop_abs))) if len(beats_drop_abs) > 1 else tr["beat_period"]
    bpm_drop = 60.0 / beat_diff_drop

    # Full track beat_track with drop-region prior or check exact sub-bass kick onset near d_est
    low = sosfilt(butter(4, 130.0, "low", fs=sr, output="sos"), y)
    t_win0 = max(0.0, d_est - 1.0)
    t_win1 = min(dur, d_est + 0.5)
    seg_low = np.abs(low[int(t_win0 * sr):int(t_win1 * sr)])
    # Find first sample where smoothed 20ms low-band envelope crosses 50% of its post-drop peak
    sm = np.convolve(seg_low, np.ones(int(0.02 * sr)) / int(0.02 * sr), mode="same")
    post_pk = float(np.max(sm))
    cross = np.where(sm >= 0.45 * post_pk)[0]
    exact_drop = float(t_win0 + cross[0] / sr) if len(cross) else d_est

    # Find build-up start: look 6-12s before exact_drop where pre-drop RMS drops/builds
    hop = int(0.1 * sr)
    rms = librosa.feature.rms(y=y, frame_length=int(0.2 * sr), hop_length=hop)[0]
    times = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
    low_rms = librosa.feature.rms(y=low, frame_length=int(0.2 * sr), hop_length=hop)[0]
    low_db = 20 * np.log10(low_rms + 1e-9)

    # Look back 6..12s before exact_drop for a clear structural transition (beat aligned)
    full_beats = np.asarray(tr["beat_grid"], dtype=np.float64)
    cand_build = max(0.0, exact_drop - 8.5)
    # Also check where low_db drops significantly before exact_drop (breakdown/build start)
    mask_pre = (times >= max(0.0, exact_drop - 12.0)) & (times <= exact_drop - 4.0)
    if np.any(mask_pre):
        # Find where low_db transitions down into breakdown (biggest 1s drop in low_db)
        idx_pre = np.where(mask_pre)[0]
        diffs = [float(np.mean(low_db[max(0, i-10):i]) - np.mean(low_db[i:i+10])) for i in idx_pre]
        best_break_t = float(times[idx_pre[int(np.argmax(diffs))]])
        if 5.5 <= (exact_drop - best_break_t) <= 10.5:
            cand_build = best_break_t

    # Snap build_up_start to nearest beat if within 0.5s
    if len(full_beats):
        nb = float(full_beats[np.argmin(np.abs(full_beats - cand_build))])
        if abs(nb - cand_build) < 0.6:
            cand_build = nb

    print(f"{tr['label']} ({tr['id']}):")
    print(f"  full_bpm={tr['bpm']:.2f}, drop_bpm={bpm_drop:.2f} (beat={beat_diff_drop:.4f}s)")
    print(f"  d_est={d_est:.4f}s -> exact_drop={exact_drop:.4f}s, build_up_start={cand_build:.4f}s (build_len={exact_drop - cand_build:.2f}s)")

    # Update track entry with refined fields while preserving librosa beat grid
    tr["drop_region_bpm"] = round(bpm_drop, 3)
    tr["drop_region_beat_period"] = round(beat_diff_drop, 4)
    tr["exact_drop_time"] = round(exact_drop, 4)
    tr["build_up_start"] = round(cand_build, 4)
    tr["drop_time"] = round(exact_drop, 4)
    tr["build_duration"] = round(exact_drop - cand_build, 4)

# Mark chosen track
for tr in data["tracks"]:
    tr["selected"] = (tr["id"] == "mD0Wp1XH6Xk")

data["selected_id"] = "mD0Wp1XH6Xk"
data["selection_reason"] = (
    "SLAVA FUNK x ASTA (Slowed & Reverb) has the clearest 8.2s build-up (13.0s -> 21.2s) "
    "with a clean pre-drop low-end strip at 19-21s followed by a massive +22 dB bass drop at 21.19s "
    "and sustained heavy energy for >14s."
)
(OUT_DIR / "phonk2.json").write_text(json.dumps(data, indent=2), encoding="utf-8")
print("\nUpdated phonk2.json")
