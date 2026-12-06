# Failure log: stickman-in-3D engine, first agy build (2026-12-06/07)

Run folder: `runs/stickman-demo/` (LOG.md has every number). Engine: `D:\Projects\AGY\stickman-engine`.

| # | What failed | Why | Fix that worked | Rule for next time |
|---|---|---|---|---|
| 1 | Probe could not read the library | cwd = engine folder; library outside agy's workspace | `--add-dir D:\Projects\AGY\Inbounds` on every call | Always add the library dir; no permission edits needed |
| 2 | Test films broke after the sets job | J3 "replaced the placeholder" and dropped it from the registry | Fix job re-registered it | Say "keep X registered" when replacing anything other tests use |
| 3 | Characters buried, top hat hid the face, heads glowed | Test film put actors at y 0 on a set whose deck is y 1.12; hat had no size rule; bloom threshold 0.85 caught unlit white heads | Placeholder set for character tests; hat sized as fractions of head; toneMapped false + bloom threshold 0.97 | Give size rules as fractions of the head; character tests on a flat set |
| 4 | Office insert blown out, bubbles like balls, too blue | No numeric targets for luma, particle size, palette share | Targets: luma 90-140, bubble <= 12 px, orange >= 20 %, blue <= 55 % | Every look requirement needs a number the orchestrator can measure |
| 5 | Final film: cameras pointed at walls, subject off screen | agy cannot render, so it aimed cameras blind | Prompt demanded a per-shot table: subject anchor, head y, distance, predicted px, line-of-sight and clearance check | Make framing computed, not guessed; always require the table |
| 6 | Font 404 / missing words.json killed capture | capture treated any console error as fatal | Integration job let 404s through | Optional files must not be fatal |
| 7 | Too many sound effects (16 per 10 s) | Shot list sound column + auto whooshes stacked | Not fixed | Cap sfx per 10 s in the audio spec |

Still short of the reference: environment density and texture detail (see side-by-side `out/plimsoll-demo/sbs_ref21.jpg`).
