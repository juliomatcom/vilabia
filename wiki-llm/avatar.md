# Avatar

> **Maintenance Invariant:** Rendering approach, the shape model, risks. Update in the SAME commit as any change to `src/lib/mouth/` or the components that draw it.
> **Answers:** How is the face rendered, what drives the mouth, how does it join a face, what can go wrong?

## Decision

A drawn 2D mouth, parametric. Fourteen viseme shapes are expressed as nine numbers each; the renderer interpolates between them. No photographs, no 3D, no asset pipeline.

## Why parametric beats stills

- It moves. Frames can only crossfade, and a dissolve between two pictures of a mouth reads as a glitch. Interpolated parameters produce actual movement at any speed.
- Coarticulation is a weighted average of two mouth positions, which is what it physically is — not an opacity trick.
- Exaggeration is `exaggerate(shape, factor)`. Clinical demonstration versus natural speech becomes one number, not a second set of assets, so it can serve as a difficulty axis. See [games.md](games.md).
- The tongue is drawable. `/θ/` needs the tongue visible between the teeth; a parameter renders it exactly, where a 3D rig exposes only `tongueOut` and generated stills drifted between /s/, /m/ and /f/ across repeated attempts.
- Deterministic and tunable. A clinician can correct a shape by dragging a slider; nobody has to re-shoot or re-generate anything.
- Nothing to download, nothing to license, no identity drift between frames.

## The model

- `src/lib/mouth/shape.ts` — nine parameters and one set per viseme code from [visemes.md](visemes.md), in `SHAPES`. That constant is the only copy of the values; the tuner in `/debug` copies the whole table to the clipboard as CSV, live, to paste back into it. The table is never printed on the page.
- The same file exports `SMILE_SHAPE`, a closed, wide-corners idle look. It is not a viseme and never appears in `SHAPES` — `REST` stays "closed, neutral" because it also plays mid-utterance, between words. `useArticulation`'s `idleShape` option shows `SMILE_SHAPE` only while the player isn't playing; see [ui.md](ui.md)'s Player section.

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

## The face

- `src/components/face.tsx` — a vector face drawn in code, modelled on `assets/models/woman-animated.jpeg`. Head, hair, ears, brows, eyes, nose, neck and shirt, with gradient shading and a dark outline.
- Proportions are measured off the model, not eyeballed. Landmarks as a fraction of hairline→chin height: brow 0.32, eye 0.46, nose base 0.66, mouth 0.79, widest 0.53, hair top −0.20, bun centre −0.30.
- Face width is drawn at 0.82 × that height, not the measured 1.03. Twice the measured width read as a circle. Trust the eye over the tape here: the landmark _positions_ transfer from the model, the width does not. The outline also runs concave between cheekbone and jaw — one convex oval reads round however narrow it is.
- The brow's inner end must not sit lower than its outer end. That single detail is what made earlier versions look angry.
- `MOUTH_SCALE` shrinks the mouth to 0.76 inside the face. The shape table is sized for the clinical close-up; at face scale it reads oversized, `I` worst.
- To re-measure: `sips -s format bmp` the model, decode the BMP in Python, scan rows for the silhouette and skin edges. Verify by overlaying the rendered SVG on the model at matched scale.
- **Its quality is unresolved.** Matching the measured proportions did not make it look right; what is missing is drawing craft — varied line weight, hair built from overlapping locks rather than a filled blob. Proportions are measurable, craft is not. Treat a full redraw as needing an illustrator, not another pass.
- `src/components/mouth-art.tsx` holds the mouth drawing as a bare `<g>`, so it nests inside the face with a transform. `parametric-mouth.tsx` is the same art wrapped in its own `<svg>` for the tuner and the legend.
- The chin drops with `jaw`, and the mouth shifts down slightly with it. Everything else is static.
- `alive` gates all idle liveliness — the CSS blink and the pointer-follow gaze. Default off: the face is a still drawing. Only an active game passes it (`/juegos/<slug>`, and `/debug`); `INICIO` and the `JUEGOS` catalogue cards render a dead-still face.
- With `alive` on: the eyes follow the pointer while idle, each computing its own angle so the gaze converges, and the eyes blink. `speaking` then centres them and detaches the listener: during playback the face looks straight ahead, only the mouth moving (the blink continues), so the avatar is still until the learner presses play.
- Gaze deflection is capped at ±6 horizontally and ±3 vertically, and reaches full travel 130 units from the eye. Push it further and the iris leaves the lid.
- Prohibit cheek highlights, blush, and creases at the mouth corners. The first two read as makeup; the third reads as wrinkles. Both were tried and rejected.
- Prohibit drawing this mouth over a photographed face. The mismatch is uncanny and neither half fixes it.
- `/debug` toggles between the face and the bare mouth. Tune shapes on the bare mouth, judge them on the face.

## Photographic stills: tried twice, abandoned twice

- Both attempts died producing the images, never on the code. 2a: whole-face generation drifted, and image models would not hold `/f/` apart from `/s/` and `/m/`. Second attempt: inpainting one fixed base removed head drift by construction, and producing thirteen usable mouth edits was still impractical.
- A working crossfade player existed and was deleted with the base photo. `layersAt` still returns the two weighted layers such a player needs, so rebuilding it is small.
- Do not start a third attempt without new image tooling. The obstacle is asset production, and it has not moved.

## Risks

1. **Protrusion is a depth cue and this is a head-on 2D drawing.** `O` `U` and `ch` push the lips forward, which the drawing can only suggest. `lipThickness` is the stand-in — everted lips read as protruded from the front — alongside narrower width. Still the most likely place for a false merge.
2. **Transfer to real faces is unproven.** A stylized mouth may teach cues that do not carry to a real speaker. A question for the speech therapist, and the strongest argument for eventually offering a photographed or 3D mode as well.
3. **Fourteen shapes must stay mutually distinguishable** as they are tuned. Changing one parameter set to fix one word can collapse it into a neighbour; check the whole legend after edits.
4. **Velars must stay still.** /k/ /ɡ/ /x/ show no lip activity; the parameter set for `VELAR` is deliberately close to `REST`. Do not "improve" it. See [visemes.md](visemes.md).
