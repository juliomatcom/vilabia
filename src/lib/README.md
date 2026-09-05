# lib/

Internal shared modules, one subfolder per concern (e.g. `lib/viseme/`, `lib/phonemes/`). This is a single app, not a monorepo — no per-folder `package.json`, no workspace boundaries. Import via `@/lib/<folder>`.

Each subfolder owns its own tests (colocated `*.test.ts`) and stays framework-agnostic — no Next.js imports (`next/*`, `next/navigation`, React) inside `lib/`. Route handlers and components in `src/app/` are the only callers.
