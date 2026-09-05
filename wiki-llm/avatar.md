# Avatar

> **Maintenance Invariant:** Rendering approach, asset requirements, risks. Update in the SAME commit as any change to the player, the avatar assets, or the viseme→frame mapping.
> **Answers:** How is the face rendered, what assets does it need, what drives the mouth, what can go wrong?

## Decision

2D, photoreal, frontal. A still photo of a face with the mouth region swapped per viseme and crossfaded on the timeline. No 3D, no rig, no orbit, no hover.

Rejected for the MVP: a 3D head. It costs a GLB, a rig, a morph-target adapter, skin shading, and an avatar licence, and its worst risk is the one thing this product cannot compromise on — see Why 2D wins here.

Reversible by construction: the player consumes a timeline and nothing else. Swapping in a 3D player later touches no code under `src/lib/`.

## Why 2D wins here

- The tongue is real. Distinción is the default and /θ/ needs the tongue visible between the teeth. A photo shows it because it is a photo. A 3D rig exposes `tongueOut` and nothing else, so the phoneme that matters most in peninsular Spanish is the phoneme it renders worst.
- No asset blocker. Ready Player Me is gone and no licensed photoreal head with a usable tongue is a given. Stills can be shot in one session.
- Fidelity per unit of work is higher. The MVP exists to evaluate legibility, and a photograph of a real articulation is ground truth.

## Assets

- One base image: head and shoulders, frontal, neutral.
- One mouth image per viseme code — fourteen, listed in [visemes.md](visemes.md) — plus intermediates on closure transitions if the dissolve reads wrong.
- Every frame identical in framing, lighting, and head position. Any drift shows as jitter when the mouth changes.
- Capture rounding and protrusion, not just aperture. `A` and `O` are both open; the lips distinguish them. A frontal-only shoot flattens protrusion — angle the light, or accept a shallow three-quarter base, so `O` `U` and `ch` do not collapse into their unrounded neighbours. See [visemes.md](visemes.md).
- Check the shot list against the schematic in `/debug` before striking the set. Two shapes that look alike there will look alike in photographs.
- Photograph a real speaker of peninsular Spanish. Generating the set with an image model risks identity drift across frames — treat as the fallback, not the plan.
- Optional blink overlay so a still face does not read as frozen.
- `GÉNERO` is a second complete set. A three-quarter view, if ever wanted, is a third — an asset, not a renderer feature.

## Player

- Plain DOM, stacked layers, opacity. No 3D dependency, nothing new in `package.json`.
- `src/lib/render/` owns the crossfade maths: `layersAt(timeline, elapsedMs)` → which frames are visible and at what opacity. Pure, tested without a DOM.
- `src/app/player/mouth-player.tsx` paints those layers. The frame source is a prop — `renderFrame(viseme)` — so the schematic used by `/debug` and the photographed stills go through identical playback code.
- Input is the timeline from `lib/timing/`: `{ viseme, startMs, endMs }`.
- Crossfade is capped at half a frame, so even a 30 ms tap reaches full opacity instead of blending its whole life.
- The blend scales with playback speed. It is an articulation transition, not a UI effect: slowing the clip slows the movement between shapes too. Callers pass `crossfadeMs / speed`.
- That overlap is the coarticulation model at this fidelity.
- Prohibit inventing lip movement for `VELAR`. /k/ /ɡ/ /x/ show no lip activity of their own; the stillness is the cue. Faking a gesture there teaches the learner something false. See [visemes.md](visemes.md).
- A thin adapter maps Vilabia viseme codes to frame ids. Prohibit frame ids leaking into `lib/viseme/`.
- Transport: play, pause, replay, seek, speed x0.5–x2.0.

## Risks

1. **Crossfade is a dissolve, not a movement.** Bilabial closure (/p/ /b/ /m/) is where it will read wrong — lips that fade shut instead of meeting. Add intermediate frames on closures only, if the evaluation says so.
2. **Frame consistency.** Alignment and lighting drift across stills is the difference between a talking face and a flickering one.
3. **Inventory size drives the shoot.** Every viseme code added in `lib/viseme/` is another still in every set. Settle the inventory before shooting.
4. **Uncanny stillness.** Everything but the mouth is frozen. Blink overlay is the cheap fix.

## If 3D returns

Kept for reference, not planned. three.js + React Three Fiber, GLB with morph targets, ARKit (52 shapes) or the Oculus 15-viseme set, driven through `morphTargetInfluences`; `met4citizen/TalkingHead` is the prior art. The tongue limitation above is what to solve first.
