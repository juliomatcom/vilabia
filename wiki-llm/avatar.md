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

- `src/lib/mouth/shape.ts` — nine parameters and one set per viseme code from [visemes.md](visemes.md), in `SHAPES`. That constant is the only copy of the values; the tuner in `/debug` exports the whole table as CSV to paste back into it.

| Parameter      | 0                                         | 1                                                            |
| :------------- | :---------------------------------------- | :----------------------------------------------------------- |
| `open`         | Lips touching, mouth closed               | Jaw dropped as far as speech requires                        |
| `width`        | Lips pursed, corners drawn in and forward | Corners pulled wide towards the ears                         |
| `round`        | No rounding, lips flat against the teeth  | Lips fully rounded and pushed forward                        |
| `upperTeeth`   | Upper teeth hidden by the lip             | Upper teeth fully exposed                                    |
| `lowerTeeth`   | Lower teeth hidden                        | Lower teeth fully exposed                                    |
| `tongue`       | Tongue not visible                        | Tongue tip protruding between the teeth; ≈0.5 is behind them |
| `lipTuck`      | Lower lip in its normal position          | Lower lip rolled in under the upper teeth                    |
| `lipThickness` | Thin, stretched lips                      | Everted, protruded lips — the frontal stand-in for depth     |
| `press`        | Lips resting against each other           | Lips actively pressed, vermilion thinned, seam sharpened     |

- `src/lib/mouth/geometry.ts` — parameters to SVG paths, teeth bands and tongue ellipses. Pure, no React.
- The mouth is drawn as two lips with a seam between them, not one band. A closed mouth is otherwise indistinguishable from a pressed one: `/m/` differs from rest by compression, which shows as a thinner vermilion and a sharper mouth line, and that needs a seam to show at all.
- `src/lib/mouth/index.ts` — `shapeAt(timeline, elapsedMs)` reuses the crossfade weights from `src/lib/render/` and blends parameters instead of opacities.
- The blend straddles each boundary rather than following it: half the movement happens in the outgoing block, half in the incoming one, so a posture is whole in the middle of its own block. Starting the blend at the boundary makes the mouth lag the timeline by half a transition.
- `src/components/parametric-mouth.tsx` — draws it. Lips, inner cavity, teeth clipped to the cavity, tongue inside or protruding.
- Values have had one articulatory-phonetics review. They have not been checked by a speech therapist watching them move, which is a different test.

## Reviewing the shapes

Anyone reviewing the numbers has to be told four things, or the corrections come back wrong:

- The target is a speech therapist demonstrating, not conversational speech. Clear beats natural.
- Phonemes sharing a viseme are meant to look identical. That is the inventory, not a defect to fix.
- Different visemes must be distinguishable head-on, looking only at the mouth.
- Protrusion can only be suggested — width, lip thickness and shading — because the drawing has no depth.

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
