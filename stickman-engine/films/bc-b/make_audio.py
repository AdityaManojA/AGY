"""Build Phase 1 audio and cues for films/bc-b ("Toilet Break" in Style B anime cel).

Reads read-only source assets from films/bc-toilet/:
  - audio/vo.wav + words.json -> cuts Yami's two TTS gaps, retimes Asta's lines with ~0.35-0.40s breaths,
    writes films/bc-b/audio/vo.wav and films/bc-b/words.json.
  - audio/black_catcher.mp3 (from 26.0s) -> detects the beat ~0.4s after the last narration word to set manga0,
    ducks ~8 dB under voice with smooth voice-envelope ducking, fades out over the last 0.3s before manga0.
  - audio/sfx.wav -> keeps 0..22s SFX and retimes Shot 11/12/14/16 SFX (omitting the RPG levelUp card SFX).
  - audio/yami_phonk.wav -> starts at manga0 with its drop (song 17.486s) ON manga0, loud through 22 beats
    plus the 1.3s end card, fading out at the end.
  - Mixes and applies loudnorm I=-14 -> films/bc-b/audio/mix.wav and writes films/bc-b/cues.json.

Usage: python films/bc-b/make_audio.py
"""
import json
import subprocess
import wave
from pathlib import Path

import librosa
import numpy as np

HERE = Path(__file__).resolve().parent
SRC_DIR = HERE.parent / "bc-toilet"
SRC_AUDIO = SRC_DIR / "audio"
OUT_AUDIO = HERE / "audio"

SR = 48000
FPS = 30
BC_OFFSET = 26.0
PHONK_BEAT = 0.5341
PHONK_DROP = 17.486
MANGA_BEATS = 22
END_CARD_LEN = 1.30

# Breaths replacing Yami's two cut segments:
#   y1 ("Dark Magic. Dimension Slash.") between s2 ("newspaper.") and s3 ("The boss...")
#   y2 ("Surpass your limits, Asta. Right here. Right now.") between s3 ("me.") and s4 ("I'm still scrubbing.")
BREATH_Y1 = 0.38
BREATH_Y2 = 0.40


def load_pcm_f32(path: Path, channels: int = 1, ss: float | None = None, dur: float | None = None) -> np.ndarray:
    """Decode any audio file via ffmpeg into float32 numpy array shaped (N,) or (N, channels)."""
    cmd = ["ffmpeg", "-v", "error"]
    if ss is not None:
        cmd += ["-ss", f"{ss:.6f}"]
    if dur is not None:
        cmd += ["-t", f"{dur:.6f}"]
    cmd += ["-i", str(path), "-f", "f32le", "-ac", str(channels), "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.float32).copy()
    return arr.reshape(-1, channels) if channels > 1 else arr


def save_wav_i16(path: Path, data: np.ndarray, channels: int = 1) -> None:
    """Write float32 audio in [-1, 1] to 16-bit PCM WAV."""
    clipped = np.clip(data, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def fade_edges(sig: np.ndarray, ms: float = 10.0) -> np.ndarray:
    """Apply short linear fade-in/out to avoid cut clicks."""
    out = sig.copy()
    n = min(int(SR * ms / 1000.0), len(out) // 4)
    if n > 0:
        ramp = np.linspace(0.0, 1.0, n, dtype=np.float32)
        if out.ndim == 2:
            ramp = ramp[:, None]
        out[:n] *= ramp
        out[-n:] *= ramp[::-1]
    return out


def rms_db(sig: np.ndarray) -> float:
    """Compute RMS level in dBFS."""
    return float(20.0 * np.log10(np.sqrt(np.mean(sig.astype(np.float64) ** 2)) + 1e-12))


def find_manga0_beat(last_word_end: float) -> tuple[float, float]:
    """Find a Black Catcher beat ~0.4s after last_word_end and snap to the 30fps frame grid."""
    target = last_word_end + 0.40
    y, sr = librosa.load(str(SRC_AUDIO / "black_catcher.mp3"), sr=22050, offset=BC_OFFSET, duration=40.0)
    _, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
    beat_times = np.asarray(beats, dtype=np.float64)
    candidates = beat_times[(beat_times >= last_word_end + 0.30) & (beat_times <= last_word_end + 0.70)]
    raw_beat = float(candidates[np.argmin(np.abs(candidates - target))]) if len(candidates) else target
    snapped = round(round(raw_beat * FPS) / FPS, 3)
    return snapped, round(raw_beat, 3)


def build_vo_and_words() -> tuple[np.ndarray, list[dict], float, float]:
    """Cut Yami gaps from bc-toilet vo.wav, retime Asta words, and return (vo_mono, words, shift3, shift4)."""
    src_vo = load_pcm_f32(SRC_AUDIO / "vo.wav", channels=1)
    src_words = json.loads((SRC_DIR / "words.json").read_text(encoding="utf-8"))["words"]

    # Chunk 1: s1 + door-punch stillness + s2 ("In this world..." through "Still holding his newspaper.")
    # Words 0..70 (last word "newspaper." ends at 23.244, tail settles by 23.360)
    w_s12 = [dict(w) for w in src_words[:71]]
    assert w_s12[-1]["w"] == "newspaper." and w_s12[-1]["who"] == "asta"
    c1_end_t = 23.360
    seg1 = fade_edges(src_vo[:int(c1_end_t * SR)], ms=8.0)

    # Chunk 2: s3 ("The boss split in half... Then he looked at me.")
    # Words 75..102 ("The" starts at 27.590, "me." ends at 33.382)
    w_s3_src = src_words[75:103]
    assert w_s3_src[0]["w"] == "The" and w_s3_src[-1]["w"] == "me."
    s3_new_t0 = w_s12[-1]["t1"] + BREATH_Y1
    shift3 = w_s3_src[0]["t0"] - s3_new_t0
    s3_slice_a = w_s3_src[0]["t0"] - 0.050
    s3_slice_b = w_s3_src[-1]["t1"] + 0.110
    seg2 = fade_edges(src_vo[int(s3_slice_a * SR):int(s3_slice_b * SR)], ms=8.0)
    seg2_start_t = s3_slice_a - shift3
    w_s3 = [
        {"w": w["w"], "t0": round(w["t0"] - shift3, 3), "t1": round(w["t1"] - shift3, 3), "who": "asta"}
        for w in w_s3_src
    ]

    # Chunk 3: s4 ("I'm still scrubbing.")
    # Words 111..113 ("I'm" starts at 40.046, "scrubbing." ends at 40.883)
    w_s4_src = src_words[111:114]
    assert w_s4_src[0]["w"] == "I'm" and w_s4_src[-1]["w"] == "scrubbing."
    s4_new_t0 = w_s3[-1]["t1"] + BREATH_Y2
    shift4 = w_s4_src[0]["t0"] - s4_new_t0
    s4_slice_a = w_s4_src[0]["t0"] - 0.050
    s4_slice_b = w_s4_src[-1]["t1"] + 0.120
    seg3 = fade_edges(src_vo[int(s4_slice_a * SR):int(s4_slice_b * SR)], ms=8.0)
    seg3_start_t = s4_slice_a - shift4
    w_s4 = [
        {"w": w["w"], "t0": round(w["t0"] - shift4, 3), "t1": round(w["t1"] - shift4, 3), "who": "asta"}
        for w in w_s4_src
    ]

    words = w_s12 + w_s3 + w_s4
    last_end = words[-1]["t1"]
    manga0, raw_beat = find_manga0_beat(last_end)

    vo_samples = int(round((manga0 + 0.05) * SR))
    vo = np.zeros(vo_samples, dtype=np.float32)
    vo[:len(seg1)] += seg1
    i2 = int(round(seg2_start_t * SR))
    vo[i2:i2 + len(seg2)] += seg2
    i3 = int(round(seg3_start_t * SR))
    vo[i3:i3 + len(seg3)] += seg3

    print(
        f"VO retimed: {len(words)} words, last word ends {last_end:.3f}s, "
        f"BC beat={raw_beat:.3f}s -> manga0={manga0:.3f}s (shift3=-{shift3:.3f}s, shift4=-{shift4:.3f}s)"
    )
    return vo, words, shift3, shift4, manga0


def build_sfx(total_samples: int, shift3: float, shift4: float, shots: list[dict]) -> np.ndarray:
    """Build retimed stereo SFX track from films/bc-toilet/audio/sfx.wav."""
    src_sfx = load_pcm_f32(SRC_AUDIO / "sfx.wav", channels=2)
    out = np.zeros((total_samples, 2), dtype=np.float32)

    # Keep 0..22.00s unchanged (all shots 1..10 SFX occur before 21.8s)
    keep_n = min(int(22.0 * SR), len(src_sfx), total_samples)
    out[:keep_n] += src_sfx[:keep_n]

    def place_slice(src_a: float, src_b: float, dst_t: float) -> None:
        clip = fade_edges(src_sfx[int(src_a * SR):int(src_b * SR)], ms=6.0)
        i0 = int(round(dst_t * SR))
        n = min(len(clip), total_samples - i0)
        if i0 >= 0 and n > 0:
            out[i0:i0 + n] += clip[:n]

    s11_t0, s12_t0 = shots[10]["t0"], shots[11]["t0"]
    # Shot 11 Dimension Slash rift whoosh (originally 25.60 in s11) -> 0.30s before s12 cut
    place_slice(25.55, 25.95, s12_t0 - 0.32)
    # Shot 11 -> Shot 12 cut transition whoosh (originally 26.80..27.15 at cut 26.90)
    place_slice(26.78, 27.15, s12_t0 - 0.12)
    # Shot 14 Yami glare sting (originally 32.90, during s3)
    place_slice(32.85, 33.60, 32.85 - shift3)
    # Note: Shot 15 RPG levelUp SFX (36.60..37.50) intentionally omitted (no game UI)
    # Shot 16 toilet brush scrub (originally 40.40, during s4)
    place_slice(40.35, 40.85, 40.35 - shift4)

    return out * 10.0 ** (-6.0 / 20.0)


def build_shots(words: list[dict], shift3: float, shift4: float, manga0: float) -> list[dict]:
    """Compute per-shot [t0, t1] boundaries aligned 2-4 frames before narration triggers."""
    norm = [w["w"].strip(".,?!'\"").lower() for w in words]

    def phrase_start(phrase: str) -> float:
        parts = phrase.lower().split()
        for i in range(len(norm) - len(parts) + 1):
            if norm[i:i + len(parts)] == parts:
                return words[i]["t0"]
        raise ValueError(f"Phrase not found: {phrase!r}")

    t_news = phrase_start("newspaper")
    t_the = phrase_start("the boss split")
    t_hole = phrase_start("then he looked at the")
    t_me = phrase_start("then he looked at me")
    t_scrub = phrase_start("scrubbing")
    me_end = next(w["t1"] for w in words if w["w"] == "me.")

    # Cuts sit ~2-4 frames (0.07-0.12s) before the trigger word
    c11 = round(t_news - 0.10, 3)
    c12 = round(t_the - 0.08, 3)
    c13 = round(t_hole - 0.09, 3)
    c14 = round(t_me - 0.10, 3)
    c15 = round(me_end + 0.17, 3)
    c16 = round(t_scrub - 0.09, 3)

    return [
        {"id": "s01", "t0": 0.00,  "t1": 3.05,  "on": "In (this world)", "set": "yard"},
        {"id": "s02", "t0": 3.05,  "t1": 4.99,  "on": "I'm (Asta)", "set": "corridor"},
        {"id": "s03", "t0": 4.99,  "t1": 7.75,  "on": "And (he mostly)", "set": "corridor"},
        {"id": "s04", "t0": 7.75,  "t1": 11.05, "on": "Captain (Yami has)", "set": "corridor"},
        {"id": "s05", "t0": 11.05, "t1": 13.25, "on": "Yesterday", "set": "yard"},
        {"id": "s06", "t0": 13.25, "t1": 14.80, "on": "Noelle's", "set": "yard"},
        {"id": "s07", "t0": 14.80, "t1": 16.32, "on": "Magna's", "set": "yard"},
        {"id": "s08", "t0": 16.32, "t1": 17.78, "on": "I (went through)", "set": "hideout"},
        {"id": "s09", "t0": 17.78, "t1": 19.90, "on": "Then (it punched)", "set": "corridor"},
        {"id": "s10", "t0": 19.90, "t1": c11,   "on": "Captain (Yami walked out)", "set": "corridor"},
        {"id": "s11", "t0": c11,   "t1": c12,   "on": "newspaper (Dimension Slash)", "set": "yard"},
        {"id": "s12", "t0": c12,   "t1": c13,   "on": "The (boss split)", "set": "yard"},
        {"id": "s13", "t0": c13,   "t1": c14,   "on": "Then (he looked at the hole)", "set": "corridor"},
        {"id": "s14", "t0": c14,   "t1": c15,   "on": "Then (he looked at me)", "set": "corridor"},
        {"id": "s15", "t0": c15,   "t1": c16,   "on": "40 toilets reveal", "set": "toilet"},
        {"id": "s16", "t0": c16,   "t1": manga0, "on": "scrubbing", "set": "toilet"},
    ]


def main() -> None:
    OUT_AUDIO.mkdir(parents=True, exist_ok=True)
    vo_mono, words, shift3, shift4, manga0 = build_vo_and_words()

    save_wav_i16(OUT_AUDIO / "vo.wav", vo_mono, channels=1)
    (HERE / "words.json").write_text(json.dumps({"words": words}, indent=2) + "\n", encoding="utf-8")

    shots = build_shots(words, shift3, shift4, manga0)
    assert all(s["t0"] < s["t1"] for s in shots), shots
    assert all(shots[i]["t1"] == shots[i + 1]["t0"] for i in range(len(shots) - 1)), shots
    manga_len = round(MANGA_BEATS * PHONK_BEAT, 4)
    total = round(manga0 + manga_len + END_CARD_LEN, 3)
    total_samples = int(round(total * SR))

    # --- Black Catcher: 0 to manga0 under the voice, ducked ~8 dB, fading over last 0.3s ---
    n_story = int(round(manga0 * SR))
    bc = load_pcm_f32(SRC_AUDIO / "black_catcher.mp3", channels=2, ss=BC_OFFSET, dur=manga0)[:n_story]
    fade_in_n = int(0.25 * SR)
    fade_out_n = int(0.30 * SR)
    bc[:fade_in_n] *= np.linspace(0.0, 1.0, fade_in_n, dtype=np.float32)[:, None]
    bc[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n, dtype=np.float32)[:, None]

    vo_active = vo_mono[np.abs(vo_mono) > 0.01]
    vo_rms = rms_db(vo_active)
    bc_rms = rms_db(bc)
    bc_gain_db = (vo_rms - 8.0) - bc_rms
    bc *= 10.0 ** (bc_gain_db / 20.0)

    # Smooth voice-envelope ducking (~3.5 dB extra when Asta is actively speaking)
    w_len = int(0.25 * SR)
    vo_pad = np.zeros(n_story, dtype=np.float32)
    n_cp = min(n_story, len(vo_mono))
    vo_pad[:n_cp] = vo_mono[:n_cp]
    cs = np.concatenate([[0.0], np.cumsum(np.abs(vo_pad), dtype=np.float64)])
    idx = np.arange(n_story)
    env = (cs[np.clip(idx + w_len // 2, 0, n_story)] - cs[np.clip(idx - w_len // 2, 0, n_story)]) / w_len
    ref = np.percentile(env[env > 1e-4], 60) + 1e-9
    duck = (1.0 - 0.33 * np.clip(env / ref, 0.0, 1.0)).astype(np.float32)
    bc *= duck[:, None]

    # --- Phonk: starts exactly at manga0 with drop (17.486s) ON manga0, loud through 22 beats + 1.3s end card ---
    phonk_dur = total - manga0
    phonk = load_pcm_f32(SRC_AUDIO / "yami_phonk.wav", channels=2, ss=PHONK_DROP, dur=phonk_dur)
    # 5ms anti-click ramp right at the drop boundary + 1.2s fade out across the end card
    ph_in = int(0.005 * SR)
    ph_out = int(1.20 * SR)
    phonk[:ph_in] *= np.linspace(0.0, 1.0, ph_in, dtype=np.float32)[:, None]
    phonk[-ph_out:] *= np.linspace(1.0, 0.0, ph_out, dtype=np.float32)[:, None]
    # yami_phonk.wav is mastered near -1.3 dBFS RMS; -11 dB puts the drop ~+4 dB above VO and ~+12 dB above BC
    phonk *= 10.0 ** (-11.0 / 20.0)

    # --- Combine VO + Music + SFX ---
    music = np.zeros((total_samples, 2), dtype=np.float32)
    music[:n_story] += bc
    ph_n = min(len(phonk), total_samples - n_story)
    music[n_story:n_story + ph_n] += phonk[:ph_n]

    vo_st = np.zeros((total_samples, 2), dtype=np.float32)
    vo_n = min(len(vo_mono), total_samples)
    vo_st[:vo_n, 0] = vo_mono[:vo_n]
    vo_st[:vo_n, 1] = vo_mono[:vo_n]

    sfx = build_sfx(total_samples, shift3, shift4, shots)
    raw_mix = vo_st * 0.95 + music + sfx
    peak = float(np.abs(raw_mix).max())
    if peak > 0.95:
        raw_mix *= 0.95 / peak

    raw_f32 = OUT_AUDIO / "mix_raw.f32"
    raw_f32.write_bytes(raw_mix.astype(np.float32).tobytes())
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", str(raw_f32),
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=9",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
            str(OUT_AUDIO / "mix.wav"),
        ],
        check=True,
    )
    raw_f32.unlink()

    cues = {
        "story_duration": manga0,
        "manga0": manga0,
        "beat": PHONK_BEAT,
        "manga_beats": MANGA_BEATS,
        "manga_len": round(manga_len, 3),
        "end_card": END_CARD_LEN,
        "total": total,
        "duration": total,
        "shifts": {"s3": round(shift3, 3), "s4": round(shift4, 3)},
        "shots": shots,
        "events": {
            "slash1": 0.20,
            "rift1": 0.35,
            "yami_walk_bg": 3.05,
            "rift2": 5.80,
            "yami_enter": 6.40,
            "queue_jawdrop": 7.00,
            "noelle_cast": 13.50,
            "noelle_splash": 14.20,
            "magna_cast": 15.00,
            "magna_fizzle": 15.60,
            "walls": [16.60, 16.90, 17.20],
            "fist": 18.30,
            "door_blast": 18.40,
            "yami_walk_out": 20.50,
            "yami_read": 21.40,
            "slash2": round(shots[10]["t0"] + 0.42, 3),
            "rift3": round(shots[11]["t0"] - 0.32, 3),
            "flash2": round(shots[11]["t0"] - 0.22, 3),
            "golem_split": round(27.90 - shift3, 3),
            "hill_split": round(29.30 - shift3, 3),
            "trio_jawdrop": round(29.40 - shift3, 3),
            "door_wreck": round(30.05 - shift3, 3),
            "yami_look_hole": round(30.80 - shift3, 3),
            "glare": round(32.90 - shift3, 3),
            "scrub_sfx": round(40.40 - shift4, 3),
        },
    }
    (HERE / "cues.json").write_text(json.dumps(cues, indent=2) + "\n", encoding="utf-8")
    print(
        f"Story length (manga0): {manga0:.3f}s | Manga: {manga_len:.3f}s | "
        f"End card: {END_CARD_LEN:.2f}s | Total: {total:.3f}s | BC gain: {bc_gain_db:+.2f} dB"
    )


if __name__ == "__main__":
    main()
