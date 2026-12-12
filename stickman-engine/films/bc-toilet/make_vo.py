"""Join the edge-tts segments (Asta narrator, Yami lines) into vo.wav (48 kHz mono) and words.json.
Pauses inside a segment are capped at GAP s; SEGS sets the silence before each segment.
Usage: python -I make_vo.py"""
import json, subprocess, wave, array
from pathlib import Path
HERE = Path(__file__).parent; A = HERE / "audio"; SR = 48000; GAP = 0.30
SEGS = [  # (file stem, speaker, silence before in s, exact text)
    ("s1", "asta", 0.20, "In this world, my captain can slice through space itself. I'm Asta. He's Captain Yami. And he mostly uses it to skip the line for the toilet. Captain Yami has one rule. Never interrupt him in the bathroom. Yesterday, a dungeon boss followed me home. Noelle's water bounced off. Magna's fireball fizzled. I went through three walls. Then it punched the bathroom door."),
    ("s2", "asta", 1.10, "Captain Yami walked out. Still holding his newspaper."),
    ("y1", "yami", 0.45, "Dark Magic. Dimension Slash."),
    ("s3", "asta", 0.90, "The boss split in half. So did the hill behind it. Then he looked at the hole where the bathroom used to be. Then he looked at me."),
    ("y2", "yami", 0.80, "Surpass your limits, Asta. Right here. Right now."),
    ("s4", "asta", 1.10, "I'm still scrubbing."),
]
out = array.array("h"); words = []
for stem, who, pre, text in SEGS:
    out.extend([0] * int(pre * SR))
    pcm = array.array("h", subprocess.run(["ffmpeg", "-v", "error", "-i", str(A / f"{stem}.mp3"), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout)
    tts = json.load(open(A / f"{stem}.words.json"))
    w = [{"s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()), "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split()), "w": p}
         for x in tts for k, p in enumerate(x["w"].split())]
    toks = text.split()
    assert len(w) == len(toks), (stem, len(w), len(toks))
    for x, t in zip(w, toks): assert x["w"].lower() == t.strip(".,?!:").lower(), (stem, x["w"], t)
    cur = max(0.0, w[0]["s"] - 0.05)
    for i, (x, t) in enumerate(zip(w, toks)):
        end = w[i + 1]["s"] if i + 1 < len(w) else x["e"] + 0.15
        seg_end = min(end, x["e"] + GAP) if end - x["e"] > GAP else end
        t0 = len(out) / SR + (x["s"] - cur)
        out.extend(pcm[int(cur * SR):int(seg_end * SR)])
        words.append({"w": t, "t0": round(t0, 3), "t1": round(t0 + x["e"] - x["s"], 3), "who": who})
        cur = end if end - x["e"] > GAP else seg_end
out.extend([0] * int(0.4 * SR))
with wave.open(str(A / "vo.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(out.tobytes())
json.dump({"words": words}, open(HERE / "words.json", "w"))
print("dur", round(len(out) / SR, 2), "words", len(words))
