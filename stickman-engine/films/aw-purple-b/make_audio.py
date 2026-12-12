"""Hollow Purple (Style B): Kenji VO + real JJK clips (Blue, Red, Honored One, Hollow Purple) + OSTs + SFX -> audio/mix.wav, cues.json."""
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
A = HERE / "audio"
VO_DIR = A / "vo"
RESEARCH = HERE.parent.parent.parent / "research" / "gojo-purple"
VOICE_PY = HERE.parent / "spin-town" / "voice.py"
SR = 48000
VOICE, RATE = "en-US-AndrewNeural", "+12%"

# 13 beats following aw-purple_SCRIPT.md
SEGS = [
    ("beat", 1),
    ("vo", "In this world, my teacher can erase anything."),
    ("beat", 2),
    ("vo", "He has three moves."),
    ("gap", 0.1),
    ("beat", 3),
    ("vo", "Blue pulls everything in."),
    ("clip", ("7whb-4g9Kic.wav", 5.90, 8.00, [
        ("Cursed", 0.06, 0.35),
        ("technique", 0.35, 0.65),
        ("lapse:", 0.65, 1.15),
        ("BLUE!", 1.63, 2.05),
    ], "blue")),
    ("beat", 4),
    ("vo", "Red pushes everything out."),
    ("clip", ("7whb-4g9Kic.wav", 8.78, 10.90, [
        ("Cursed", 0.04, 0.35),
        ("technique", 0.35, 0.65),
        ("reversal:", 0.65, 1.15),
        ("RED!", 1.56, 2.05),
    ], "red")),
    ("beat", 5),
    ("vo", "And if he ever puts them together, nothing survives."),
    ("gap", 0.75),  # 6-frame flash of purple sphere, then black
    ("beat", 6),
    ("vo", "Last night, a mosquito got into our dorm."),
    ("gap", 0.65),  # mosquito buzz orbits his head
    ("beat", 7),
    ("vo", "He missed it eleven times."),
    ("gap", 1.15),  # three quick slaps, all miss
    ("beat", 8),
    ("clip", ("1Qd3BiDrQGM.wav", 18.33, 24.30, [
        ("Throughout", 0.00, 0.40),
        ("heaven", 0.40, 0.96),
        ("and", 0.96, 1.18),
        ("earth,", 1.18, 1.68),
        ("I", 2.93, 3.76),
        ("alone", 3.76, 4.24),
        ("am", 4.24, 4.80),
        ("the", 4.80, 5.08),
        ("honored", 5.08, 5.58),
        ("one.", 5.58, 5.95),
    ], "honored")),
    ("beat", 9),
    ("clip", ("CpXVaAz_qzo.wav", 19.35, 25.00, [
        ("to", 0.00, 0.16),
        ("create", 0.16, 0.54),
        ("imaginary", 0.54, 1.12),
        ("mass.", 1.12, 1.70),
        ("Imaginary", 2.40, 3.10),
        ("technique:", 3.10, 3.48),
        ("Hollow", 4.16, 4.52),
        ("Purple.", 5.10, 5.45),
    ], "purple")),
    ("beat", 10),
    ("gap", 3.42),  # nuke beam + white flash (Xb6j68OUuw8.wav 0.38..3.80)
    ("beat", 11),
    ("vo", "The dorm is gone. Half the street is gone."),
    ("gap", 0.35),  # silence + wind
    ("beat", 12),
    ("gap", 0.65),  # buzz -> lands on his nose
    ("vo", "The mosquito is fine."),
    ("beat", 13),
    ("vo", "But is Gojo still the strongest?"),
    ("gap", 1.15),  # THE END hold
]


def load(p: Path) -> np.ndarray:
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(r.stdout, np.float32).copy()


def trim(a: np.ndarray, thr: float = 0.01) -> np.ndarray:
    idx = np.where(np.abs(a) > thr)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a


def filt(a: np.ndarray, f, kind: str) -> np.ndarray:
    return sosfilt(butter(2, f, kind, fs=SR, output="sos"), a)


def fade(a: np.ndarray, fi: float = 0.015, fo: float = 0.02) -> np.ndarray:
    b = a.copy()
    ki = min(len(b) // 2, int(fi * SR))
    ko = min(len(b) // 2, int(fo * SR))
    if ki > 0:
        b[:ki] *= np.linspace(0.0, 1.0, ki)
    if ko > 0:
        b[-ko:] *= np.linspace(1.0, 0.0, ko)
    return b


def main():
    VO_DIR.mkdir(parents=True, exist_ok=True)
    t = 0.2
    words = []
    parts = []
    beats = {}
    clip_times = {}

    for i, item in enumerate(SEGS):
        kind = item[0]
        if kind == "beat":
            beats[str(item[1])] = round(t, 3)
            continue
        if kind == "gap":
            t += item[1]
            continue
        if kind == "clip":
            fname, c0, c1, cw, tag = item[1]
            a = load(RESEARCH / fname)[int(c0 * SR):int(c1 * SR)]
            a = fade(a / (np.abs(a).max() + 1e-9) * 0.85, 0.02, 0.04)
            for wtok, ws, we in cw:
                words.append({
                    "w": wtok,
                    "s": round(t + ws, 3),
                    "e": round(t + we, 3),
                    "brk": wtok[-1] in ".,!?:;",
                })
            clip_times[tag] = {"file": fname, "in": c0, "out": c1, "at": round(t, 3), "end": round(t + len(a) / SR, 3)}
            parts.append((t, a))
            t += len(a) / SR + 0.12
            continue

        text = item[1]
        mp3 = VO_DIR / f"seg_{i}.mp3"
        if not mp3.exists() or not mp3.with_suffix(".words.json").exists():
            subprocess.run([sys.executable, str(VOICE_PY), VOICE, RATE, "+0Hz", str(mp3), text], check=True)
        a = load(mp3)
        w = json.loads(mp3.with_suffix(".words.json").read_text())
        lead = np.where(np.abs(a) > 0.01)[0][0] / SR
        a = trim(a)
        w = [
            {
                "w": p,
                "s": x["s"] + (x["e"] - x["s"]) * k / len(x["w"].split()),
                "e": x["s"] + (x["e"] - x["s"]) * (k + 1) / len(x["w"].split()),
            }
            for x in w
            for k, p in enumerate(x["w"].split())
        ]
        toks = text.split()
        assert len(toks) == len(w), (toks, [x["w"] for x in w])
        for x, tok in zip(w, toks):
            words.append({
                "w": tok,
                "s": round(t + max(0.0, x["s"] - lead), 3),
                "e": round(t + max(0.0, x["e"] - lead), 3),
                "brk": tok[-1] in ".,!?",
            })
        parts.append((t, fade(a / (np.abs(a).max() + 1e-9) * 0.85, 0.005, 0.01)))
        t += len(a) / SR + 0.18

    dur = round(t, 2)
    N = int(dur * SR)
    vo = np.zeros(N, dtype=np.float32)
    for s, a in parts:
        idx = int(s * SR)
        n = min(len(a), N - idx)
        if n > 0:
            vo[idx:idx + n] += a[:n]

    def at(word: str, n: int = 0) -> float:
        return [x["s"] for x in words if x["w"].strip(".,?!:;").lower() == word][n]

    def end_at(word: str, n: int = 0) -> float:
        return [x["e"] for x in words if x["w"].strip(".,?!:;").lower() == word][n]

    # Key event cues
    flash5 = round(end_at("survives") + 0.14, 3)
    black5 = round(flash5 + 0.25, 3)
    buzz1 = round(end_at("dorm", 0) + 0.08, 3)
    slap_t0 = round(end_at("times") + 0.15, 3)
    slaps = [round(slap_t0 + 0.28 * k, 3) for k in range(3)]
    honored_clip = clip_times["honored"]["at"]
    honored_word = round(at("honored"), 3)
    purple_clip = clip_times["purple"]["at"]
    nuke_at = beats["10"]
    wind_at = beats["11"]
    buzz2 = beats["12"]
    blue_hit = round(clip_times["blue"]["at"] + 1.63, 3)
    red_hit = round(clip_times["red"]["at"] + 1.56, 3)

    # --- Music beds ---
    # 1) "Hollow Purple" OST (zcQvAy3oi0E.wav): drop/hit at 31.90s lands on flash5
    hp_ost = load(RESEARCH / "zcQvAy3oi0E.wav")
    hp_ost /= np.abs(hp_ost).max() + 1e-9
    music = np.zeros(N, dtype=np.float32)

    HP_HIT = 31.90
    hp_src0 = max(0.0, HP_HIT - flash5)
    hp_end = round(flash5 + 0.40, 3)
    i0, i1 = 0, min(N, int(hp_end * SR))
    s0 = int(hp_src0 * SR)
    seg1 = hp_ost[s0:s0 + (i1 - i0)].copy()
    k_in = int(0.15 * SR)
    seg1[:k_in] *= np.linspace(0.0, 1.0, k_in)
    k_out = int(0.18 * SR)
    seg1[-k_out:] *= np.linspace(1.0, 0.0, k_out)
    music[i0:i0 + len(seg1)] += seg1

    # 2) "The Honored One" OST (yox2Yz4Ni2o.wav): drop at 76.56s lands on "honored"
    ho_ost = load(RESEARCH / "yox2Yz4Ni2o.wav")
    ho_ost /= np.abs(ho_ost).max() + 1e-9
    HO_DROP = 76.56
    ho_src0 = HO_DROP - (honored_word - honored_clip)
    ho_start = honored_clip
    ho_end = nuke_at + 0.06  # cuts out right as the nuke flash detonates
    j0, j1 = int(ho_start * SR), min(N, int(ho_end * SR))
    hs0 = int(ho_src0 * SR)
    seg2 = ho_ost[hs0:hs0 + (j1 - j0)].copy()
    k2_in = int(0.50 * SR)
    seg2[:k2_in] *= np.linspace(0.0, 1.0, k2_in)
    k2_out = int(0.08 * SR)
    seg2[-k2_out:] *= np.linspace(1.0, 0.0, k2_out)
    music[j0:j0 + len(seg2)] += seg2

    # --- Ducking: ~8 dB under voice, stays audible on phone ---
    w_ = int(0.25 * SR)
    cs = np.concatenate([[0.0], np.cumsum(np.abs(vo))])
    env = (cs[np.clip(np.arange(N) + w_ // 2, 0, N)] - cs[np.clip(np.arange(N) - w_ // 2, 0, N)]) / w_
    env_norm = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0.0, 1.0)
    # Music base at -8.5 dB, dips another -4.5 dB under active speech -> ~8 dB below speech RMS
    duck = 1.0 - 0.40 * env_norm
    music *= duck * (10.0 ** (-8.5 / 20.0))
    # Let the Honored One drop ring out +1.5 dB from "honored" onward (still ducked under Beat 9 voice)
    drop_idx = int((honored_word - 0.03) * SR)
    music[drop_idx:j1] *= 10.0 ** (1.5 / 20.0)

    # --- SFX (<= 1-2 per beat) ---
    rng = np.random.default_rng(7)
    sfx = np.zeros(N, dtype=np.float32)

    def place(idx_t: float, sound: np.ndarray, gain: float):
        pos = int(idx_t * SR)
        if pos >= N:
            return
        n = min(len(sound), N - pos)
        if n > 0:
            sfx[pos:pos + n] += gain * sound[:n]

    # Beat 3: gravity suction whoosh on Blue ("Ao")
    tb = np.arange(int(0.45 * SR)) / SR
    blue_sfx = filt(rng.standard_normal(len(tb)), [120, 900], "band") * np.sin(np.pi * tb / tb[-1]) ** 1.5
    blue_sfx += 0.5 * np.sin(2 * np.pi * (180 - 110 * tb) * tb) * np.exp(-tb / 0.14)
    blue_sfx /= np.abs(blue_sfx).max() + 1e-9
    place(blue_hit - 0.08, blue_sfx, 0.45)

    # Beat 4: repulsion shockwave on Red ("Aka")
    tr = np.arange(int(0.45 * SR)) / SR
    red_sfx = (np.sin(2 * np.pi * (140 - 120 * tr) * tr) + 0.7 * filt(rng.standard_normal(len(tr)), 1200, "low")) * np.exp(-tr / 0.10)
    red_sfx /= np.abs(red_sfx).max() + 1e-9
    place(red_hit - 0.04, red_sfx, 0.55)

    # Beat 5: deep impact hit on 6-frame purple flash
    tf = np.arange(int(0.40 * SR)) / SR
    hit5 = (np.sin(2 * np.pi * (95 - 70 * tf) * tf) + 0.5 * filt(rng.standard_normal(len(tf)), 700, "low")) * np.exp(-tf / 0.08)
    hit5 /= np.abs(hit5).max() + 1e-9
    place(flash5, hit5, 0.70)

    # Beat 6 & Beat 12: mosquito buzz
    def make_buzz(dur_s: float, freq_base: float = 610.0, pitch_sweep: float = 0.0) -> np.ndarray:
        t_b = np.arange(int(dur_s * SR)) / SR
        f_inst = freq_base + pitch_sweep * (t_b / dur_s) + 22.0 * np.sin(2 * np.pi * 6.5 * t_b)
        ph = 2 * np.pi * np.cumsum(f_inst) / SR
        sig = 0.65 * np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
        am = 0.7 + 0.3 * np.sin(2 * np.pi * 24.0 * t_b)
        env_b = np.sin(np.pi * np.clip(t_b / dur_s, 0, 1)) ** 0.45
        sig = sig * am * env_b
        sig = filt(sig, [350, 3200], "band")
        return (sig / (np.abs(sig).max() + 1e-9)).astype(np.float32)

    place(buzz1, make_buzz(0.60, 620.0, -35.0), 0.38)
    place(buzz2, make_buzz(0.58, 590.0, 75.0), 0.40)

    # Beat 7: 3 quick slaps
    ts = np.arange(int(0.16 * SR)) / SR
    slap = (
        0.85 * filt(rng.standard_normal(len(ts)), [700, 3600], "band") * np.exp(-ts / 0.025)
        + 0.45 * np.sin(2 * np.pi * (190 - 240 * ts) * ts) * np.exp(-ts / 0.03)
    )
    slap /= np.abs(slap).max() + 1e-9
    for st in slaps:
        place(st, slap, 0.75)

    # Beat 10: Real Hollow Purple nuke SFX (Xb6j68OUuw8.wav 0.38..3.80)
    nuke_c0, nuke_c1 = 0.38, 3.80
    nuke_raw = load(RESEARCH / "Xb6j68OUuw8.wav")[int(nuke_c0 * SR):int(nuke_c1 * SR)]
    nuke_sfx = fade(nuke_raw / (np.abs(nuke_raw).max() + 1e-9), 0.015, 0.45)
    place(nuke_at, nuke_sfx, 0.92)
    clip_times["nuke"] = {"file": "Xb6j68OUuw8.wav", "in": nuke_c0, "out": nuke_c1, "at": round(nuke_at, 3), "end": round(nuke_at + len(nuke_sfx) / SR, 3)}

    # Beat 11: quiet desolate wind after nuke
    wind_dur = max(1.0, buzz2 - wind_at)
    tw = np.arange(int(wind_dur * SR)) / SR
    wind = filt(rng.standard_normal(len(tw)), [220, 850], "band")
    wind *= (0.65 + 0.35 * np.sin(2 * np.pi * 0.45 * tw)) * np.sin(np.pi * tw / tw[-1]) ** 0.5
    wind /= np.abs(wind).max() + 1e-9
    place(wind_at, wind, 0.16)

    # Diagnostic check: voice vs music RMS
    speech_mask = env_norm > 0.4
    vo_rms = 20 * np.log10(np.sqrt(np.mean(vo[speech_mask] ** 2)) + 1e-9)
    hp_mask = speech_mask & (np.arange(N) < i1)
    ho_mask = speech_mask & (np.arange(N) >= j0) & (np.arange(N) < j1)
    hp_rms = 20 * np.log10(np.sqrt(np.mean(music[hp_mask] ** 2)) + 1e-9)
    ho_rms = 20 * np.log10(np.sqrt(np.mean(music[ho_mask] ** 2)) + 1e-9)
    print(f"Speech RMS: {vo_rms:.1f} dB | HP OST under speech: {hp_rms:.1f} dB (diff {vo_rms - hp_rms:.1f} dB) | Honored OST under speech: {ho_rms:.1f} dB (diff {vo_rms - ho_rms:.1f} dB)")

    mix = vo * 0.9 + music + sfx
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    raw = A / "mix_raw.f32"
    raw.write_bytes(mix.astype(np.float32).tobytes())
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(raw),
            "-af", "loudnorm=I=-14:TP=-1.5", "-ar", str(SR), "-ac", "2", str(A / "mix.wav"),
        ],
        check=True,
    )
    raw.unlink()

    cues = {
        "duration": dur,
        "beats": beats,
        "words": words,
        "clips": clip_times,
        "music": {
            "hollow_purple": {"file": "zcQvAy3oi0E.wav", "in": round(hp_src0, 3), "out": round(hp_src0 + hp_end, 3), "at": 0.0, "end": hp_end, "hit_at": flash5},
            "honored_one": {"file": "yox2Yz4Ni2o.wav", "in": round(ho_src0, 3), "out": round(ho_src0 + (ho_end - ho_start), 3), "at": ho_start, "end": round(ho_end, 3), "drop_at": honored_word},
        },
        "blue_hit": blue_hit,
        "red_hit": red_hit,
        "flash5": flash5,
        "black5": black5,
        "buzz1": buzz1,
        "slaps": slaps,
        "honored_clip": honored_clip,
        "honored_drop": honored_word,
        "purple_clip": purple_clip,
        "nuke": nuke_at,
        "wind": wind_at,
        "buzz2": buzz2,
    }
    (HERE / "cues.json").write_text(json.dumps(cues, indent=1))
    print(f"duration: {dur}s")
    print("beats:", json.dumps(beats))
    print("clips:", json.dumps(clip_times, indent=2))
    print("music:", json.dumps(cues["music"], indent=2))
    print("words:", " ".join(f'{x["w"]}@{x["s"]}' for x in words))


if __name__ == "__main__":
    main()
