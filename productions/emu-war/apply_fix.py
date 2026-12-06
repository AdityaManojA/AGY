"""Replace shots in film.json by id from a fix file. Usage: python -I apply_fix.py fix_a.json [fix_b.json ...]"""
import json, sys
D = "D:/Projects/AGY/stickman-engine/films/emu-war/"
film = json.load(open(D + "film.json", encoding="utf-8"))
idx = {s["id"]: i for i, s in enumerate(film["shots"])}
for name in sys.argv[1:]:
    for s in json.load(open(D + name, encoding="utf-8")):
        i = idx[s["id"]]
        old = film["shots"][i]
        assert (s["t0"], s["t1"]) == (old["t0"], old["t1"]), f"{s['id']} timing changed"
        film["shots"][i] = s
        print("replaced", s["id"])
json.dump(film, open(D + "film.json", "w", encoding="utf-8"), indent=1)
