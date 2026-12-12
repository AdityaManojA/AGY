"""Build films/bc-roblox/audio/vo.wav from films/bc-toilet/audio/vo.wav by silencing Yami's TTS lines (y1, y2)
since no clean English dub clips were found, and write films/bc-roblox/words.json without Yami captions.
"""
import array
import json
import subprocess
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC_DIR = HERE.parent / "bc-toilet"
SRC_VO = SRC_DIR / "audio" / "vo.wav"
OUT_AUDIO = HERE / "audio"
OUT_VO = OUT_AUDIO / "vo.wav"

# Exact silence margins verified from bc-toilet/audio/vo.wav:
# y1 ("Dark Magic. Dimension Slash.") sits within [23.80, 26.65]
# y2 ("Surpass your limits, Asta. Right here. Right now.") sits within [34.30, 38.90]
SILENCE_RANGES = [(23.80, 26.65), (34.30, 38.90)]


def main():
    OUT_AUDIO.mkdir(parents=True, exist_ok=True)
    af = ",".join(f"volume=enable='between(t,{a},{b})':volume=0" for a, b in SILENCE_RANGES)
    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-i", str(SRC_VO),
        "-af", af,
        "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
        str(OUT_VO),
    ]
    subprocess.run(cmd, check=True)

    with wave.open(str(OUT_VO), "rb") as w:
        sr = w.getframerate()
        ch = w.getnchannels()
        frames = w.getnframes()
        data = array.array("h", w.readframes(frames))
    for a, b in SILENCE_RANGES:
        peak = max(abs(x) for x in data[int(a * sr):int(b * sr)])
        assert peak == 0, f"Expected silence in [{a}, {b}], got peak={peak}"
    print(f"Wrote {OUT_VO} (sr={sr}, ch={ch}, dur={frames / sr:.3f}s)")

    words_data = json.loads((SRC_DIR / "words.json").read_text(encoding="utf-8"))
    kept = [w for w in words_data["words"] if w.get("who") != "yami"]
    (HERE / "words.json").write_text(json.dumps({"words": kept}, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {HERE / 'words.json'} ({len(kept)} words kept, {len(words_data['words']) - len(kept)} yami words removed)")


if __name__ == "__main__":
    main()
