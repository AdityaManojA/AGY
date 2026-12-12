"""Free TTS (edge-tts) with word timings. Usage: python -I voice.py <voice> <rate> <pitch> <out.mp3> "<text>" """
import asyncio, json, sys
import edge_tts
voice, rate, pitch, out, text = sys.argv[1:6]
async def main():
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    words = []
    with open(out, "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    json.dump(words, open(out.rsplit(".", 1)[0] + ".words.json", "w"), indent=0)
asyncio.run(main())
