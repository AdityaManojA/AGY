"""Download top 3 phonk candidates into phonk2/ and analyze BPM, beat grid, build-up, and drop with librosa."""
import json
import subprocess
import sys
from pathlib import Path

import librosa
import numpy as np

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\phonk2")
OUT_DIR.mkdir(parents=True, exist_ok=True)

CANDIDATES = [
    {"id": "KLC4Z1AeDQk", "label": "montagem_yami", "title": "MONTAGEM TEM QUE TIRAR O CHAPEU (SUPER SLOWED + REVERB) - Yami Sukehiro"},
    {"id": "mD0Wp1XH6Xk", "label": "slava_funk_bc", "title": "SLAVA FUNK x ASTA (Slowed & Reverb)"},
    {"id": "OWwSBT1Um-c", "label": "trakella_bc", "title": "TRAKELLA (SLOWED + REVERB) - Black Clover"},
]


def download_wav(vid: str, label: str) -> Path:
    out_wav = OUT_DIR / f"{label}_{vid}.wav"
    if out_wav.exists():
        return out_wav
    url = f"https://www.youtube.com/watch?v={vid}"
    tpl = str(OUT_DIR / f"{label}_{vid}.%(ext)s")
    cmd = [
        sys.executable, "-m", "yt_dlp",
        "--no-update",
        "--js-runtimes", "node",
        "-f", "ba/b",
        "-x", "--audio-format", "wav",
        "-o", tpl,
        url,
    ]
    print(f"Downloading {vid} -> {out_wav.name}...", flush=True)
    subprocess.run(cmd, check=True)
    assert out_wav.exists(), f"Missing {out_wav}"
    return out_wav


def analyze_track(wav_path: Path, meta: dict) -> dict:
    print(f"\nAnalyzing {wav_path.name}...", flush=True)
    y, sr = librosa.load(str(wav_path), sr=22050, mono=True)
    dur = float(len(y) / sr)

    # Beat tracking
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
    bpm = float(np.atleast_1d(tempo)[0])
    beat_times = np.asarray(beats, dtype=np.float64)
    if len(beat_times) > 1:
        beat_period = float(np.median(np.diff(beat_times)))
        bpm_from_grid = 60.0 / beat_period
    else:
        beat_period = 60.0 / max(bpm, 1.0)
        bpm_from_grid = bpm

    # Compute 0.25s-hop RMS (full band & sub-bass < 150 Hz) to detect build-up and hard drops
    hop_sec = 0.25
    hop_len = int(hop_sec * sr)
    win_len = int(0.50 * sr)
    rms_full = librosa.feature.rms(y=y, frame_length=win_len, hop_length=hop_len)[0]
    times = librosa.frames_to_time(np.arange(len(rms_full)), sr=sr, hop_length=hop_len)

    # Low-frequency energy via STFT bins <= 150 Hz
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop_len))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    bass_mask = freqs <= 150.0
    bass_rms = np.sqrt(np.mean(S[bass_mask, :] ** 2, axis=0))
    bass_rms = bass_rms[:len(rms_full)]
    times = times[:len(rms_full)]

    rms_db = 20.0 * np.log10(rms_full + 1e-9)
    bass_db = 20.0 * np.log10(bass_rms + 1e-9)

    # Find candidate drops in the first 75% of the track (avoiding tail):
    # A hard drop has a sharp rise in 4s post-window vs 4s pre-window in both full RMS and bass RMS.
    w_pre = int(4.0 / hop_sec)
    w_post = int(4.0 / hop_sec)
    best_drops = []
    for i in range(int(5.0 / hop_sec), min(len(times) - w_post, int(0.75 * len(times)))):
        pre_bass = float(np.mean(bass_db[max(0, i - w_pre):i]))
        post_bass = float(np.mean(bass_db[i:i + w_post]))
        pre_full = float(np.mean(rms_db[max(0, i - w_pre):i]))
        post_full = float(np.mean(rms_db[i:i + w_post]))
        # Also require post_full to be genuinely loud (near track peak)
        peak_ref = float(np.percentile(rms_db, 90))
        if post_full < peak_ref - 6.0:
            continue
        score = (post_bass - pre_bass) + 0.8 * (post_full - pre_full)
        best_drops.append((score, float(times[i]), post_bass - pre_bass, post_full - pre_full, post_full))

    best_drops.sort(reverse=True)
    # Cluster top drop candidates separated by >= 6s
    top_drops = []
    for sc, t_cand, db_b, db_f, pf in best_drops:
        if all(abs(t_cand - prev["raw_t"]) > 6.0 for prev in top_drops):
            # Snap to nearest beat
            nearest_beat = float(beat_times[np.argmin(np.abs(beat_times - t_cand))]) if len(beat_times) else t_cand
            # Estimate build-up start: 12-20 beats (~6-10s) before drop, or where energy starts rising / quiet intro starts
            build_start = max(0.0, nearest_beat - 8.0)
            # Snap build_start to beat grid
            if len(beat_times):
                build_start = float(beat_times[np.argmin(np.abs(beat_times - build_start))])
            top_drops.append({
                "raw_t": round(t_cand, 3),
                "drop_time": round(nearest_beat, 4),
                "build_up_start": round(build_start, 4),
                "build_duration": round(nearest_beat - build_start, 4),
                "bass_jump_db": round(db_b, 2),
                "full_jump_db": round(db_f, 2),
                "post_full_db": round(pf, 2),
                "score": round(sc, 2),
            })
        if len(top_drops) >= 3:
            break

    # 1-second energy summary for inspection
    profile_1s = []
    for sec in range(0, min(60, int(dur))):
        mask = (times >= sec) & (times < sec + 1.0)
        if np.any(mask):
            profile_1s.append({
                "t": sec,
                "rms_db": round(float(np.mean(rms_db[mask])), 1),
                "bass_db": round(float(np.mean(bass_db[mask])), 1),
            })

    primary = top_drops[0] if top_drops else {"drop_time": 0.0, "build_up_start": 0.0}
    print(f"  dur={dur:.2f}s | bpm={bpm_from_grid:.2f} (beat={beat_period:.4f}s)")
    for d in top_drops:
        print(f"  drop candidate: drop={d['drop_time']:.3f}s (raw {d['raw_t']:.2f}s), build={d['build_up_start']:.3f}s ({d['build_duration']:.2f}s), bass_jump={d['bass_jump_db']:+.1f}dB, full_jump={d['full_jump_db']:+.1f}dB, score={d['score']}")

    return {
        "id": meta["id"],
        "label": meta["label"],
        "title": meta["title"],
        "wav_path": str(wav_path),
        "duration": round(dur, 3),
        "bpm": round(bpm_from_grid, 3),
        "librosa_tempo": round(bpm, 3),
        "beat_period": round(beat_period, 4),
        "beat_grid": [round(float(b), 4) for b in beat_times],
        "build_up_start": primary["build_up_start"],
        "drop_time": primary["drop_time"],
        "drop_candidates": top_drops,
        "profile_1s": profile_1s,
    }


def main() -> None:
    entries = []
    for c in CANDIDATES:
        wav = download_wav(c["id"], c["label"])
        info = analyze_track(wav, c)
        entries.append(info)

    out_json = OUT_DIR / "phonk2.json"
    out_json.write_text(json.dumps({"tracks": entries}, indent=2), encoding="utf-8")
    print(f"\nWrote {out_json}", flush=True)


if __name__ == "__main__":
    main()
