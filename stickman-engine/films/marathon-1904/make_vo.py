"""Tighten the edge-tts take: cap pauses at GAP s, write vo.wav (48 kHz mono) and words.json with narration punctuation.
Usage: python -I make_vo.py  (run from anywhere)"""
import json, subprocess, wave, array
from pathlib import Path
HERE = Path(__file__).parent; A = HERE / "audio"
SRC = A / "t_en-US-AndrewNeural.mp3"; GAP = 0.30; LEAD = 0.20; SR = 48000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SRC), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
pcm = array.array("h", raw)
tts = json.load(open(A / "t_en-US-AndrewNeural.words.json"))
# split merged boundaries ("November 1916") evenly into tokens
w = [{"w": p, "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split())}
     for x in tts for k, p in enumerate(x["w"].split())]
toks = (HERE.parents[2] / "productions/marathon-1904/narration.txt").read_text().split()
assert len(w) == len(toks), (len(w), len(toks))
for x, t in zip(w, toks): assert x["w"].strip(".,?!:").lower() == t.strip(".,?!:").lower(), (x["w"], t)
out = array.array("h", [0] * int(LEAD * SR)); words = []; cur = max(0.0, w[0]["s"] - 0.05)
for i, (x, t) in enumerate(zip(w, toks)):
    end = w[i + 1]["s"] if i + 1 < len(w) else x["e"] + 0.4
    seg_end = min(end, x["e"] + GAP) if end - x["e"] > GAP else end  # keep at most GAP s of pause
    t0 = len(out) / SR + (x["s"] - cur)
    out.extend(pcm[int(cur * SR):int(seg_end * SR)])
    words.append({"w": t, "t0": round(t0, 3), "t1": round(t0 + x["e"] - x["s"], 3)})
    cur = end if end - x["e"] > GAP else seg_end
with wave.open(str(A / "vo.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(out.tobytes())
json.dump({"words": words}, open(HERE / "words.json", "w"))
print("dur", round(len(out) / SR, 2), "words", len(words), "w/s", round(len(words) / words[-1]["t1"], 2))
