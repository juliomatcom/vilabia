# Roadmap 5 — Square stage, themes, free game, generated sentences

> **Owner:** plan and decisions #opus, implementation #seek. A question the plan does not answer goes to #opus; never decide it.
> Run phases in order. After each phase: `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check`, update the named `wiki-llm/` pages, report to #opus, wait for review. Do not commit or push.
> `src/lib/domain/phrases/themes.json` is written and final (10 themes × 40). Do not edit it.

## Phase A — Square stage

- `src/components/face.tsx`: add optional prop `crop?: { x; y; size }`. Absent → today's `viewBox="0 0 400 440"`, unchanged. Present → `viewBox={`${x} ${y} ${size} ${size}`}`.
- `usePointer` maps the pointer with `VIEW_W`/`VIEW_H` and origin 0. Make it use the active viewBox (origin + size), or gaze is wrong when cropped.
- Export `CLOSE_UP = { x: 60, y: 108, size: 280 }` from `face.tsx`. Chosen by rendering: the chin stays in frame with the mouth fully open. Do not change the numbers.
- `round-player.tsx` `RoundStage`: stage is a square, centred: `mx-auto aspect-square w-full max-w-md`, no inner padding, `Face` gets `crop={CLOSE_UP}` and `className="h-full w-full"`. Keep gradient, border, rounding. `Player`'s buttons must sit on the square, not on the wide column: put the width cap on the wrapper around `Player`.
- `INICIO`, the catalogue previews and `/debug` keep the uncropped face.
- Tests: default viewBox unchanged; cropped viewBox is `60 108 280 280`.
- Wiki: `avatar.md`, `ui.md`.

## Phase B — Themes, no repeated sentences

Data (`src/lib/domain/phrases/`):

- `index.ts`: export `THEMES` (`id`, `label`, `sentences`) from `themes.json`.
- `phrases.json` typos: `Lola esta sola` → `está`; `Pepé chuta` → `Pepe chuta`; `llora y rie` → `ríe`; `sabía quien era` → `sabía quién era`.
- `phrases.json` `encuentraFrase`: keep only slides `frases_1` [1,2,3,5,6,7,12,15] and `frases_2` [1,2,3,6,8,9,10,13,22,24]. Delete the rest (unnatural alternatives).

Logic (`src/lib/application/games/frases/`), pure, `rng` injected:

- `deal.ts`: `dealSentences({ pool, recent, count, rng })` → `count` distinct sentences in random order. Prefer sentences not in `recent`; if too few remain, fill with the least recently seen. `recent` is ordered oldest → newest.
- `remember(recent, sentence, limit = 150)`: append, dedupe, keep the newest `limit`.
- A game session is 10 rounds from one theme, sorted by word count ascending after dealing, so it starts easy. The set is random, so the first sentence changes.
- `¿Qué frase dijo?`: target plus 3 other sentences of the SAME theme, drawn at random from the 8 closest in word count (length must not give the answer away).
- `Ordena`: sentences with ≥ 3 words. `Construye`: same, extras taken from the theme's other sentences through the existing `extrasFor`/`extraCountFor`; cap with `extraCountFor`.
- Extra picker choice `Frases largas`, last, in the three games: Alberto Abarca's material. `¿Qué frase dijo?` uses `FIND_SENTENCES` with its authored cards; `Ordena`/`Construye` use `ORDER_SENTENCES` + `FIND_SENTENCES` targets, deduped.
- Reject a distractor whose viseme sequence equals the target's (unanswerable).

Memory (`src/components/recent-sentences.ts`): one app-wide store shared by the three games, mirrored to `localStorage` key `vilabia.frases.vistas`, every access in try/catch. A sentence is remembered when its round is shown. Switching game must never show a recent sentence while unseen ones remain.

UI:

- Shared `ThemePicker` (pills, same look as today's `LengthPicker`), label `Elige un tema`, above the stage in the three games. It replaces `LengthPicker` and the level progression there. Keep the chosen theme when switching game (same store style, in memory only).
- Progress reads `Frase 3 de 10`. `FinishedPanel` button reads `Otra ronda` and deals a new session.
- `DIFICULTAD` and `VELOCIDAD` keep working: pass `progressOf(round, 10)` to `phraseExaggeration`.
- Keep the hydration pattern `useSeededGame`; read `localStorage` only after mount.
- Credit line only on `Frases largas` (Alberto) and `Frases por sílaba`. `FRASES POR SÍLABA` and `¡ADIVINA LA PALABRA!` are otherwise unchanged.
- Delete code the change leaves unused.
- Tests: dealing avoids `recent`; two consecutive games with the same theme share no sentence; four distinct options; no viseme-identical option; every `THEMES` sentence articulates.
- Wiki: `games.md`, `ui.md`, `index.md` status.

## Phase C — Juego libre

- `GAMES` entry, last: slug `juego-libre`, name `Juego libre`, tagline `Escribe lo que quieras o pulsa una letra y mira cómo se mueve la boca.`, plus `seo`. Add its screen and a catalogue preview.
- `src/lib/domain/timing`: pure `stretchSpeech(timeline, holdMs)` — scales the sounded entries so together they last `holdMs`, keeps lead-in and tail, re-times every entry. `ClipOptions` gets `holdMs?`; `articulate` applies it after `speed`, so a held vowel lasts the same at any speed. Thread it through `useArticulation`.
- `articulate` / `useArticulation`: optional `sounds?: readonly Phoneme[]` builds the clip from exactly those phonemes as one stressed syllable, bypassing `toPhonemes(text)`. Keep the array reference stable so `useMemo` does not rebuild on every render.
- `src/lib/application/games/libre/`: pure `toUtterance(text)`. Trim, case-insensitive:
  - lone vowel (also accented, `ü`) → that vowel, `holdMs: 2500`, silent.
  - lone `h` → `{ kind: 'mute' }`.
  - lone letter or digraph found in `ALPHABET` (accented vowels count as their plain vowel; `ñ` stays `ñ`) → clip with `sounds` = the entry's own sounds, `voiced: false`, `holdMs`: 2500 for a vowel, otherwise `1500 × number of sounds`. C, G, R, X, Y show both their mouths in order; no added vowel.
  - empty or nothing pronounceable → `{ kind: 'empty' }`.
  - anything else → the text, voiced.
- Screen: square stage; text field (`Escribe una palabra o una frase`, `maxLength` 80) with button `Decir`, Enter submits; below, `ALPHABET` as large letter buttons (≥ 48 px, `aria-label` `Letra A`). A click articulates at once and works while another clip plays.
- Letters are ALWAYS silent: no `speechSynthesis` call. Words and sentences speak, subject to the mute button.
- `H`: mouth stays still, message `La H es muda: la boca no se mueve.` (`role="status"`).
- Start playback after the new text is committed, with the timer pattern `useRoundPlayer` uses for autoplay.
- No rounds, score or `DIFICULTAD`. Keep `VELOCIDAD`.
- Tests: for every `ALPHABET` entry except `H`, the sounded timeline phonemes equal `entry.sounds` exactly (no added vowel) and the sounded time equals `holdMs` at speeds 0.5, 1 and 2; typing `b`, `B`, `ch` gives the same clip as the button; a letter click never calls the speaker; a word does.
- Wiki: `games.md`, `timing.md`, `ui.md`, `index.md`.

## Phase D — Tiny Aya proof on `/debug`

Goal: prove it runs in a real browser before any game depends on it. Ship nothing to learners in this phase.

- Dependency `@huggingface/transformers` pinned `4.3.2`. Imported ONLY inside a Web Worker, `new Worker(new URL('./…', import.meta.url), { type: 'module' })`. No product route's bundle may contain it.
- Model `onnx-community/tiny-aya-water-ONNX`, `revision: 'e1109b664b476b709d13bf40dc105efb147caa09'`, `dtype: 'q4f16'`, `device: 'webgpu'`. Download 2.33 GB, cached by the library.
- `src/lib/application/games/frases/generate.ts`, pure: `promptFor(theme, examples, avoid)` and `acceptGenerated(raw, { seen })`.
  - Prompt: Spanish of Spain, 10 everyday sentences of 3–7 words, one per line, with 5 random `THEMES` sentences of that theme as examples.
  - Accept: strip numbering, bullets, quotes and `**`; keep 3–8 words; Spanish letters and punctuation only; reject duplicates, seen sentences, viseme-identical ones, and lines ending in `:`.
- `/debug` panel: theme select, start button, download percentage, seconds to load, seconds to generate, raw lines, accepted lines, and the error text if it fails.
- Tests cover `generate.ts` only; never download the model in tests.
- **Gate:** the user runs it in a desktop browser on `http://localhost:3000/debug` (WebGPU needs localhost or https). Go on only if ≥ 8 of 10 sentences read natural and the tab survives. Otherwise stop: recorded sentences are already live.

## Phase E — Generated sentences in the games

> The user tests in the game itself. The gate (≥ 8 of 10 sentences natural, the tab survives) now sits before PUBLISHING, not before building.

Scope: `¿Qué frase dijo?`, `Ordena la frase`, `Construye la frase`. No other game uses the model, so no other game mentions it. `Frases largas` is always prepared: hide the selector and the tag there.

### Selector and notes (always visible in the three games)

- Segmented control under `ThemePicker`, label `Frases`, two options: `Preparadas` · `Nuevas con IA`. Real radio group, keyboard usable, ≥ 44 px.
- Default `Nuevas con IA` when the device qualifies, else `Preparadas`. The learner's choice persists in `localStorage` key `vilabia.frases.modo` (try/catch) and is shared by the three games.
- `Preparadas` terminates the worker and any download at once, and no generated sentence is dealt from then on. Going back to `Nuevas con IA` restarts; finished files come from the cache.
- One status line under the selector, `role="status"`, always saying what is in use:
  - checking: `Comprobando si tu equipo puede crear frases nuevas…`
  - unsupported (option disabled): `Este equipo no puede crear frases nuevas. Estás jugando con las preparadas.`
  - downloading, with a progress bar: `Descargando la IA: 34 %. Solo la primera vez (2,3 GB). Mientras tanto, juegas con las frases preparadas.`
  - generating, none ready: `La IA está creando frases. Mientras tanto, juegas con las preparadas.`
  - ready: `La IA está creando frases nuevas para ti. Puede equivocarse.`
  - chosen `Preparadas`: `Estás jugando con las frases preparadas.`
  - failed: `No se han podido crear frases nuevas. Estás jugando con las preparadas.` plus button `Reintentar`. `console.error` the real cause.
- Tag on every round, above the stage: `Frase creada con IA` (with an icon) or `Frase preparada`. It describes the TARGET of the round on screen. Never put it on the option cards: it would give the answer away.

### Engine

- Move worker, protocol and factory out of `src/app/debug/` to `src/components/sentence-model/`; `/debug` and the games share them. Transformers.js stays imported only in the worker; the worker starts lazily. Re-prove with `pnpm build` that no product page loads the library before the worker starts.
- Qualifies only if ALL hold: `navigator.gpu` gives an adapter with `shader-f16`; not a phone or tablet; `connection.saveData` not on; `deviceMemory` absent or ≥ 8; `storage.estimate()` leaves ≥ 5 GB, or the model is already cached. Pure `qualifies(facts)` in `src/lib/application/`, tested; the browser reads live in the component layer.
- Starts by itself on opening one of the three games in `Nuevas con IA`. Never on `INICIO`, the catalogue or other games.
- One app-wide store for mode, status, percentage and the ready sentences per theme. Survives changing game and theme. Changing theme generates for the new one.
- Generate in batches of 10 with `promptFor`, 5 random examples, `avoid` = the last 10 generated; filter with `acceptGenerated`, `seen` = theme sentences + recent store + already generated. Keep ≥ 10 unplayed ready per theme. After 3 batches in a row with none accepted, stop until the next round and stay on the ready or prepared ones.
- Dealing: pure `withGenerated(rounds, fromIndex, fresh)` replaces the UPCOMING rounds of the session, never the one on screen; a new session deals generated first, prepared to fill. A round carries `source: 'ai' | 'prepared'`. A generated sentence is never dealt twice.
- Distractors: from the theme's prepared and generated sentences together, so the target cannot be told by style. `Ordena`/`Construye` need ≥ 3 words, as today.
- Tests use a fake worker: prepared before ready; generated after; switching to `Preparadas` terminates the worker and deals none; failure falls back; tag matches the source; unsupported disables the option; mode survives switching game.
- `CRÉDITOS`: credit Tiny Aya (Cohere Labs, CC BY-NC 4.0). `architecture.md`: the model is non-commercial only, and the download contacts Hugging Face.
- Wiki: `architecture.md`, `games.md`, `ui.md`, `conventions.md`, `index.md`.
