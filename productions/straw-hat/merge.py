"""Join film.json (header + shots 1-18) with shots_b.json (shots 19-35) and check the seams."""
import json

D = "D:/Projects/AGY/stickman-engine/films/straw-hat/"
film = json.load(open(D + "film.json", encoding="utf-8"))
b = json.load(open(D + "shots_b.json", encoding="utf-8"))
a = [s for s in film["shots"] if int(s["id"].lstrip("s")) <= 18]
shots = a + b
problems = []
if len(shots) != 35:
    problems.append(f"{len(shots)} shots, expected 35")
for p, n in zip(shots, shots[1:]):
    if abs(p["t1"] - n["t0"]) > 1e-6:
        problems.append(f"gap/overlap {p['id']} t1 {p['t1']} -> {n['id']} t0 {n['t0']}")
cuts = [s["id"] for s in shots if s.get("transitionIn", {}).get("type") == "cut"]
print("shots", len(shots), "end", shots[-1]["t1"], "cuts", cuts)
lens = sorted(s["t1"] - s["t0"] for s in shots)
print("len min %.2f median %.2f max %.2f" % (lens[0], lens[len(lens) // 2], lens[-1]))
print("PROBLEMS:", problems or "none")
if problems:
    raise SystemExit("not written: film.json left unchanged")
film["shots"] = shots
with open(D + "film.json", "w", encoding="utf-8") as fh:
    json.dump(film, fh, indent=1)
