"""Cut named sections out of markdown docs into one brief file for an agy job.

agy reads whole files even when a prompt names a section, so a job that needs
section 2.5 of STYLE_SPEC still pays for all of it. Point the job at the brief.

Usage:
  python -I make_brief.py OUT.md "path/to/DOC.md#2.5" "path/to/OTHER.md#1.1" ...
A selector matches the first heading whose text starts with it (after the #s),
and takes that heading down to the next heading of the same or higher level.
"""
import re
import sys

HEAD = re.compile(r"^(#{1,6})\s+(.*)$")


def cut(text, start):
    lines, out, level = text.splitlines(), None, None
    for line in lines:
        m = HEAD.match(line)
        if out is None:
            if m and m.group(2).startswith(start):
                out, level = [line], len(m.group(1))
        elif m and len(m.group(1)) <= level:
            break
        else:
            out.append(line)
    if out is None:
        raise SystemExit(f"no heading starting with {start!r}")
    return "\n".join(out).rstrip() + "\n"


def main(argv):
    if len(argv) < 3:
        raise SystemExit(__doc__)
    parts = []
    for sel in argv[2:]:
        path, _, start = sel.rpartition("#")
        with open(path, encoding="utf-8") as f:
            parts.append(f"<!-- from {path} -->\n" + cut(f.read(), start))
    with open(argv[1], "w", encoding="utf-8") as f:
        f.write("\n".join(parts))
    print(f"{argv[1]}: {len(parts)} sections, {sum(map(len, parts))} chars")


_doc = "# T\n## 1. A\na\n### 1.1 B\nb\n## 2. C\nc\n"
assert cut(_doc, "1.1") == "### 1.1 B\nb\n"
assert cut(_doc, "1. A") == "## 1. A\na\n### 1.1 B\nb\n"

if __name__ == "__main__":
    main(sys.argv)
