# UI

> **Maintenance Invariant:** One fact per line. Shell, theme and screen anatomy only — no game rules (those live in [games.md](games.md)), no pipeline (that lives in [architecture.md](architecture.md)). Update in the SAME commit as any change to the shell, the theme tokens or a screen's anatomy.
> **Answers:** What does the product look like, what are the theme tokens, what does each screen contain?
> **Design reference:** `.local/vilabia-design.jpeg` (a game screen), `.local/juegos.jpeg` (the `JUEGOS` catalogue portal) and `.local/Inicio.jpeg` (the `INICIO` screen), all untracked, `.local` is gitignored. The screenshots are the spec; this page is its readable form.

## Target

- Tablet landscape first. The design is drawn at 1408×768.
- Desktop widens the main column; the sidebar width is fixed. The whole shell caps at 1680px (`max-w-420`) and centers, so it never stretches to the full width of an ultra-wide screen. All product routes share one `src/app/(product)/layout.tsx` — there is exactly one shell, not a per-page copy.
- A screen's own content must fill that main column, not add a second, narrower cap of its own (no per-screen `max-w-*` on top of the shell's). `INICIO`'s hero and `JUEGOS`'s stage row both go edge to edge of the main column for this reason — a screen that stopped short would look narrower than the others even though the shell is identical, which is exactly the bug a stray `max-w-3xl` caused once already.
- The shell carries `w-full` alongside `mx-auto max-w-420`. It is a flex item of `body` (`flex flex-col`), and per flexbox an item with an auto cross-axis margin never gets `align-self: stretch` — without an explicit width it sizes to fit-content, so each route ends up as wide as its own content and `JUEGOS` and `PROGRESO` render narrower than `INICIO`.
- `html { scrollbar-gutter: stable }` in `globals.css` — without it, a page tall enough to scroll gets a scrollbar the others don't, narrowing the viewport by its width and visibly shifting the centered shell (sidebar included) sideways between routes.
- From `md`, `<main>` carries `zoom: 0.88` so page pieces render smaller than the sidebar; the sidebar is not scaled. Change the one value to rescale every screen.
- Responsive down to phone. Shell is `flex-col` below `md`, `flex-row` from `md`; padding `p-3 sm:p-6`. Below `md` the sidebar is a full-width top bar — wordmark left, hamburger button right (`MenuIcon`/`CloseIcon`, `md:hidden`) — and the nav list is collapsed (`hidden`) until toggled, then stacks vertically; tapping a link closes it. From `md` it is the fixed `w-52` left column with the list always shown and the hamburger gone. `Sidebar` owns the open/closed `useState`.
- Two themes: light (default) and dark. Dark overrides the colour tokens under `html[data-theme='dark']` in `globals.css`; brand, `--color-brand-deep`, `-edge` accents of correct/wrong stay the same. The choice persists in `localStorage` key `vilabia-theme`; an inline `<head>` script (`THEME_INIT_SCRIPT`) sets `data-theme` before paint. State lives in `src/components/theme.ts` (`useTheme`).
- Use tokens, never `bg-white`, for anything that must follow the theme.
- Copy is Spanish, hardcoded, same rule as `/debug`. No i18n framework.

## Palette

Sampled from the design reference. Values are decisions, not approximations of a screenshot. `src/app/globals.css` `@theme` is the only copy of the hex values — Tailwind derives a utility per token (`--color-brand` → `bg-brand`/`text-brand`/`border-brand`, etc.).

| Token                  | Used for                                                                  |
| :--------------------- | :------------------------------------------------------------------------ |
| `--color-canvas`       | Page background behind the sidebar and every screen.                      |
| `--color-surface`      | Sidebar, cards, stage frame, pills.                                       |
| `--color-panel`        | Settings panel body.                                                      |
| `--color-edge`         | Panel header band, hairlines, card borders.                               |
| `--color-brand`        | Active nav pill, slider fill, play ring, focus ring.                      |
| `--color-brand-deep`   | Hover and pressed states of `--color-brand`.                              |
| `--color-ink`          | Primary text, icons, the wordmark.                                        |
| `--color-ink-soft`     | Labels, slider legends, secondary text.                                   |
| `--color-stage`        | Centre of the game stage's radial wash (behind the avatar).               |
| `--color-stage-edge`   | Outer stop of that wash. Derived — a deeper `--color-stage`.              |
| `--color-tile`         | Tile of the 1st unanswered word card.                                     |
| `--color-card-2/3/4`   | Tiles of the 2nd–4th unanswered word cards, one light tint each. Derived. |
| `--color-correct`      | Fill of the correct card.                                                 |
| `--color-correct-edge` | Border, ring and check badge of the correct card.                         |
| `--color-correct-ink`  | Label of the correct card.                                                |
| `--color-wrong`        | Fill of a wrong pick. Derived — absent from the design.                   |
| `--color-wrong-edge`   | Border of a wrong pick. Derived.                                          |
| `--color-wrong-ink`    | Label of a wrong pick. Derived.                                           |
| `--color-warn`         | Fill of the AI alert box when unsupported or failed. Derived.             |
| `--color-warn-edge`    | Left edge of that box. Derived.                                           |
| `--color-warn-ink`     | Text of that box. Derived.                                                |
| `--color-hero`         | `INICIO` hero panel background.                                           |

- The three `wrong` tokens, `--color-hero`, `--color-stage-edge` and `--color-card-2/3/4` are the invented colours. The design never shows a wrong answer, `--color-hero` is sampled from `Inicio.jpeg` by eye, `--color-stage-edge` is a deeper `--color-stage` for the radial wash, and the `card` tints sit beside `--color-tile`; Julio reviews them on first render.
- The four idle cards each take a tint by position (`--color-tile`, then `--color-card-2/3/4`). One tint is green-ish, so the correct card is not told apart by colour alone — it is also lifted (scale, ring, `shadow-xl`, `font-black` label). See the word card anatomy.
- The logo `Mark` also uses a lip red (`#e2504d` / `#b23a3b` shadow) and a pale bubble fill (`#eaf6f6`), inlined in `wordmark.tsx` / `icon.svg`, not `@theme` tokens — from Julio's reference art, pending his review.

## Shell

- Two columns: fixed sidebar left, scrolling main right on `--color-canvas`.
- Sidebar is `--color-surface`, full height, rounded outer corners, no border.
- Sidebar top: the Vilabia wordmark — `Mark` (a teal "V" whose two strokes converge on a red lip shape, with a small speech-bubble-with-dots top-right) plus "Vilabia" in `--color-ink`. `Mark` and `src/components/wordmark.tsx` live together; `src/app/icon.svg` is the standalone favicon (the `Mark` alone) and must be kept visually in sync by hand — there is no shared source.
- Sidebar nav, in order: `INICIO`, `FORMAS`, `JUEGOS`, `PROGRESO`, `CONTRIBUIR`, `CRÉDITOS`. Icon left, uppercase label right.
- Active item is a filled `--color-brand` pill spanning the sidebar's inner width; its icon and label go white.
- Inactive item is transparent with `--color-ink` icon and label.
- No accounts: no login, signup or profile entry anywhere. Progress is local.
- Product shell footer: one centered line under `<main>`, `text-xs text-ink-soft`, "Creado por Julio César Martín y Cristina Vega · Créditos", the last word linking to `/creditos`.
- Theme toggle (was `AJUSTES`) — from `md` up, a round floating icon button fixed bottom-right (`FloatingThemeToggle` in `theme-toggle.tsx`, `hidden md:flex`), on every screen. Takes no layout space, so page content starts level with the sidebar; rendered outside `main`, whose `zoom` would scale it. Accessible name and tooltip `Modo oscuro` (moon icon) in light, `Modo claro` (sun icon) in dark; `aria-pressed`. Below `md` it is the last item of the collapsible sidebar nav (`ThemeNavItem`, `md:hidden`).
- `/debug` keeps its own bare layout and never renders this shell.

## Screens

| Route                | Nav item     | State                                                                                                                                               |
| :------------------- | :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                  | `INICIO`     | Marketing entry point: headline, hero player demo, three benefit cards, link to `JUEGOS`.                                                           |
| `/formas-de-la-boca` | `FORMAS`     | Public reference: the full alphabet, each letter's mouth shapes, for beginners. See anatomy below.                                                  |
| `/juegos`            | `JUEGOS`     | Catalogue portal: one card per game in `GAMES`, each linking to its own route.                                                                      |
| `/juegos/<slug>`     | `JUEGOS`     | One game's screen, keyed by slug. Seven built games. See [games.md](games.md).                                                                      |
| `/progreso`          | `PROGRESO`   | Per-game progress cards with level bars and saved settings, `noindex`, `follow`. See anatomy below.                                                 |
| `/contribuir`        | `CONTRIBUIR` | Non-technical call to help: hero, four cards (share, report/idea, speech therapists, programmers), GitHub steps, X fallback. Indexed.               |
| `/creditos`          | `CRÉDITOS`   | Credits: hero, two creator cards (Cristina Vega logopeda, Julio César Martín programador, each with photo), contributions, CC BY 4.0 note. Indexed. |
| `/debug`             | —            | Library tester, dev-only, outside the shell.                                                                                                        |

- `JUEGOS` is the portal, active for `/juegos` and every `/juegos/<slug>`.

## Player

`src/components/player.tsx` — the one interaction shell every avatar player uses (`/debug` and each `/juegos/<slug>` game). Renders its children (the `Face` or `ParametricMouth`) inside a `<button>` so the whole stage is a single click target; a caller never builds its own separate click-to-play region. `INICIO` renders a bare static `Face` and the `JUEGOS` catalogue cards a drawn scene, neither with a `Player` — there is no play button outside a game.

- Clicking anywhere on the player toggles play/pause — the caller supplies `playing` and `onToggle`, backed by the same `useArticulation`/`usePlayback` (`src/components/articulation.ts`, `playback.ts`) everywhere. The stage `<button>` keeps the default cursor; only the two round controls — the play icon (while paused) and the mute toggle — show `cursor-pointer`.
- Space and Enter play or pause from anywhere on the page (`src/components/playback-keys.ts`, wired inside `Player`). Exceptions: text fields and selects always keep their keys; a control reached with Tab or arrows keeps its own. A control that only holds focus after a click does not.
- Always overlays a translucent circular play icon (`bg-white/75`, `--color-brand` ring), fixed top-left with a small margin from the stage's edge — the same position on every screen, not customizable per caller. It fades to fully transparent while `playing` and fades back in on pause or at the end.
- `min-w-72 min-h-72` (288px) on the button itself, so the icon always has room and never sits in front of the avatar's face regardless of how small a caller's content is. The game and `/debug` render bigger content and just go past it.
- `/debug` also keeps its own labelled "Hablar/Pausa" button and a timeline scrubber below the stage, for explicit state and seeking — those are additions on top of `Player`, not a replacement for its icon.
- Sound is an option on `useArticulation`, not a prop on `Player`: a caller that passes `voice` is spoken, one that omits it is silent. Only `/debug` passes it today. See [voice.md](voice.md).
- `Player` takes `silenced`, and draws a struck-through speaker top-right (mirroring the play icon, but always visible) when a caller asked for a voice that will not be heard — no Spanish voice installed, or a clip outside what the engine can stretch to. `useArticulation` computes it; a caller passes it straight through.
- `Player` takes `muted` + `onMuteToggle`. With `onMuteToggle` it renders a mute toggle top-right instead of the standalone `silenced` indicator, same size and treatment as the play icon, visible while playing: `SoundIcon` unmuted, `MuteIcon` when `muted` or `silenced`, `silenced` reason on its `title`. The learner's mute; backed by `useMuted` in `src/components/voice.ts`. Caller omits `onMuteToggle` where `speechSynthesis` is absent. See [voice.md](voice.md).
- Idle look: `src/lib/domain/mouth/shape.ts` exports `SMILE_SHAPE`, a closed, wide-corners shape distinct from the `REST` viseme (`REST` stays "closed, neutral" per [visemes.md](visemes.md) — it is also the mid-utterance pause shape, and must not become a smile). `useArticulation`'s `idleShape` option eases to `SMILE_SHAPE` whenever `playing` is false, and back when it starts (150 ms, never a cut); the game passes it, `/debug` omits it so the tester keeps showing the pipeline's real rest shape. `INICIO` and the catalogue cards render `SMILE_SHAPE` on a static `Face` directly, no `useArticulation`.

## INICIO anatomy

Top to bottom inside the main column:

1. Headline and one-line subcopy, left-aligned, `--color-ink` / `--color-ink-soft`.
2. Hero panel — a wide rounded `--color-hero` card. Decorative line icons (clock, sound wave, hearing aid, child face, chat bubble) are fixed dressing, not interactive — positioned relative to the panel's horizontal center (`left-1/2` plus a `translate-x`), clustered close around the avatar, not pinned to the panel's outer edges.
3. The avatar, centered in the hero panel. Static: a still `Face` in `SMILE_SHAPE`, no `Player`, no play icon, no autoplay, no voice, not `alive`. It never moves on this screen.
4. Caption bubble — a small `--color-surface` speech bubble beside the avatar, always showing the full greeting "Hola, bienvenido". Static text, bespoke to this screen (inline in `welcome-player.tsx`), not the `JUEGOS` card layout.
5. `¡EMPEZAR A PRACTICAR!` — a `--color-brand` pill straddling the hero panel's bottom edge, linking to `JUEGOS`.
6. Three benefit cards below, `--color-surface`, each with a small icon pair, a bold uppercase title and one line of body copy.
7. "Por qué leer los labios importa tanto" — a `--color-surface` card, one `h2` plus four `--color-ink-soft` paragraphs on why lipreading matters for deaf/hard-of-hearing people, that it complements sign language / hearing aids / cochlear implants, and that it is a complement to speech therapy. SEO body copy.
8. "Preguntas frecuentes" — a `<details>`/`<summary>` list (`--color-surface`) from the `FAQ` array, mirrored by a `FAQPage` JSON-LD block. The `/` page emits `WebApplication` + `FAQPage` JSON-LD as one array; the site-wide `Organization` + `WebSite` graph is in `layout.tsx`.

`welcome-player.tsx` is a server component — nothing on this screen is interactive. The play button and the moving avatar live only inside a game.

## FORMAS DE LA BOCA anatomy

- `src/app/(product)/formas-de-la-boca/page.tsx` — public, indexed, server component. SEO `metadata` + a `LearningResource` JSON-LD block. Own left-aligned `h1` (like `/`), not `ScreenTitle`. In the sitemap.
- Beginner reference, letter by letter. Top to bottom: `h1` + subcopy; "Qué lees cuando lees los labios" (`--color-surface` card); "El alfabeto" (`--color-surface` card holding the shared chart); "Las que se confunden de serie" (`--color-surface` card, a `<dl>` of `--color-panel` rows: p·b·m, r·rr, velars, s·z); "Cómo practicar esto" (`--color-hero` card, ordered list + a `--color-brand` pill to `/juegos`).
- The chart is `src/components/alphabet-chart.tsx` (`AlphabetChart`) — the ONE implementation, also on `/debug`. One cell per letter of `ALPHABET` (A–Z, Ñ, CH, LL, RR); each sound of the letter gets a cropped `ParametricMouth` and its `/IPA/`; silent H shows the rest mouth as "muda"; hover text is the viseme's Spanish name and `VISEME_MOUTH`. Static here; `onPick` makes each mouth a button on `/debug`. Styling rides `currentColor` so it sits on either surface. See [visemes.md](visemes.md).

## JUEGOS portal anatomy

- Title `SELECCIÓN DE JUEGOS VILABIA`, centered, uppercase, `--color-ink`.
- A responsive grid of game cards, one per entry in `GAMES` (`src/lib/application/games/index.ts`). Only built games appear — no "próximamente" placeholders.
- Card: a full-colour poster on the game's own `--game`; scene, left-aligned name, one line of tagline, a `--color-ink` `Jugar` pill bottom-left. The whole card links to `/juegos/<slug>`.
- Game colour: `--game` in `globals.css`, one `light-dark()` pair per slug — yellow `adivina-la-palabra`, green `frases-por-silaba`, blue `que-frase-dijo`, coral `ordena-la-frase`, purple `construye-la-frase`, pink `juego-libre`, aqua `habla-con-la-logopeda`. A new game needs its own pair.
- Level bar (`src/components/level-bar.tsx`) — shared by games and `PROGRESO`, see below.
- `data-game={slug}` scopes `--game` to a card; `data-game-page={slug}` (wrapper in `[slug]/page.tsx`) tints the whole page body while that game is open.
- Scene: different silhouette per game, drawn in code (`juegos/game-previews.tsx`, keyed by slug) — fanned word cards, syllable bubbles, a mouth beside sentence bubbles, numbered words climbing, a word wall with two words struck out, a mouth over letter keys, a hidden-line bubble beside a learner bubble and `?` badge. No face: a repeated face made the cards look alike. Scales down by container width. Decorative (`aria-hidden`). Every game in `GAMES` must have one (tested).
- No level or star stats on the card; progress lives in `/progreso`.
- Each game's screen renders under `/juegos/<slug>` via the `[slug]` route; the slug→component map is `src/app/(product)/juegos/[slug]/screens.ts`, `dynamicParams = false` so an unknown slug 404s.

## PROGRESO summary anatomy

- `src/app/(product)/progreso/page.tsx` (metadata `title: 'Progreso'`, `robots: { index: false, follow: true }`) renders `progress-cards.tsx` (`ProgressCards`); it is the shell's active `PROGRESO` destination.
- Header: `ScreenTitle` `Progreso` rendered uppercase and nothing else; no total counter or collectible wording.
- Empty state (`hasProgress` false): one short line under the title, `Todavía no has empezado ningún juego.`; no empty panel or extra link — each card's `Empezar` pill already links to its game.
- Six cards in `GAMES` order, one per `PROGRESS_GAMES` game (Habla con la logopeda is excluded): grid `min-w-0`, one column below `md`, two from `md`; each `<section data-game={slug}>` is `bg-(--game)`, full row height (`h-full`), compact, with a title, progress text + bar, settings line and bottom-aligned link (`Empezar` / `Continuar`) to `/juegos/<slug>`.
- Adivina card: bar text `Nivel n de 25` (n saved level, 25 when completed); value levels passed (0 at level 1, 25 when completed), max 25.
- Frases por sílaba card: text `s de 21 sonidos`; value completed sounds, max 21.
- Themed cards: text `t de 11 temas`, and if the last played theme is in progress append ` · <theme label>: nivel n de 10`; value completed themes × 10 plus passed levels of partial themes, max 110.
- Settings line: `Dificultad: Fácil|Media|Difícil · Velocidad: x1` (speed trimmed to at most two decimals); defaults shown when nothing saved; free play shows only `Velocidad: xN` and has no bar or level, plus `Sin niveles: juega cuando quieras.`
- `Reiniciar progreso` is a subtle text button, disabled with no progress or saved settings; clicking opens an on-page `role="alertdialog"` with `¿Borrar todo tu progreso y tus ajustes? No se puede deshacer.`, `Sí, borrar` and `Cancelar`; focus moves to `Cancelar`. Confirm calls `resetProgress`, removing only `localStorage` key `vilabia.progreso`.
- Light/dark tokens, no horizontal scroll, movement is `motion-safe` only.

## Level bar anatomy

- `src/components/level-bar.tsx` (`LevelBar`) is the one bar for every game and every `PROGRESO` card; props `label` (visible text), `value`, `max`, `name` (accessible game name).
- Layout: full column width, label above on the left, then a ~16px (`h-4`) continuous rounded bar with no numbers or dots inside; `0` shows an empty white track, full value fills it.
- Colour: white track in both themes, fill a saturated shade of `--game` (`oklch(from var(--game) 0.64 0.17 h)`), a faint hairline ring; never a dark track or a dark outline.
- Accessibility: track is `role="progressbar"` with `aria-label={name}`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and `aria-valuetext` equal to the visible `label`; values are clamped to `0..max`.
- Motion: width transitions about 500 ms and a brief shine crosses the fill only on increases after first paint; `prefers-reduced-motion` removes both; initial load appears directly at the saved value, never animating from 0, with no hydration mismatch.
- Mobile: full width inside `min-w-0` containers, wraps above the tip; never pushes answer cards off-screen or creates horizontal scroll.

## ¡Adivina la palabra! anatomy

Top to bottom inside the main column:

1. Title `¡ADIVINA LA PALABRA!`, uppercase, `--color-ink`, centered over the play column (stage and cards), not the whole main column: `juegos/shared/game-heading.tsx` adds a `lg:w-56` spacer matching the settings panel. Every game screen uses it, and `GameHeading` is `sr-only` below `md`: no room taken, but the `h1` stays for screen readers and mobile-first indexing.
2. A two-column row spanning the full main column — same width as every other screen, nothing here is capped narrower. Left column (`lg:flex-1`): the stage, then the card row. Right column: the settings panel, a fixed `lg:w-56`, not absolutely positioned — a normal flex sibling, so it can never overlap the stage. Both columns top-align. Below `lg` the row is `flex-col`: stage, then card row, then the full-width settings panel — the learner reaches the avatar and the cards before the panel.
3. Stage — `AvatarStage`: a 4:5 rounded card with the whole head (`PORTRAIT`), centred in the left column, holding the player. Width `STAGE_WIDTH` = `min(34rem, 58vh)`, on the wrapper around `Player`, so the stage with its answers fits a 1408×768 tablet and its controls sit on the card. Background is a `--color-stage`→`--color-stage-edge` radial wash (halo behind the face), hairline `--color-edge` border, soft shadow — a teal zone that the white cards below read against. No inner padding (`overflow-hidden` clips to the corners). See [avatar.md](avatar.md).
4. Play button — a translucent white circle with a `--color-brand` ring and a solid triangle, top-left with a margin from the stage's edge (`Player`, see above — same position on every screen). Toggles play/pause; clicking anywhere on the stage does the same. Fades out while playing, back in on pause or at the end. The first manual play arms autoplay: from then on each new round starts itself `AUTOPLAY_DELAY_MS` (1s) after it renders, unless the learner plays it first (`juegos/shared/round-player.tsx`, shared with the sentence games).
5. Settings panel — `CUSTOMIZAR MODELO`, `--color-edge` header band, `--color-panel` body, rounded, `lg:mt-6` to sit a little below the stage's own top edge on the two-column layout.
6. Card row — four word cards under the stage: a `grid`, two columns by default, four across from `xl` (only where the column is wide enough for the longest words). While the cards are still locked, a line above them reads "Para elegir una palabra, primero mira a la logopeda." (`role="status"`), gone once the word has been played (by the learner or by autoplay), and hidden below `md`.
7. `LevelBar` — full main-column width at the bottom: text `Nivel n de 25` above the bar; value levels passed (0 at level 1, 25 after passing 25), max 25. See Level bar anatomy.
8. `Tip` — full-width `--color-panel` hint card at the very bottom, telling the learner that the speaker button turns sound on as help.

### Settings panel controls

- `GÉNERO` — a select, avatar identity only. Disabled in the MVP: only `Mujer`.
- `VELOCIDAD` — a slider, current value shown as `x1.00` right-aligned in the label, legend `x0.5 (Lenta) -- x1.0 -- x2.0 (Rápida)`.
- `DIFICULTAD` — three tiles `Fácil` / `Media` / `Difícil` (group `aria-label="Dificultad"`, `aria-pressed`), each its own colour and a mouth that opens less the harder it gets. Same offsets as before: −5 / 0 / +5.
- Panel controls belong to the game: `VELOCIDAD` and `DIFICULTAD` save on every change per game in `vilabia.progreso` and restore on entry; the mute/sound state is never saved. `Juego libre` saves only speed. See [games.md](games.md).

### Word card

- White rounded card, drop shadow (`shadow-md`, `shadow-xl` and a small lift on hover), no border when untouched.
- Inside: a rounded tile panel filling the card, the word centered on it in uppercase. Each of the four cards takes a different light tile tint by position (`--color-tile`, then `--color-card-2/3/4`).
- Text only. The design's illustration sits above the word; there are no illustrations, so the word takes the whole panel. See [games.md](games.md).
- Correct: card and panel go `--color-correct`, border `--color-correct-edge`, label `--color-correct-ink` (`font-black`), a filled check badge on the top-right corner, and the card is lifted above its neighbours — `scale-[1.03]`, `ring-4 ring-correct-edge/30`, `shadow-xl`, `z-10`. Colour alone does not carry it: one idle tint is green-ish.
- Wrong: the `wrong` tokens, no badge. Derived — see the palette note.
- The card is the whole hit target, not the label.
- Locked until the word has played at least once this round — the learner's click or the autoplay both count: dimmed (`opacity-55`), `cursor-not-allowed`, not clickable. Once played, cards answer normally and show `cursor-pointer` on hover. Playing again is not required; re-rolling (Refresh) or a new round re-locks them.

### Refresh

- A refresh control re-rolls the four cards at the current level. It does not change the level and does not count as an answer.
- Placement is unspecified in the design. Nearest free corner of the card row.

## Picture board

- `juegos/shared/picture-board.tsx` (`PictureBoard`) — the ONE way to pick something inside a game: themes, syllable sounds, letters. Never a row of same-coloured pills.
- Tile: own colour, drawing, label; chosen tile has a `--color-ink` ring, check badge and slight tilt. Tile colours and their dark text are the same in light and dark.
- `density="pictures"` — large illustrated tiles, two per row from `lg`. `density="sounds"` — small mouth tiles, four per row from `lg`, two-row strip below `sm`.
- Mouth tiles (`juegos/shared/mouth-tile.tsx`): one colour per viseme, so two tiles of one colour look alike on the lips. Caption `Mismo color, boca parecida.`
- Place: `GameColumns` (`juegos/shared/game-columns.tsx`) — right column above the settings from `lg`, above the stage below that.

## Sentence game anatomy

Frases por sílaba, ¿Qué frase dijo?, Ordena la frase and Construye la frase share one frame (`juegos/shared/sentence-game.tsx`, `SentenceGameLayout`); stage, settings panel and two-column row are the word game's. Rules in [games.md](games.md).

1. Title, uppercase, centered over the play column (`GameHeading`, as in the word game), then ONE plain instruction line in `--color-ink-soft` ("Mira la boca de la logopeda y…"). Written for children: one action per sentence, no jargon. `GameHeading` (title and instruction) is `sr-only` below `md`.
2. Stage and settings panel as in ¡Adivina la palabra!, same lock line under the stage until the sentence has played; the lock line is hidden below `md`.
3. Choice games: four sentence cards stacked in one column at every width (`WordCard` `size="sentence"`: sentence case, `text-lg sm:text-xl`, wraps instead of shrinking). A long sentence never shares a row.
4. Answer line above the cards (`role="status"`): `¡Muy bien!` or "Casi. La frase con ✓ es la que dijo."; idle cards fade to `opacity-40` meanwhile.
5. Frases por sílaba only: the 21 sound groups as a `PictureBoard` (`density="sounds"`, label `Elige un sonido`): each tile is the mouth of the group's first sound (`groupSound`) over its short label.
6. Themed games (¿Qué frase dijo?, Ordena la frase, Construye la frase): `ThemePicker` (`juegos/shared/theme-picker.tsx`, a `PictureBoard` passed as `board` to `SentenceGameLayout`) — label `Elige un tema` over a board of illustrated tiles, one per theme plus a double-width `Frases largas`. Each tile has its own drawing and its own colour (`juegos/shared/theme-art.tsx`, same in light and dark; every theme must have one, tested). Chosen tile: `--color-ink` ring, check badge, slight tilt, `aria-pressed`. From `lg` the board sits beside the game, above the settings panel, two tiles per row; `sm`–`lg` six per row above the stage; below `sm` a sideways-scrolling strip that keeps the chosen tile in view. The chosen theme survives switching game (in memory only).
7. Themed games only, when the theme is not `Frases largas`: BELOW the game, between the `LevelBar` and the `Tip`, one alert box `SentenceModelNotice` (`juegos/shared/sentence-model-notice.tsx`, passed as `notice` to `SentenceGameLayout`). Nothing about the model sits between the theme picker and the stage. Box: thick left edge, icon, bold source of the round target (`Frase creada con IA` / `Frase preparada`), `role="status"` line with the copies in [games.md](games.md), `role="progressbar"` while downloading, `Reintentar` on failure, and the `Preparadas` / `Nuevas con IA` radio pills (≥44 px). Amber `--color-warn` with a warning icon when unsupported or failed; `--color-surface` with a `--color-brand` edge otherwise.
8. Ordena la frase and Construye la frase (one screen, `juegos/shared/word-order-game.tsx`, `WordOrderGame`, configured per game): under the stage a white slot tray (dashed `--color-panel` boxes for empty slots, filled slots `--color-brand`-bordered, confirmed ones `--color-correct` with a check), the score line, the word pile in the card tints (placed words leave the pile), then `Borrar` (white pill). No check button: the tray checks itself when its last slot fills. Chips are ≥56px tall for small fingers.
9. `LevelBar` full main-column width at the bottom: text `Frase k de 10` in the themed games (`Sonido n de 21 · Frase k de m` on Frases por sílaba). Value passed levels of the current theme (10 at finish) or recognised sentences of the current sound; rises on a correct answer immediately and holds on a miss. Then the `Tip`, then the sentence set's credit in small `--color-ink-soft` text — only on `Frases largas` (Alberto Abarca) and Frases por sílaba.
10. After the last entry the choice/word area becomes a `--color-correct` panel: check badge, "¡Lo has conseguido!", one line, `Otra ronda` in the themed games (`Volver a empezar` on Frases por sílaba); the new session keeps the theme and saved `DIFICULTAD`.

## Letra a letra anatomy

1. Themed-game columns (`GameColumns`): board `Elige un tema` (one tile per topic, drawings in `letra-a-letra/topic-art.tsx`), settings panel below.
2. Play column: `AvatarStage`, the hint slots (one box per letter), answer field + `Comprobar` + `Pista`, feedback line.
3. `LevelBar` at the bottom. Tile and page colour: `--game` for `letra-a-letra` in `globals.css`.

## Juego libre anatomy

1. Title `JUEGO LIBRE` via `GameHeading` (`sr-only` below `md`). No level bar, score or `DIFICULTAD`.
2. `GameColumns` as in the other games: play column left; right column the letter board, then `SettingsPanel` with `GÉNERO` (disabled) and `VELOCIDAD` only — `DIFICULTAD` is omitted; speed is saved per game and restored on entry.
3. `AvatarStage` in the play column, as in the themed games, with `Player` play/mute controls. No lock line. Sending empties the text field.
4. Below the stage: a form with the text field (`placeholder` and `aria-label` `Escribe una palabra o una frase`, `maxLength` 80) and a `Decir` pill; Enter submits.
5. `H` shows the `role="status"` line `La H es muda: la boca no se mueve.`; the mouth stays still.
6. `ALPHABET` (A–Z, Ñ, CH, LL, RR) as a `PictureBoard` of mouth tiles (title `Elige una letra`, group `aria-label="Alfabeto"`, buttons `Letra A`), each showing the mouth of the letter's first sound; the letter being shown stays marked. A letter click articulates at once and works while another clip plays; letters are always silent and never call `speechSynthesis`. Words and sentences speak, subject to the mute button.
7. `VELOCIDAD` works as in the other games; every letter clip uses its `ALPHABET` entry's sounds exactly and holds a vowel 2500 ms or 1500 ms × number of sounds, the same at any speed; typing `b`, `B` or `ch` gives the same clip as its button. See [games.md](games.md).

## Habla con la logopeda anatomy

1. Title `HABLA CON LA LOGOPEDA` via `GameHeading` (`sr-only` below `md`), on every state.
2. Start states, centered in a `--color-surface` card (`max-w-xl`): checking line `Comprobando tu equipo…`; incompatible heading `Este juego necesita un ordenador más potente`, plain body and `Ver otros juegos` pill to `/juegos`; compatible: one card with the therapist's face (smiling, static mouth) beside `¿Charlamos un rato?`, three numbered steps and one action. Model cached: it loads by itself on entry, `Preparando a la logopeda: N %` with a bar, then `Empezar`. Not cached: `Descargar` with `La primera vez se descargan 2,3 GB. Después ya no hace falta.`, nothing downloads before the click, then the same bar and `Empezar`. While loading (`warm-up.tsx`) the face silently says `WARM_UP_WORDS` one after another under the caption `Estoy diciendo <word>`. ; load failure `No se ha podido preparar a la logopeda.` + `Reintentar`.
3. Chat layout: two columns from `lg` (`minmax(0,32rem)` avatar left, conversation right, top-aligned); single column below `lg` with avatar first and conversation below. Avatar column: `AvatarStage`, `Player` controls with a replay arrow (`Repetir`) instead of the play icon, `VELOCIDAD` slider (0.5–2, default 1, not saved). `?` badge `h-16 w-16` at the stage bottom-right only when the latest line is a question (`role="img"`, `Es una pregunta`).
4. Conversation column: one `h-[max(36rem,72vh)]` `--color-panel` card with a 2px `--color-brand` border and a tinted header, the most prominent card on the screen (the help card is half transparent, no shadow), whose top lines up with the avatar: header with `A−` / `A+` round buttons (`aria-label` `Letra más pequeña` / `Letra más grande`, disabled at ends), scroll box, answer form. `thinking.tsx`: animated dots bubble inside the scroll box while generating, dots also in the avatar corner. Scroll box `flex-1 overflow-y-auto`, `role="log"`, `aria-label="Conversación"`, only newest line scrolls inside it. Two bubble styles only: therapist left (`--color-surface`, ring `--color-edge`, rounded-bl small), learner right (`--color-card-2`, ink text, rounded-br small).
5. Hidden therapist bubble: `Lee mis labios` + `Más fácil` (latest line only) + `Pista` pills (≥44 px). `Pista` replaces the buttons with the line. Action buttons carry an icon; topics do not. Answered learner bubble below it, right-aligned.
6. Below the scroll box: failure alert `La logopeda no ha podido responder.` + `Reintentar`; topics block only on the opening, inside the scroll box (`Elige un tema o escribe el tuyo`, six pills in order); answer form with `Escribe tu respuesta` field and `Enviar` pill (empty disabled). Text sizes 18/20/24/28/34 px scale bubbles, topics, `Pista` and the answer field, never the avatar; persisted in `localStorage` key `vilabia.conversacion.letra`.
7. Help card `Cómo funciona` (`help.tsx`) below avatar and chat, full width: six items, each with the same sign the game shows (`?`, replay, `Más fácil`, `Pista`, sound, `A− A+`). Keep it in step with the controls.
8. Finished panel replaces topics/form: `Entendiste N de M sin pista` and `Hablar de otra cosa` pill; every line visible in the conversation. See [games.md](games.md).
