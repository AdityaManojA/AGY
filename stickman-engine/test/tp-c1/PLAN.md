# tp-c1 Plan

## Files to write
- `src/characters/hairHatsProps.js` (`headscarf`, `cardigan`, `bathrobe`, `roll`, `armful`, `newspaper`, `pricegun`)
- `src/characters/poses.js` (`grab`, `pushcart`, `hug`, `apologize`, `laugh`, `sofa`, `tagprice`; reuse `shrug`, `readpaper`, `run`)
- `films/tp-c1/film.json` (6 s, 2-shot MS test film, 1080x1920, 30 fps)

## Hardest two problems
1. Keeping `headscarf`, `armful` (8 stacked rolls), and `newspaper` (`SHORTAGE!`) readable fractions of `H` without occluding the face or clipping at 1080x1920.
2. Designing pure closed-form cycles (`pushcart`, `hug`, `laugh`, `tagprice`) and `grab` one-shot with zero frame-to-frame state.

## Requirement coverage
- `s01` (0-3 s): MS 4-char line-up: `shopper1` (`headscarf`+`coat`+`pushcart`), `shopper2` (`cardigan`+`armful`+`hug`), `grocer` (`apron`+`pricegun`+`tagprice`), `viewer` (`bathrobe`+`sofa`).
- `s02` (3-6 s): MS 3-char line-up: `host` (`suit`+`tie`+`newspaper`, `readpaper`->`laugh` at 4.5s), `congressman` (`roundglasses`, `shrug`->`apologize` at 4.5s), `grabber` (`roll`+`grab` at 3.5s).

## Framing table (_COMMON 7.2)
| Shot | Subject & Anchor | World Pos | Head Y (m) | Cam Pos -> Target | d (m) | mm | Head px | Line of Sight |
|---|---|---|---|---|---|---|---|---|
| s01 MS | 4-char line-up (`center`) | x=-0.78..0.78, z=1.40..1.65 | 1.01..1.21 | [0,1.15,7.0] -> [0,1.15,1.6] | 5.35 front / 5.60 back | 45 | 224 front / 214 back | Clear (box z<=0.1 behind cast) |
| s02 MS | 3-char line-up (`center`) | x=-0.62..0.62, z=1.40..1.65 | 1.18 | [0,1.15,7.0] -> [0,1.15,1.6] | 5.35 front / 5.60 back | 45 | 224 front / 214 back | Clear (box z<=0.1 behind cast) |
