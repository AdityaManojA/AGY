"""Search YouTube for Yami Sukehiro and Black Clover phonk tracks."""
import json
import subprocess
import sys
from pathlib import Path

OUT_DIR = Path(r"D:\Projects\AGY\research\blackclover\phonk2")
OUT_DIR.mkdir(parents=True, exist_ok=True)

QUERIES = [
    "ytsearch10:yami sukehiro phonk",
    "ytsearch10:black clover phonk edit",
]


def search_query(q: str) -> list[dict]:
    cmd = [
        sys.executable, "-m", "yt_dlp",
        "--no-update",
        "--flat-playlist",
        "--dump-single-json",
        q,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    data = json.loads(res.stdout)
    items = []
    for e in data.get("entries", []):
        items.append({
            "query": q,
            "id": e.get("id"),
            "title": e.get("title"),
            "channel": e.get("channel") or e.get("uploader"),
            "duration": e.get("duration"),
            "view_count": e.get("view_count"),
            "url": e.get("url") or f"https://www.youtube.com/watch?v={e.get('id')}",
        })
    return items


def main() -> None:
    all_items = []
    for q in QUERIES:
        print(f"=== {q} ===", flush=True)
        items = search_query(q)
        for it in items:
            dur = it["duration"]
            dur_s = f"{int(dur)//60}:{int(dur)%60:02d}" if dur else "?"
            vc = it["view_count"] or 0
            print(f"  {it['id']} | {dur_s:>5} | {vc:>9} views | {it['title']} ({it['channel']})", flush=True)
        all_items.extend(items)
    (OUT_DIR / "search_results.json").write_text(json.dumps(all_items, indent=2), encoding="utf-8")
    print(f"Saved {len(all_items)} results to search_results.json")


if __name__ == "__main__":
    main()
