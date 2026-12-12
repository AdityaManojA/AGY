"""Fetch full metadata (description, duration, tags) for top phonk candidates."""
import json
import subprocess
import sys
from pathlib import Path

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\phonk2")
IDS = [
    "KLC4Z1AeDQk",  # MONTAGEM TEM QUE TIRAR O CHAPEU - Yami Sukehiro
    "NisU6TIvMhQ",  # Push Past Your Limits - Yami X MANDA BALA - Ariis
    "gdPcW2-H0-A",  # MJLP - Yami Sukehiro
    "_YKCwfSPN6Q",  # TOMA TOMA TOMA - Yami Sukehiro
    "mD0Wp1XH6Xk",  # SLAVA FUNK x ASTA (Slowed & Reverb)
    "OWwSBT1Um-c",  # TRAKELLA (SLOWED + REVERB) Black Clover
    "wBmsTW_45Xg",  # KARVENORA (SLOWED + REVERB) Black Clover
    "xsq-c3rr-ms",  # Eternxlkz - ENOUGH (Phonk) Black Clover
]


def main() -> None:
    results = []
    for vid in IDS:
        url = f"https://www.youtube.com/watch?v={vid}"
        cmd = [sys.executable, "-m", "yt_dlp", "--no-update", "--skip-download", "--dump-single-json", url]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            print(f"{vid}: ERROR {res.stderr[:200]}", flush=True)
            continue
        d = json.loads(res.stdout)
        desc = (d.get("description") or "").replace("\n", " | ")[:280]
        print(f"{vid} ({d.get('duration')}s, {d.get('view_count')} views): {d.get('title')}", flush=True)
        print(f"   desc: {desc}", flush=True)
        results.append({
            "id": vid,
            "title": d.get("title"),
            "channel": d.get("channel"),
            "duration": d.get("duration"),
            "view_count": d.get("view_count"),
            "description": d.get("description"),
        })
    (OUT_DIR / "candidates_meta.json").write_text(json.dumps(results, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
