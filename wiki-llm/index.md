# wiki-llm — Vilabia Source of Truth & Routing Index

> **Maintenance Invariant:** Routing table only. One row per page. Prohibit orphan pages. Prohibit content here — content lives in the page. Update this row set in the SAME commit as any new/renamed page.
> **Answers:** Which wiki page answers my question?

Vilabia is a text-to-viseme application: input text (or phonemes) in, a timed sequence of visemes (mouth-shape codes) out, for driving lip-sync animation.

| Page                               | Answers                                                                                    |
| :--------------------------------- | :----------------------------------------------------------------------------------------- |
| [conventions.md](conventions.md)   | Repo layout, stack, scripts, hard rules, definition of done.                               |
| [architecture.md](architecture.md) | What does the app do end-to-end, what is the viseme pipeline, where does domain code live? |

## Status

Bootstrap only: Next.js app (App Router, TypeScript, Tailwind v4) with a "Hello world" home page. No text-to-viseme pipeline yet — `src/lib/` is empty pending the first domain module.

## Maintaining this wiki

- Update the affected page in the SAME commit as any behavior or stack change. See `AGENTS.md` §0.
- Write every page telegraphically: one fact per line, no narrative prose, no repeated rules across pages.
- Add a page → add its index row. Prohibit orphan pages.
