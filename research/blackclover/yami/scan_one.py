import sys
from pathlib import Path
from faster_whisper import WhisperModel
from fetch_and_scan import scan_file

def main():
    model = WhisperModel("base", device="cpu", compute_type="int8")
    p = Path(sys.argv[1])
    scan_file(model, p, ["surpass", "limit", "right", "here", "now", "asta", "dimension", "slash"])

if __name__ == "__main__":
    main()
