"""Launch finish_phonk.sh as a detached background process on Windows, truncating finish_phonk.log."""
import os
import shutil
import subprocess
import sys


def main() -> int:
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    script_path = os.path.join(repo_root, "films", "aw-purple-b", "finish_phonk.sh")
    log_path = os.path.join(repo_root, "out", "aw-purple-b", "finish_phonk.log")

    # Normalize LF line endings so Git Bash with `set -euo pipefail` never trips on CRLF.
    with open(script_path, "rb") as f:
        raw = f.read()
    if b"\r\n" in raw:
        with open(script_path, "wb") as f:
            f.write(raw.replace(b"\r\n", b"\n"))

    bash_exe = shutil.which("bash")
    if not bash_exe:
        print("ERROR: bash not found in PATH", file=sys.stderr)
        return 1

    os.makedirs(os.path.dirname(log_path), exist_ok=True)
    log_file = open(log_path, "wb", buffering=0)

    flags = (
        getattr(subprocess, "DETACHED_PROCESS", 0)
        | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    )
    proc = subprocess.Popen(
        [bash_exe, "films/aw-purple-b/finish_phonk.sh"],
        cwd=repo_root,
        stdin=subprocess.DEVNULL,
        stdout=log_file,
        stderr=subprocess.STDOUT,
        close_fds=True,
        creationflags=flags,
    )
    log_file.close()
    print(f"DETACHED_PID={proc.pid}")
    print(f"SCRIPT={script_path}")
    print(f"LOG={log_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
