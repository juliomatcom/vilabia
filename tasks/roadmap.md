# Roadmap

> Tracks planned work in order. `wiki-llm/` stays the source of truth for how things work — this file only says what to build next.
> Every step ships under the Definition of Done in `AGENTS.md` §1.

## Step 1 — text-to-viseme library

Goal: text in, viseme timeline out. Pure TypeScript under `src/lib/`. No React, no 3D, no audio, no network. Fully unit-testable.

### 1a. `lib/g2p/` — text → phonemes — DONE

- Deliver `toPhonemes(text, { dialect })` → syllables, each with phonemes and a stress flag.
- Implement the rule surface and stress rules in `wiki-llm/g2p.md`. Dialect is an argument, never a global.
- Table-driven tests, one row per word. Julio reviews the expected column — native-speaker judgement is the oracle here.
- Acceptance words, at minimum: `queso` `hola` `carro` `pero` `cielo` `casa` `zapato` `guerra` `pingüino` `día` `rey` `México` `chico` `llave`.
- Acceptance: `cielo` and `zapato` differ between seseo and distinción; the other twelve are identical.

### 1b. `lib/viseme/` — phonemes → visemes — DONE

- Fourteen codes, native-speaker reviewed, canonical in `wiki-llm/visemes.md`.
- Deliver `toVisemes(phonemes)` → viseme codes, and the phoneme→viseme table as inspectable data.
- Acceptance: `pala` `bala` `mala` produce identical viseme sequences; `tala` differs at the first position only.

### 1c. Timing — visemes → timeline — DONE

- Deliver `toTimeline(visemes, { speed })` → `[{ viseme, startMs, endMs }]`.
- Per-class base durations; stressed syllables longer; `speed` is a scalar on the time axis.
- Acceptance: `speed: 2` halves total duration. Invariant: contiguous, no gaps, no overlaps.
- Timing lives here, not in the player, so it stays testable without rendering.

### 1d. Library tester at `/debug` — DONE

- `/debug`: text input, dialect toggle, speed slider, IPA, timeline bars and a crude SVG mouth playing on `requestAnimationFrame`.
- Purpose: inspect the pipeline directly, at any stage of the product. Kept, not thrown away.
- Local-only: 404 in production unless the host is localhost.
- Prohibit game or pipeline code depending on it. The dependency runs one way: the tester reads the library.

## Step 2 — timeline player

Goal: play a timeline on a photoreal 2D face, video-like. See `wiki-llm/avatar.md`.

### 2a. Viseme frames

- Shoot or source one base image plus fourteen mouth stills, one per viseme code. Peninsular speaker.
- Unblocked: the inventory is settled at fourteen codes.
- Identical framing, lighting, head position across every frame.
- Placeholder set is acceptable to unblock 2b — grey mouth shapes, right count, right alignment.
- Shoot rounding and protrusion deliberately: `A` vs `O` differ by rounded lips, not by size.

### 2b. Player — DONE

- `src/lib/render/` computes which frames are visible and at what opacity. Pure.
- `src/app/player/mouth-player.tsx` paints the layers. `renderFrame(viseme)` supplies the artwork, so the schematic and the photographs share one playback path.
- Crossfade capped at half a frame so brief shapes still reach full opacity.
- Wired into `/debug`, which is now the player's first host.

### 2c. Transport

- Play, pause, replay, seek. Speed slider x0.5–x2.0 driving `toTimeline`.
- Acceptance: `pala` and `bala` are indistinguishable on the lips; `tala` is visibly different. That result is the point of the MVP.
- Acceptance: `casa` and `caza` are distinguishable — the tongue is visible on /θ/. This is why the face is a photo.

## Not in these steps

Games and round logic, audio in either direction, `PROGRESO`, profiles, levels, settings UI, word bank and icons.
