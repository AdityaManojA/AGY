import json
import subprocess
from pathlib import Path

DIR = Path(r"D:\Projects\AGY\research\gojo-phonk")
SRC = DIR / "source.mp4"

for name, t0, dur in [("085_098", 85, 13), ("102_108", 102, 6), ("120_129", 120, 9), ("135_145", 135, 10)]:
    cmd = [
        "ffmpeg", "-hide_banner", "-ss", str(t0), "-t", str(dur), "-i", str(SRC),
        "-vf", "scdet=threshold=8", "-f", "null", "-"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    cuts = []
    for line in res.stderr.splitlines():
        if "lavfi.scd.time:" in line:
            rel_t = float(line.split("lavfi.scd.time:")[1].strip().split()[0])
            cuts.append(round(t0 + rel_t, 3))
    print(f"Cuts {name}: {cuts}")

# Update phonk.json with picked track summary
pjson = DIR / "phonk.json"
data = json.loads(pjson.read_text(encoding="utf-8"))
picked = data["tracks"][0]
# Beat 81 is 48.6458s (first beat of drop after 9s dip), Beat 82 is 49.2495s (main 10ms RMS kick transient at 49.220s)
data["picked"] = {
    "id": picked["id"],
    "title": picked["title"],
    "wav": picked["wav"],
    "duration": picked["duration"],
    "bpm": picked["effective_bpm"],
    "beat": picked["beat_interval"],
    "pre_drop_dip": [39.03, 48.64],
    "drop_time": 48.646,
    "main_kick_time": 49.220,
    "second_drop_time": 58.305,
}
pjson.write_text(json.dumps(data, indent=2), encoding="utf-8")
print("Updated phonk.json picked:", data["picked"])
