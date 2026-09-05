# Architecture

> **Maintenance Invariant:** Update in the SAME commit as any change to the pipeline, module boundaries, or route structure.
> **Answers:** What does the app do end-to-end, what is the viseme pipeline, where does domain code live?

## What it does

Text-to-viseme: given input text (or a phoneme sequence, or an audio+text pair — TBD as the pipeline lands), produce a timed sequence of visemes for lip-sync animation.

## Current state

Bootstrap only. `src/app/page.tsx` renders a static "Hello world"; no pipeline exists yet. This page gets rewritten with real sections (input stage, phoneme/viseme mapping, timing/output) as each lands — do not let it drift into an index of unrelated facts.

## Module boundary

- `src/app/` — routes and UI only. Calls into `src/lib/`, never contains pipeline logic itself.
- `src/lib/<concern>/` — pure, framework-agnostic domain modules (e.g. a future `lib/viseme/` for phoneme→viseme mapping). See `src/lib/README.md` for the folder convention.
