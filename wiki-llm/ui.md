# UI

> **Maintenance Invariant:** One fact per line. Shell, theme and screen anatomy only — no game rules (those live in [games.md](games.md)), no pipeline (that lives in [architecture.md](architecture.md)). Update in the SAME commit as any change to the shell, the theme tokens or a screen's anatomy.
> **Answers:** What does the product look like, what are the theme tokens, what does each screen contain?
> **Design reference:** `.local/vilabia-design.jpeg` (a game screen), `.local/juegos.jpeg` (the `JUEGOS` catalogue portal) and `.local/Inicio.jpeg` (the `INICIO` screen), all untracked, `.local` is gitignored. The screenshots are the spec; this page is its readable form.

## Target

- Tablet landscape first. The design is drawn at 1408×768.
- Desktop widens the main column; the sidebar width is fixed. The whole shell caps at 1440px (`max-w-360`) and centers, so it never stretches to the full width of an ultra-wide screen. All four product routes share one `src/app/(product)/layout.tsx` — there is exactly one shell, not a per-page copy.
- A screen's own content must fill that main column, not add a second, narrower cap of its own (no per-screen `max-w-*` on top of the shell's). `INICIO`'s hero and `JUEGOS`'s stage row both go edge to edge of the main column for this reason — a screen that stopped short would look narrower than the others even though the shell is identical, which is exactly the bug a stray `max-w-3xl` caused once already.
- The shell carries `w-full` alongside `mx-auto max-w-360`. It is a flex item of `body` (`flex flex-col`), and per flexbox an item with an auto cross-axis margin never gets `align-self: stretch` — without an explicit width it sizes to fit-content, so each route ends up as wide as its own content and `JUEGOS`, `PROGRESO` and `MI PERFIL` render narrower than `INICIO`.
- `html { scrollbar-gutter: stable }` in `globals.css` — without it, a page tall enough to scroll gets a scrollbar the others don't, narrowing the viewport by its width and visibly shifting the centered shell (sidebar included) sideways between routes.
- Phone is out of scope until the tablet layout ships.
- Single light theme. No dark mode — the palette is the product's identity, and a dark inversion was never designed.
- Copy is Spanish, hardcoded, same rule as `/debug`. No i18n framework.

## Palette

Sampled from the design reference. Values are decisions, not approximations of a screenshot. `src/app/globals.css` `@theme` is the only copy of the hex values — Tailwind derives a utility per token (`--color-brand` → `bg-brand`/`text-brand`/`border-brand`, etc.).

| Token                  | Used for                                                |
| :--------------------- | :------------------------------------------------------ |
| `--color-canvas`       | Page background behind the sidebar and every screen.    |
| `--color-surface`      | Sidebar, cards, stage frame, pills.                     |
| `--color-panel`        | Settings panel body.                                    |
| `--color-edge`         | Panel header band, hairlines, card borders.             |
| `--color-brand`        | Active nav pill, slider fill, play ring, focus ring.    |
| `--color-brand-deep`   | Hover and pressed states of `--color-brand`.            |
| `--color-ink`          | Primary text, icons, the wordmark.                      |
| `--color-ink-soft`     | Labels, slider legends, secondary text.                 |
| `--color-tile`         | Illustration tile inside an unanswered word card.       |
| `--color-correct`      | Fill of the correct card.                               |
| `--color-correct-edge` | Border and check badge of the correct card.             |
| `--color-correct-ink`  | Label of the correct card.                              |
| `--color-wrong`        | Fill of a wrong pick. Derived — absent from the design. |
| `--color-wrong-edge`   | Border of a wrong pick. Derived.                        |
| `--color-wrong-ink`    | Label of a wrong pick. Derived.                         |
| `--color-hero`         | `INICIO` hero panel background.                         |

- The three `wrong` tokens and `--color-hero` are the only invented colours. The design never shows a wrong answer, and `--color-hero` is sampled from `Inicio.jpeg` by eye rather than lifted from a palette swatch; Julio reviews all four on first render.

## Shell

- Two columns: fixed sidebar left, scrolling main right on `--color-canvas`.
- Sidebar is `--color-surface`, full height, rounded outer corners, no border.
- Sidebar top: the Vilabia wordmark and mark.
- Sidebar nav, in order: `INICIO`, `JUEGOS`, `PROGRESO`, `MI PERFIL`. Icon left, uppercase label right.
- Active item is a filled `--color-brand` pill spanning the sidebar's inner width; its icon and label go white.
- Inactive item is transparent with `--color-ink` icon and label.
- `AJUSTES` is not in the sidebar. It is a white pill button in the top-right of the main column, present on every screen.
- `/debug` keeps its own bare layout and never renders this shell.

## Screens

| Route            | Nav item    | State                                                                                                    |
| :--------------- | :---------- | :------------------------------------------------------------------------------------------------------- |
| `/`              | `INICIO`    | Marketing entry point: headline, hero player demo, three benefit cards, link to `JUEGOS`.                |
| `/juegos`        | `JUEGOS`    | Catalogue portal: one card per game in `GAMES`, each linking to its own route.                           |
| `/juegos/<slug>` | `JUEGOS`    | One game's screen, keyed by slug. `adivina-la-palabra` is the only built game. See [games.md](games.md). |
| `/progreso`      | `PROGRESO`  | Blank placeholder. Metrics unspecified.                                                                  |
| `/perfil`        | `MI PERFIL` | Blank placeholder. Identity unspecified.                                                                 |
| `/debug`         | —           | Library tester, local-only, outside the shell.                                                           |

- A blank placeholder renders the shell, the screen title and nothing else. It is not a "coming soon" screen.
- `JUEGOS` is the portal, active for `/juegos` and every `/juegos/<slug>`.

## Player

`src/components/player.tsx` — the one interaction shell every avatar player uses (`/debug` and each `/juegos/<slug>` game). Renders its children (the `Face` or `ParametricMouth`) inside a `<button>` so the whole stage is a single click target; a caller never builds its own separate click-to-play region. `INICIO` and the `JUEGOS` catalogue cards render a bare static `Face` with no `Player` — there is no play button outside a game.

- Clicking anywhere on the player toggles play/pause — the caller supplies `playing` and `onToggle`, backed by the same `useArticulation`/`usePlayback` (`src/components/articulation.ts`, `playback.ts`) everywhere.
- Always overlays a translucent circular play icon (`bg-white/70`, `--color-brand` ring), fixed top-left with a small margin from the stage's edge — the same position on every screen, not customizable per caller. It fades to fully transparent while `playing` and fades back in on pause or at the end.
- `min-w-72 min-h-72` (288px) on the button itself, so the icon always has room and never sits in front of the avatar's face regardless of how small a caller's content is. The game and `/debug` render bigger content and just go past it.
- `/debug` also keeps its own labelled "Hablar/Pausa" button and a timeline scrubber below the stage, for explicit state and seeking — those are additions on top of `Player`, not a replacement for its icon.
- Sound is an option on `useArticulation`, not a prop on `Player`: a caller that passes `voice` is spoken, one that omits it is silent. Only `/debug` passes it today. See [voice.md](voice.md).
- `Player` takes `silenced`, and draws a struck-through speaker top-right (mirroring the play icon, but always visible) when a caller asked for a voice that will not be heard — no Spanish voice installed, or a clip outside what the engine can stretch to. `useArticulation` computes it; a caller passes it straight through.
- `Player` takes `muted` + `onMuteToggle`. With `onMuteToggle` it renders a mute toggle top-right instead of the standalone `silenced` indicator, same size and treatment as the play icon, visible while playing: `SoundIcon` unmuted, `MuteIcon` when `muted` or `silenced`, `silenced` reason on its `title`. The learner's mute; backed by `useMuted` in `src/components/voice.ts`. Caller omits `onMuteToggle` where `speechSynthesis` is absent. See [voice.md](voice.md).
- Idle look: `src/lib/mouth/shape.ts` exports `SMILE_SHAPE`, a closed, wide-corners shape distinct from the `REST` viseme (`REST` stays "closed, neutral" per [visemes.md](visemes.md) — it is also the mid-utterance pause shape, and must not become a smile). `useArticulation`'s `idleShape` option swaps in `SMILE_SHAPE` whenever `playing` is false; the game passes it, `/debug` omits it so the tester keeps showing the pipeline's real rest shape. `INICIO` and the catalogue cards render `SMILE_SHAPE` on a static `Face` directly, no `useArticulation`.

## INICIO anatomy

Top to bottom inside the main column:

1. Headline and one-line subcopy, left-aligned, `--color-ink` / `--color-ink-soft`.
2. Hero panel — a wide rounded `--color-hero` card. Decorative line icons (clock, sound wave, hearing aid, child face, chat bubble) are fixed dressing, not interactive — positioned relative to the panel's horizontal center (`left-1/2` plus a `translate-x`), clustered close around the avatar, not pinned to the panel's outer edges.
3. The avatar, centered in the hero panel. Static: a still `Face` in `SMILE_SHAPE`, no `Player`, no play icon, no autoplay, no voice, not `alive`. It never moves on this screen.
4. Caption bubble — a small `--color-surface` speech bubble beside the avatar, always showing the full greeting "Hola, bienvenido". Static text, bespoke to this screen (inline in `welcome-player.tsx`), not the `JUEGOS` card layout.
5. `¡EMPEZAR A PRACTICAR!` — a `--color-brand` pill straddling the hero panel's bottom edge, linking to `JUEGOS`.
6. Three benefit cards below, `--color-surface`, each with a small icon pair, a bold uppercase title and one line of body copy.

`welcome-player.tsx` is a server component — nothing on this screen is interactive. The play button and the moving avatar live only inside a game.

## JUEGOS portal anatomy

- Title `SELECCIÓN DE JUEGOS VILABIA`, centered, uppercase, `--color-ink`.
- A responsive grid of game cards, one per entry in `GAMES` (`src/lib/games/index.ts`). Only built games appear — no "próximamente" placeholders.
- Card: `--color-surface`, rounded, drop shadow; game name centered uppercase, a `--color-tile` preview panel holding the resting `Face`, one line of tagline, a `--color-brand` `JUGAR` pill bottom-right. The whole card links to `/juegos/<slug>`.
- No level or star stats on the card — no progress store exists.
- Each game's screen renders under `/juegos/<slug>` via the `[slug]` route; the slug→component map is `src/app/(product)/juegos/[slug]/screens.ts`, `dynamicParams = false` so an unknown slug 404s.

## ¡Adivina la palabra! anatomy

Top to bottom inside the main column:

1. Title `¡ADIVINA LA PALABRA!`, centered, uppercase, `--color-ink`.
2. A two-column row spanning the full main column — same width as every other screen, nothing here is capped narrower. Left column (`flex-1`): the stage, then the card row. Right column: the settings panel, a fixed `w-64`, not absolutely positioned — a normal flex sibling, so it can never overlap the stage. Both columns top-align.
3. Stage — a wide rounded `--color-surface` card holding the player, filling the left column. See [avatar.md](avatar.md).
4. Play button — a translucent white circle with a `--color-brand` ring and a solid triangle, top-left with a margin from the stage's edge (`Player`, see above — same position on every screen). Toggles play/pause; clicking anywhere on the stage does the same. Fades out while playing, back in on pause or at the end.
5. Settings panel — `CUSTOMIZAR MODELO`, `--color-edge` header band, `--color-panel` body, rounded, `mt-6` to sit a little below the stage's own top edge.
6. Card row — four word cards under the stage, filling the same left column width, equal width, evenly spaced.
7. `HABLAR PALABRA` — a white pill with a mic glyph, centered under the main column.
8. `Nivel: N` — bottom-right of the main column, `--color-ink`.

### Settings panel controls

- `GÉNERO` — a select, avatar identity only. Disabled in the MVP: only `Mujer`.
- `VELOCIDAD` — a slider, current value shown as `x1.00` right-aligned in the label, legend `x0.5 (Lenta) -- x1.0 -- x2.0 (Rápida)`.
- `DIFICULTAD` — a slider, current position shown as `Fácil` / `Media` / `Difícil` right-aligned in the label, legend `Fácil -- Media -- Difícil`.
- Panel controls are per-round and belong to the game. Global settings live behind `AJUSTES`. See [games.md](games.md).

### Word card

- White rounded card, soft drop shadow, no border when untouched.
- Inside: a `--color-tile` rounded panel filling the card, the word centered on it in uppercase.
- Text only. The design's illustration sits above the word; there are no illustrations, so the word takes the whole panel. See [games.md](games.md).
- Correct: card and panel go `--color-correct`, border `--color-correct-edge`, label `--color-correct-ink`, and a filled check badge sits on the top-right corner.
- Wrong: the `wrong` tokens, no badge. Derived — see the palette note.
- The card is the whole hit target, not the label.

### Refresh

- A refresh control re-rolls the four cards at the current level. It does not change the level and does not count as an answer.
- Placement is unspecified in the design. Nearest free corner of the card row.
