"""Run several agy prompts as turns of ONE agy process, so the ~22k fixed context is paid once.

Measured 2026-12-07: turn 1 counted 22,312 tokens, turn 2 counted 2,135 (20,261 read from cache).

usage: python -I agy_chain.py --id ID --model low [--effort low] [--gate "cmd"] [--retries 2] prompt1.md [prompt2.md ...]
Each prompt file holds its prompt between the first and last ``` line (same as launch.sh).
--gate: a shell command run after every turn. Exit 0 = pass. On failure its output (last 40 lines)
is sent back as the next turn, at most --retries times, before moving to the next prompt.
Writes replies/<ID>.ndjson (all events) and prints one line per turn with its counted tokens.
"""
import argparse, json, os, subprocess, sys

ENGINE = r"D:\Projects\AGY\stickman-engine"
REPLIES = r"D:\Projects\AGY\Inbounds\runs\emu-war\replies"
AGY = os.path.join(os.environ["LOCALAPPDATA"], "agy", "bin", "agy.exe")


def body(path):
    lines = open(path, encoding="utf-8").read().splitlines()
    fences = [i for i, l in enumerate(lines) if l == "```"]
    if len(fences) < 2:
        raise SystemExit(f"{path}: no ``` block")
    return "\n".join(lines[fences[0] + 1:fences[-1]])


def turn(text):
    return json.dumps({"event": "user", "message": {"role": "user", "content": [{"type": "text", "text": text}]}}) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--id", required=True)
    ap.add_argument("--model", default="low")
    ap.add_argument("--effort")
    ap.add_argument("--gate")
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--timeout", default="1500s")
    ap.add_argument("prompts", nargs="+")
    a = ap.parse_args()
    cmd = [AGY, "--input-format", "stream-json", "--output-format", "stream-json", "--disable-slash-commands",
           "--add-dir", r"D:\Projects\AGY\Inbounds", "--model", f"gemini-4-hydrogen-{a.model}",
           "--mode", "accept-edits", "--print-timeout", a.timeout]
    if a.effort:
        cmd += ["--effort", a.effort]
    cmd.append("-p=")
    log = open(os.path.join(REPLIES, a.id + ".ndjson"), "w", encoding="utf-8")
    p = subprocess.Popen(cmd, cwd=ENGINE, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=open(os.path.join(REPLIES, a.id + ".err"), "w"), text=True, encoding="utf-8")
    prev_total, failed = 0, False

    def send_and_wait(text, label):
        nonlocal prev_total
        p.stdin.write(turn(text)); p.stdin.flush()
        for line in p.stdout:  # read events until this turn's result
            log.write(line); log.flush()
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            if ev.get("event") == "result":
                r = ev["result"]
                total = r["usage"]["total_tokens"]
                print(f"{label}: {r['status']} counted {total - prev_total} (cumulative {total})", flush=True)
                prev_total = total
                return r
        raise SystemExit("agy exited before the turn finished")

    for path in a.prompts:
        r = send_and_wait(body(path), os.path.basename(path))
        if r["status"] != "SUCCESS":
            failed = True; break
        for attempt in range(a.retries + 1):
            if not a.gate:
                break
            g = subprocess.run(a.gate, shell=True, cwd=ENGINE, capture_output=True, text=True)
            if g.returncode == 0:
                print(f"  gate: pass", flush=True); break
            out = "\n".join((g.stdout + g.stderr).splitlines()[-40:])
            print(f"  gate: FAIL (attempt {attempt + 1})", flush=True)
            if attempt == a.retries:
                failed = True; break
            r = send_and_wait("The gate failed. Fix only this, smallest change, do not run any command:\n" + out,
                              f"  fix {attempt + 1}")
        if failed:
            break
    p.stdin.close(); p.wait()
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
