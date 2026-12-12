"""Measure RMS and LUFS levels of existing bc-b and aw-wheel stems/mixes."""
import subprocess
from pathlib import Path
import numpy as np

SR = 48000


def load_pcm(path: Path, channels: int = 1, ss: float | None = None, dur: float | None = None) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error"]
    if ss is not None:
        cmd += ["-ss", f"{ss:.6f}"]
    if dur is not None:
        cmd += ["-t", f"{dur:.6f}"]
    cmd += ["-i", str(path), "-f", "f32le", "-ac", str(channels), "-ar", str(SR), "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.float32).copy()
    return arr.reshape(-1, channels) if channels > 1 else arr


def rms_db(x: np.ndarray) -> float:
    return float(20.0 * np.log10(np.sqrt(np.mean(x.astype(np.float64) ** 2)) + 1e-12))


vo = load_pcm(Path(r"D:\Projects\AGY\stickman-engine\films\bc-b\audio\vo.wav"), 1)
vo_act = vo[np.abs(vo) > 0.01]
print(f"bc-b vo.wav: len={len(vo)/SR:.3f}s, full_rms={rms_db(vo):.2f} dBFS, active_rms={rms_db(vo_act):.2f} dBFS")

mix1 = load_pcm(Path(r"D:\Projects\AGY\stickman-engine\films\bc-b\audio\mix.wav"), 2)
print(f"bc-b mix.wav: story(0-31.1)={rms_db(mix1[:int(31.1*SR)]):.2f} dBFS, manga(31.1-42.85)={rms_db(mix1[int(31.1*SR):int(42.85*SR)]):.2f} dBFS")

aw_mix = load_pcm(Path(r"D:\Projects\AGY\stickman-engine\films\aw-wheel\audio\mix.wav"), 2)
print(f"aw-wheel mix.wav: story(0-39.6)={rms_db(aw_mix[:int(39.6*SR)]):.2f} dBFS, manga(41.8-53.9)={rms_db(aw_mix[int(41.8*SR):int(53.9*SR)]):.2f} dBFS")

bc = load_pcm(Path(r"D:\Projects\AGY\stickman-engine\films\bc-toilet\audio\black_catcher.mp3"), 2, ss=26.0, dur=31.1)
print(f"black_catcher.mp3 (26..57.1): rms={rms_db(bc):.2f} dBFS")

sf_build = load_pcm(Path(r"D:\Projects\AGY\research\blackclover\phonk2\slava_funk_bc_mD0Wp1XH6Xk.wav"), 2, ss=13.2309, dur=8.0)
sf_drop = load_pcm(Path(r"D:\Projects\AGY\research\blackclover\phonk2\slava_funk_bc_mD0Wp1XH6Xk.wav"), 2, ss=21.2309, dur=11.75)
print(f"slava_funk build(13.23..21.23): rms={rms_db(sf_build):.2f} dBFS | drop(21.23..32.98): rms={rms_db(sf_drop):.2f} dBFS")
