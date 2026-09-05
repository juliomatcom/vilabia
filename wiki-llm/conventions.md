# Conventions

> **Maintenance Invariant:** One fact per line. Update in the SAME commit as any change to scripts, layout, or hard rules.
> **Answers:** Repo layout, stack, scripts, hard rules, definition of done.

## Stack

- Next.js (App Router) + TypeScript + Tailwind v4, single app — no monorepo, no workspaces.
- pnpm as package manager (`packageManager` pinned in `package.json`).
- Jest + ts-jest + Testing Library for tests; jsdom environment.
- Prettier + ESLint (`eslint-config-next` + `eslint-config-prettier`).

## Layout

- `src/app/` — routes, layouts, and components used by exactly one route, colocated with it.
- `src/components/` — UI shared across routes. Anything more than one screen renders lives here, never under a route folder.
- `src/lib/` — framework-agnostic domain code, one subfolder per concern (e.g. `lib/viseme/`). See `src/lib/README.md`. No `next/*` or React imports inside `lib/`.
- `wiki-llm/` — source of truth (this directory). Read `index.md` first, then the one page it names.
- `tasks/` — the roadmap: what to build next, in order. Never source of truth. Prohibit recording facts, tables, parameter values or rationale here; those belong in `wiki-llm/`, and values that live in code are documented by pointing at the code.
- `AGENTS.md` — operational rules for coding agents in this repo.

## Scripts

- `pnpm dev` / `pnpm build` / `pnpm start` — Next.js.
- `pnpm typecheck` — `tsc --noEmit`.
- `pnpm lint` — ESLint.
- `pnpm test` — Jest.
- `pnpm format` / `pnpm format:check` — Prettier.

## Hard rules

- No raw `console.*` in `src/` outside of intentional server logging.
- No comment that narrates an edit or restates the code; only a true WHY (hidden constraint, external workaround) survives.
- `lib/` modules stay pure and framework-agnostic; only `src/app/` imports Next.js or React.

## Definition of done

- [ ] `pnpm typecheck` clean.
- [ ] `pnpm lint` clean.
- [ ] `pnpm test` passes.
- [ ] `pnpm format:check` clean.
- [ ] Affected `wiki-llm/` page updated in the same commit, if behavior/stack changed.
