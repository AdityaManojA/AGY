import os
import subprocess
import sys
from pathlib import Path
from faster_whisper import WhisperModel

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\yami")
OUT_DIR.mkdir(parents=True, exist_ok=True)

Y1_IDS = ["TjZhfF50VgE", "Z8ZDAdU_Otk", "U5hR5wYigOo"]
Y2_IDS = ["MYDOMYgFewA", "Cwk0bXiVRao", "mMbCTopV0zA"]

def download_audio(vid_id, prefix):
    existing = list(OUT_DIR.glob(f"{prefix}_{vid_id}.*"))
    existing = [p for p in existing if not p.name.endswith(".part") and "_win" not in p.name]
    if existing:
        return existing[0]
    url = f"https://www.youtube.com/watch?v={vid_id}"
    out_tpl = str(OUT_DIR / f"{prefix}_{vid_id}.%(ext)s")
    cmd = [
        sys.executable, "-m", "yt_dlp",
        "--no-update",
        "--js-runtimes", "node",
        "-f", "ba/b",
        "-x", "--audio-format", "wav",
        "-o", out_tpl,
        url,
    ]
    print("Running:", " ".join(cmd), flush=True)
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"yt-dlp failed for {vid_id}: {res.stderr}", flush=True)
        return None
    found = [p for p in OUT_DIR.glob(f"{prefix}_{vid_id}.*") if "_win" not in p.name]
    return found[0] if found else None

def get_duration(path):
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True, text=True, check=True
    )
    return float(res.stdout.strip())

def scan_file(model, path, keywords):
    dur = get_duration(path)
    print(f"\n=== Scanning {path.name} (dur={dur:.2f}s) ===", flush=True)
    win_dir = OUT_DIR / "windows"
    win_dir.mkdir(exist_ok=True)
    step = 20.0
    t = 0.0
    idx = 0
    while t < dur:
        wpath = win_dir / f"{path.stem}_win{idx:02d}.wav"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-t", "22", "-i", str(path), "-ar", "16000", "-ac", "1", str(wpath)],
            check=True
        )
        segments, info = model.transcribe(str(wpath), word_timestamps=True, language="en")
        for seg in segments:
            txt = seg.text.strip()
            abs_s = t + seg.start
            abs_e = t + seg.end
            hit = any(k in txt.lower() for k in keywords)
            marker = " *** HIT ***" if hit else ""
            print(f"  [{abs_s:6.2f} - {abs_e:6.2f}] (nsp={seg.no_speech_prob:.2f}, lp={seg.avg_logprob:.2f}) {txt}{marker}", flush=True)
            if hit and seg.words:
                wlist = " ".join(f"{w.word.strip()}({t+w.start:.2f}-{t+w.end:.2f})" for w in seg.words)
                print(f"      words: {wlist}", flush=True)
        t += step
        idx += 1

def main():
    print("Loading faster_whisper base cpu int8...", flush=True)
    model = WhisperModel("base", device="cpu", compute_type="int8")
    for vid in Y1_IDS:
        p = download_audio(vid, "y1")
        if p:
            scan_file(model, p, ["dimension", "slash", "dark", "magic"])
    for vid in Y2_IDS:
        p = download_audio(vid, "y2")
        if p:
            scan_file(model, p, ["surpass", "limit", "right", "asta"])

if __name__ == "__main__":
    main()
