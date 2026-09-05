# Avatar

> **Maintenance Invariant:** Rendering approach, the shape model, risks. Update in the SAME commit as any change to `src/lib/mouth/` or the components that draw it.
> **Answers:** How is the face rendered, what drives the mouth, how does it join a face, what can go wrong?

## Decision

A drawn 2D mouth, parametric. Fourteen viseme shapes are expressed as seven numbers each; the renderer interpolates between them. No photographs, no 3D, no asset pipeline.

## Why parametric beats stills

- It moves. Frames can only crossfade, and a dissolve between two pictures of a mouth reads as a glitch. Interpolated parameters produce actual movement at any speed.
- Coarticulation is a weighted average of two mouth positions, which is what it physically is — not an opacity trick.
- Exaggeration is `exaggerate(shape, factor)`. Clinical demonstration versus natural speech becomes one number, not a second set of assets, so it can serve as a difficulty axis. See [games.md](games.md).
- The tongue is drawable. `/θ/` needs the tongue visible between the teeth; a parameter renders it exactly, where a 3D rig exposes only `tongueOut` and generated stills drifted between /s/, /m/ and /f/ across repeated attempts.
- Deterministic and tunable. A clinician can correct a shape by dragging a slider; nobody has to re-shoot or re-generate anything.
- Nothing to download, nothing to license, no identity drift between frames.

## The model

- `src/lib/mouth/shape.ts` — eight parameters, all 0..1: `open` `width` `round` `upperTeeth` `lowerTeeth` `tongue` `lipTuck` `lipThickness`. `SHAPES` holds one set per viseme code from [visemes.md](visemes.md).
- `src/lib/mouth/geometry.ts` — parameters to SVG paths, teeth bands and tongue ellipses. Pure, no React.
- `src/lib/mouth/index.ts` — `shapeAt(timeline, elapsedMs)` reuses the crossfade weights from `src/lib/render/` and blends parameters instead of opacities.
- `src/components/parametric-mouth.tsx` — draws it. Lips, inner cavity, teeth clipped to the cavity, tongue inside or protruding.
- `tasks/mouth-parameters.md` carries the table in CSV plus the prompt used to review it. Regenerate it from the code after changing values; never edit the numbers there by hand.
- Values have had one articulatory-phonetics review. They have not been checked by a speech therapist watching them move, which is a different test.

## Joining a face

- `toGeometry` returns paths in a 200×140 space of its own plus `jaw` (0..1).
- A face is a separate drawing that nests the mouth with a transform and may react to `jaw` — chin drop, cheek shading, folds.
- Prohibit drawing this mouth over a photographed face. The mismatch is uncanny and neither half fixes it.
- OPEN: whether the face is geometric-flat (code) or illustrated (an artist).

## Risks

1. **Protrusion is a depth cue and this is a head-on 2D drawing.** `O` `U` and `ch` push the lips forward, which the drawing can only suggest. `lipThickness` is the stand-in — everted lips read as protruded from the front — alongside narrower width. Still the most likely place for a false merge.
2. **Transfer to real faces is unproven.** A stylized mouth may teach cues that do not carry to a real speaker. A question for the speech therapist, and the strongest argument for eventually offering a photographed or 3D mode as well.
3. **Fourteen shapes must stay mutually distinguishable** as they are tuned. Changing one parameter set to fix one word can collapse it into a neighbour; check the whole legend after edits.
4. **Velars must stay still.** /k/ /ɡ/ /x/ show no lip activity; the parameter set for `VELAR` is deliberately close to `REST`. Do not "improve" it. See [visemes.md](visemes.md).
