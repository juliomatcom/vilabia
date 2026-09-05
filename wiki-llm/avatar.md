# Avatar

> **Maintenance Invariant:** Rendering stack, rig requirements, risks. Update in the SAME commit as any change to the renderer, the avatar asset, or the viseme→morph-target mapping.
> **Answers:** How is the face rendered, what must the rig provide, what drives the mouth, what can go wrong?

## Decision

Photoreal 3D head, not a 2D mouth. The learner can drag to orbit and see the articulation from other angles. Angle is a feature: some Spanish contrasts read better in three-quarter or profile than head-on.

## Stack

- three.js via React Three Fiber; `@react-three/drei` for controls and loaders.
- `WebGPURenderer` where available, WebGL2 fallback. WebGPU gives roughly 30–50% on dense scenes and three.js is moving it to stable through 2026.
- Skin needs subsurface scattering — `MeshPhysicalMaterial`, or the WebGPU SSS path. Without it the face reads as plastic.
- `OrbitControls` with clamped azimuth and polar angles so the back of the head is never reachable. Fixed target on the mouth, not the head centre. Reset-to-front control.
- Hover: raycast via R3F pointer events. OPEN: what hover does — highlight, look-at, or nothing.
- Not yet installed. Adding these dependencies updates [conventions.md](conventions.md) in the same commit.

## Rig requirements

- Asset is a GLB with morph targets (blendshapes).
- Two de-facto viseme sets exist: Apple ARKit (52 facial blendshapes) and the Oculus 15-viseme set (`sil PP FF TH DD kk CH SS nn RR aa E ih oh ou`). Most avatar exporters ship one or both.
- Pipeline stage 4 emits Vilabia viseme codes. A thin adapter maps those to the rig's morph-target names. Prohibit the rig's vocabulary leaking into `lib/viseme/`.
- Animation is per-frame `morphTargetInfluences`. Coarticulation is overlapping weights between adjacent visemes, not discrete pose swaps.
- Prior art to read before writing this: `met4citizen/TalkingHead` does real-time lip-sync on GLB avatars with exactly these two blendshape sets.

## Sourcing the head

- Ready Player Me is gone: acquired by Netflix, public platform and developer APIs offline since 2026-01-31. Previously exported GLBs still work. Do not build on it. VERIFY before acting.
- Candidates: Avaturn, MetaPerson (Avatar SDK), MetaHuman export, Reallusion Character Creator.
- OPEN: pick one. Licence check is part of the pick — commercial use and redistribution of the GLB, since the asset ships inside the app.
- `GÉNERO` implies at least two heads. Both must expose the same morph-target names, or the adapter forks per avatar.

## Risks

Ordered by how much they threaten the MVP's purpose — evaluating whether the model is legible.

1. **Tongue fidelity.** ARKit exposes `tongueOut` and nothing else. Spanish lipreading needs the tongue between the teeth for /θ/ and behind them for /t/ /d/ /l/ /n/. Research also reports `tongueOut` being visually confused with a lower-lip shrug. Stock rigs likely cannot show these. Custom blendshapes or a rigged tongue may be required. This threatens the evaluation, not the demo.
2. **Viseme sets are built for plausibility, not discrimination.** The Oculus 15 exist to make a face look like it is talking. Do not assume a 1:1 map to Spanish phonemes. Define our own inventory in `lib/viseme/` from Spanish articulation, then map down to whatever the rig has, and record what the map loses.
3. **Asset weight.** A photoreal head with 4K PBR textures is tens of megabytes. The offline promise becomes "cached after first load" (service worker / PWA), not "no download".
4. **Uncanny valley and cost.** Hair and eyes are the expensive parts and the first to look wrong.
