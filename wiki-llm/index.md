# wiki-llm — Vilabia Source of Truth & Routing Index

> **Maintenance Invariant:** Routing table only. One row per page. Prohibit orphan pages. Prohibit content here — content lives in the page. Update this row set in the SAME commit as any new/renamed page.
> **Answers:** Which wiki page answers my question?

Vilabia is a Spanish lipreading trainer: a set of games over one viseme pipeline. Text goes in, a timed sequence of visemes (mouth shapes) comes out, an avatar articulates it, and the learner reads the lips. First game is the MVP that evaluates the model.

| Page                               | Answers                                                                                          |
| :--------------------------------- | :----------------------------------------------------------------------------------------------- |
| [conventions.md](conventions.md)   | Repo layout, stack, scripts, hard rules, definition of done.                                     |
| [architecture.md](architecture.md) | What does the app do end-to-end, what is the pipeline, where does domain code live?              |
| [games.md](games.md)               | What games exist, which is the MVP, what does a game get from the pipeline and what does it own? |
| [avatar.md](avatar.md)             | How is the face rendered, what drives the mouth, how does it join a face, what can go wrong?     |
| [visemes.md](visemes.md)           | What are the viseme codes, which phonemes map to each, what does the mapping lose?               |
| [timing.md](timing.md)             | How do viseme codes become a timed clip, what are the durations, what does speed change?         |
| [g2p.md](g2p.md)(g2p.md)(g2p.md)   | Why convert spelling to sound first, which Spanish rules apply, what is dialect-configurable?    |
| [glossary.md](glossary.md)         | What does this domain term mean?                                                                 |

## Status

Bootstrap only: Next.js app (App Router, TypeScript, Tailwind v4) with a "Hello world" home page. The library is complete: `src/lib/g2p/`, `src/lib/viseme/` and `src/lib/timing/` turn text into a timed viseme clip. The player, games, audio and screens are unbuilt. Only the MVP game is specified. Audio is decided (Web Speech, online). The avatar is decided in principle (photoreal 3D, R3F) but no asset is picked and no 3D dependency is installed.

## Maintaining this wiki

- Update the affected page in the SAME commit as any behavior or stack change. See `AGENTS.md` §0.
- Write every page telegraphically: one fact per line, no narrative prose, no repeated rules across pages.
- Add a page → add its index row. Prohibit orphan pages.
