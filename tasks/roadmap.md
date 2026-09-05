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

### 1b. `lib/viseme/` — phonemes → visemes

- Define the Spanish viseme inventory from articulation. Do not copy the Oculus 15 — see risk 2 in `wiki-llm/avatar.md`.
- Deliver `toVisemes(phonemes)` → viseme codes, and the phoneme→viseme table as inspectable data.
- Acceptance: `pala` `bala` `mala` produce identical viseme sequences; `tala` differs at the first position only.

### 1c. Timing — visemes → timeline

- Deliver `toTimeline(visemes, { speed })` → `[{ viseme, startMs, endMs }]`.
- Per-class base durations; stressed syllables longer; `speed` is a scalar on the time axis.
- Acceptance: `speed: 2` halves total duration. Invariant: contiguous, no gaps, no overlaps.
- Timing lives here, not in the player, so it stays testable without rendering.

### 1d. Debug view — throwaway

- Render a timeline as labelled bars in `src/app/`, plus a crude canvas or SVG mouth.
- Purpose: watch `pala` vs `bala` before any GLB exists. Unblocks step 1 from the avatar licence decision.
- Delete when 2d lands. Prohibit any game or pipeline code depending on it.

## Step 2 — timeline player

Goal: play a timeline on the 3D head, video-like. See `wiki-llm/avatar.md`.

### 2a. Avatar asset — blocker

- Pick a source and clear the licence for shipping the GLB inside the app. Ready Player Me is gone.
- Verify the rig's morph-target names and, specifically, what it can do with the tongue.
- Everything else in step 2 waits on this. Step 1 does not.

### 2b. Scene

- React Three Fiber scene in `src/app/`. Loader, lighting, skin material with subsurface scattering.
- `OrbitControls` with clamped azimuth and polar angles, target on the mouth, reset-to-front.
- `WebGPURenderer` with WebGL2 fallback.

### 2c. Playback

- Map Vilabia viseme codes to the rig's morph-target names in a thin adapter. Prohibit rig names leaking into `lib/viseme/`.
- Drive `morphTargetInfluences` per frame from the timeline. Overlap adjacent weights for coarticulation.

### 2d. Transport

- Play, pause, replay, seek. Speed slider x0.5–x2.0 driving `toTimeline`.
- Acceptance: `pala` and `bala` are indistinguishable on the lips; `tala` is visibly different. That result is the point of the MVP.

## Not in these steps

Games and round logic, audio in either direction, `PROGRESO`, profiles, levels, settings UI, word bank and icons.
