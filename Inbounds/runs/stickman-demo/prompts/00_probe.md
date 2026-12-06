# JOB P0: capability probe

Model: `gemini-4-hydrogen-low`. Mode: `accept-edits`. Folder: `D:\Projects\AGY\stickman-engine`. Expected time: under 2 minutes.

Purpose: find out, with one cheap call, what a headless worker can actually do here, before any real job depends on it.

---

```
<role>
You are testing your own tools and reporting exactly what worked.
</role>

<read_first>
1. D:\Projects\AGY\Inbounds\3D-Styles-Pack\stickman-3d-style\refs\11_v2_cell_godrays.jpg : an image. Look at it.
2. D:\Projects\AGY\Inbounds\runs\stickman-demo\CONTRACT.md : read section 1 only.
</read_first>

<task>
Do these five things in order. If one fails, record the exact error text and continue with the next.

1. IMAGE: Open the image in read_first. Report: the colour of the character's outfit, the single word of white caption text on it, and what object is in the character's hand. If you cannot open images, say "cannot read images".
2. READ: From CONTRACT.md section 1, report the frame size and the frame rate.
3. WRITE: Create the file D:\Projects\AGY\stickman-engine\test\p0\probe.txt containing exactly two lines: the word "written" and today's date as you understand it.
4. EDIT: Change the first line of that file to "edited". Report whether the edit tool worked.
5. LIST: Without running any shell command, say whether you have a tool that lists a folder's contents. If you do, list D:\Projects\AGY\stickman-engine\test\p0. If you only have shell commands for that, do not run them; say so.

Do not run any shell command in this job.
</task>

<output_contract>
Reply with exactly this and nothing else:
IMAGE: <outfit colour> | <caption word> | <object>   (or the error)
READ: <frame size> | <frame rate>
WRITE: ok | <error text>
EDIT: ok | <error text>
LIST: <tool name and result> | no listing tool without shell
TOOLS: <comma-separated names of every tool you have available>
</output_contract>
```

---

## Gate (orchestrator)

| Check | Pass |
|---|---|
| IMAGE | "orange" and "prison" and "shovel". Proves workers can see references |
| WRITE / EDIT | `test/p0/probe.txt` exists on disk with first line `edited` |
| JSON | No `denied_actions` in agy's output |

If WRITE is denied: stop. The fix is a permission rule the user adds (`write_file(D:\Projects\AGY\stickman-engine)`), not a flag.
If IMAGE fails: every job gets measured numbers from `REF_INDEX.md` only, and visual gates rest entirely on the orchestrator's eyes.
