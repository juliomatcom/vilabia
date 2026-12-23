# Games

> **Maintenance Invariant:** One section per game. Shared contract first, then the games. No pipeline internals — those live in [architecture.md](architecture.md). Update in the SAME commit as any new game or any change to a round loop.
> **Answers:** What games exist, which is the MVP, what does a game get from the pipeline and what does it own?
> **Design reference:** `.local/vilabia-design.jpeg` (untracked, `.local` is gitignored). Screen anatomy, shell and theme live in [ui.md](ui.md); this page holds rules only.

## Catalogue

| Game                  | Slug                    | Status            | Shape                                                                                                    |
| :-------------------- | :---------------------- | :---------------- | :------------------------------------------------------------------------------------------------------- |
| ¡Adivina la palabra!  | `adivina-la-palabra`    | MVP, built        | Forced choice: avatar articulates a word, learner picks one of four.                                     |
| Letra a letra         | `letra-a-letra`         | Built             | Open recall: read one themed word, type it whole; each hint uncovers a letter.                           |
| Frases por sílaba     | `frases-por-silaba`     | Built             | Forced choice inside one sound group: pick the sentence said.                                            |
| ¿Qué frase dijo?      | `que-frase-dijo`        | Built             | Forced choice: pick the sentence said among four of one theme.                                           |
| Ordena la frase       | `ordena-la-frase`       | Built             | Arrange the shuffled words of the sentence said, in order.                                               |
| Construye la frase    | `construye-la-frase`    | Built             | As Ordena, with look-alike extra words in the pile to leave out.                                         |
| Juego libre           | `juego-libre`           | Built             | Free play: type a word or sentence, or tap a letter, and watch.                                          |
| Habla con la logopeda | `habla-con-la-logopeda` | Built             | AI conversation: avatar asks or comments, learner lipreads and types answers; Pista and adaptive length. |
| —                     | —                       | Not yet specified | More games planned. Add a row before adding a section.                                                   |

- `src/lib/application/games/index.ts` — `GAMES`, the single source for each game's slug, display name, card tagline and SEO title/description. `gameBySlug` resolves one. Never hardcode a game's metadata in a route; read it from here.
- `/juegos` is a portal listing `GAMES`; each game plays at `/juegos/<slug>`, its screen registered in `src/app/(product)/juegos/[slug]/screens.ts`. Only built games are listed. See [ui.md](ui.md).

## Shared contract

- The pipeline supplies: viseme sequence, timing, avatar player, dialect setting, word bank. See [architecture.md](architecture.md).
- A game owns: round rules, scoring, distractor policy, level progression, and its own screens under `JUEGOS`.
- Prohibit a game re-implementing G2P or viseme mapping. A game that needs new phonetic behaviour changes the pipeline, not itself.
- Settings split: global (dialect, avatar) in `AJUSTES`; per-game persisted speed and difficulty exposed by the game.
- `PROGRESO` is one local summary of every game's persisted progress and per-game settings.

## Progress

- Pure model and actions in `src/lib/application/progress/index.ts`; `src/components/progress.ts` is the app-wide store (`useSyncExternalStore`, `localStorage` key `vilabia.progreso`, `version: 1`, `try`/`catch`, empty server snapshot, cross-tab `storage` listener, actions `recordAdivina`, `recordPalabra`, `recordSilabaOpened`, `recordSilabaCompleted`, `recordTema`, `recordVelocidad`, `recordDificultad`, `resetProgress`).
- Shape: `adivina { level: 1..25, completed }`, `palabras { temas: topic → { level: 1..words, completed }, ultimo }`, `silabas { completed: syllableKey[], current: syllableKey | null }`, `temas: { que-frase-dijo | ordena-la-frase | construye-la-frase → 10 THEMES + frases-largas → { level: 1..10, completed } }`, `ultimoTema` per themed game, and `ajustes` per game.
- Settings shape: `velocidad` 0.5–2.0 (default 1) and `dificultad` −5 / 0 / +5 (default 0) for each game; `juego-libre` has only `velocidad`. Saved on every change without a button, restored on entry, validated on read (invalid/out-of-range fields fall back to defaults), and deleted with `resetProgress`; sound/mute is not saved.
- Validation normalizes to the full shape: corrupt JSON or wrong/missing version is empty progress; invalid or out-of-range individual fields fall back to defaults; never throws. Sound identity is `syllables.join('·')`, never the array index.
- Only a correct answer records progress; a wrong answer, initial seed, theme change, model retry or model failure never changes or lowers it. `ultimoTema` updates only on a correct themed answer. Saved progress is read after mount (`useProgress` before `useSeededGame`).
- Resume: each game seeds from its saved level/sound and settings when opened. Adivina holds the level on a miss, advances on a correct answer and stores `{ level: 25, completed: true }` after passing level 25. Frases por sílaba stores the last opened sound and each completed sound group. Themed games resume at the saved level for that game and theme, dealing fresh sentences (`level` option in `createQueFrase`/`createOrdena`); a correct level 10 stores `{ level: 1, completed: true }`, and `completed` is never lost. AI-generated sentences count the same as prepared ones.
- Level bars: Adivina measures levels passed of 25 (`Nivel n de 25`); Frases por sílaba measures recognised sentences of the current sound (`Sonido n de 21 · Frase k de m`); each themed game measures passed levels of the current theme of 10 (`Frase k de 10`, 100% when finished). A correct answer raises the bar immediately, a wrong one does not lower it, and a new session/theme restores its saved start. Letra a letra measures words written of the current topic (`Palabra k de n · tema`). Juego libre has no bar.
- `PROGRESO` cards measure differently from in-game bars: Adivina levels passed of 25; Letra a letra completed topics of 15 (bar max = every word of every topic); Frases por sílaba completed sounds of 21; themed games completed themes of 11 (bar max 110, adding 10 per completed theme plus passed levels of partial themes; text adds the last played partial theme `label: nivel n de 10`).
- Juego libre stores no progress, only its speed setting. `resetProgress` removes only `vilabia.progreso`.

## ¡Adivina la palabra! — MVP

### Why this one first

- It is the evaluation harness for the model. Forced choice over viseme-confusable sets produces a per-viseme confusion matrix from ordinary play.
- Success signal: learners separate what the mouth genuinely distinguishes (`/t/` from the bilabials) and fail at chance on what it cannot (`/m/` vs `/p/` vs `/b/`). A model that beats chance on a same-viseme set is rendering something that is not there.
- Cheapest game to build: no free-text input, no scoring model, four buttons.

### Round loop

1. Prompt `¡ADIVINA LA PALABRA!`; a target word and three distractors are drawn for the current level.
2. The avatar articulates the target. Replay on demand via the play button. The first round waits for that click ("primero mira a la logopeda"); once the learner has played one round, every later round starts itself ~1s after it appears (a manual play inside that window cancels the autoplay).
3. Learner answers by picking one of four illustrated cards. The cards are locked until the target has been played — by the learner or by autoplay — at least once this round; no guessing before watching.
4. Correct card is marked; the round is scored and the level curve advances.
5. Refresh re-draws four new words at the same level. It abandons the round: no score, no level change.

### Distractors

- The four cards are a viseme-confusable set, not random words. `MALA` `TALA` `PALA` `BALA`.
- `/m/ /p/ /b/` share one bilabial viseme — indistinguishable on the lips by construction. `/t/` is coronal and visibly different, so `TALA` is the easier out.
- Selection is a consumer of the viseme mapping: group the word bank by viseme sequence, pick same-class words for hard rounds, cross-class for easy ones. Difficulty is therefore viseme distance, and the floor at maximum difficulty is chance.

### Levels

- Twenty-five levels. A learner starts at level 1.
- The level is the single progression axis. It moves two things at once: which words can be drawn, and how they are articulated.
- Word axis — the four cards are always within one viseme of each other in length, and the viseme distance between them shrinks as the level rises. Level 1 pairs antagonistic viseme groups; level 25 draws inside one viseme row: `morro / foto / modo / mono`, every pair within one viseme.
- Length is deliberately held constant across the four cards. Levenshtein distance grows with a length difference, so an unconstrained draw serves the farthest words, which are simply the longest ones — the learner then picks by card width without reading a single mouth. Prohibit a draw that lets word length separate the target.
- Articulation axis — the exaggeration factor falls, so the mouth moves from clinical demonstration towards natural speech. Speed is NOT on this axis: every round starts at x1.0, natural pace. See [avatar.md](avatar.md).
- Levels 1–24 guarantee at least one visible cue separating the target from every distractor. Hard, never impossible.
- Level 25 is the only level allowed to draw pure homophenes. Its floor is chance, and that is the point — it is the ceiling of lipreading itself.
- Prohibit a level whose set is unreadable by construction below 25. A learner who cannot possibly see the difference reads the round as broken, not as hard.
- Decided for the MVP: a correct answer advances the level by one; a wrong answer holds it. A level cannot be lost. The saved level resumes the next visit; passing level 25 marks the game completed for the progress summary. Simplest rule that satisfies the guarantees above — revisit if playtesting says otherwise.
- `src/lib/application/games/adivina/level.ts` — `levelExaggeration(level)` maps level to the exaggeration factor on a straight line from clinical (level 1) to natural (level 25); `levelConfusion(level)` maps it to the share of the target's visemes a distractor should differ in, 0.9 at level 1 down to 0.05 at level 25.
- The band applies to EVERY PAIR of the four cards, not just target-to-distractor. A set whose distractors are each close to the target but far from each other has an odd one out, and a learner who spots it has cut the round from four cards to three without reading a mouth. `drawRound` grows the set one card at a time, admitting a candidate only if it is in band with every card already chosen.
- `src/lib/application/games/adivina/round.ts` — `drawRound(bank, { level, difficultyOffset, rng, avoidTarget })` implements the word axis. Per draw: keep bank words within one viseme of the target's length, score each by `visemeDistance` (see [visemes.md](visemes.md)), keep those whose distance is within 1 of `levelConfusion(level) × target length` — the raw distance the level is asking for — then grow the quad pairwise, picking each card at random from the sixteen best-ranked still in band. The same target yields a different set each time.
- The target is drawn by rejection sampling, not uniformly: `drawRound` retries up to twenty-four random targets until one anchors a full quad, then falls back to its three nearest. This is what makes a high level bite — a word with no mutually confusable trio behind it cannot honour level 25, so it is passed over rather than served with whatever happened to be nearest.
- ~13ms per top-level draw, the cost of the retries. It runs off the render path (a redraw is already behind a 1.4s answer delay), so it buys difficulty rather than paying for it.
- `avoidTarget` keeps the immediately preceding round from repeating.

### Word bank

- `src/lib/domain/words/words.json` — the spelling list, plain JSON so it can be edited without touching TypeScript, alphabetical because grouping is derived and the file order carries no meaning. `src/lib/domain/words/index.ts` re-exports it as `WORDS`, adds `sequenceOf(word)` (peninsular, distinción), and exports `BANK` — every word paired with its viseme sequence, computed once at module load. `drawRound` takes `BANK`, never the raw strings: re-running G2P over the bank on every draw costs ~15ms, precomputing costs that once.
- ~2081 words. Large enough that a level rarely repeats a set, and dense enough that ~1000 of them have three or more look-alikes at viseme distance ≤ 1 — the supply the top levels draw on. 414 words have at least one exact homophene.
- Minimal pairs (distinción, one phoneme swapped, same length): 1,380 pairs over 749 words; 224 are homophene pairs. 163 words sit in a frame with four distinct visemes in the swapped slot (`_ala`: `bala cala gala mala pala sala tala`) — the visible-contrast paradigms.
- No two words sound the same under distinción, stress included (`words.test.ts`). `ala`/`hala`, `hola`/`ola`, `valla`/`vaya` were such pairs: the voice says both identically, so no card is the answer. `carne`/`carné` differ in stress and stay. Under seseo `casa`/`caza`, `tasa`/`taza` and seven more pairs collide; the game plays distinción only.
- Foreign spellings the Spanish g2p mis-articulates (`short`, `surf`, `hockey`) stay out. Candidates left for the native reviewer: conjugated or rare forms (`besa`, `pesa`, `mima`, `rala`, `romo`, `riza`).
- High levels skew short by construction, not by rule: near-homophenous quadruples exist mostly among 3–5 viseme words. Growing the bank raises the top levels' ceiling; adding long words does not.
- Cards are text only. No illustrations — decided, not deferred work blocking the bank.
- Nothing but phonetics constrains the vocabulary, so the bank grows as far as the viseme groups allow. Words need only be Spanish and known to the learner.
- Grouping is derived, never authored: the bank stores words, the viseme mapping groups them. Prohibit hand-written distractor lists.
- Current list is a first pass by the agent, not yet native-speaker reviewed. Treat it as provisional until Julio reviews it.

### Settings

- `GÉNERO` — avatar identity. Must not change the viseme sequence, only its rendering. Disabled in the MVP: only `Mujer` exists, no second avatar rendering yet, so the select is shown disabled.
- `VELOCIDAD` — x0.5 to x2.0. Scales the timing stage; does not re-run G2P. Saved per game in `vilabia.progreso`, restored on entry and used as the start speed of every round; the learner can still drag it for the round.
- `DIFICULTAD` — Fácil / Media / Difícil, three tiles worth ±5 levels (±2 of the old ten, kept proportional to the level count so the three positions still feel distinct). An offset on the level, not a second scale: it nudges the drawn set easier or harder around the level's baseline. Saved per game with `VELOCIDAD`, restored on entry. The level remains what progresses. Applies to the next round drawn, not the one on screen.
- Fácil pairs visually antagonistic groups: `BILABIAL` against `VELAR`, `bala` / `cala`. Extreme visual difference, suitable for children.
- Difícil pairs inside one viseme row: `mata` / `pata` / `bata`.
- Prohibit `DIFICULTAD` from pushing a sub-25 level onto pure homophenes. The level 25 exemption is not transferable — `drawRound` clamps the offset level to 1–25 before deciding whether homophenes are allowed.
- `DIFICULTAD` also gates the voice: audible at Fácil and Media, silent at Difícil (`offset >= DIFFICULTY_RANGE.hardest` → `voice.enabled: false`). A fade was the intent but Chrome renders any fractional utterance volume as silence, so it is on/off, not a dial. Audio is a permanent affordance up to Media; at Difícil the mouth carries the round. No second voice-only control; the player's mute is the only manual switch.

## Letra a letra

- Topics: `src/lib/domain/words/topics.json` — `{ id, label, words }`: Países, Capitales, Frutas, Animales, Días de la semana, Números, Meses, Colores, Comida, El cuerpo, Ropa, La casa, Familia, Profesiones, Transportes. `topics.ts` exports `TOPICS` with each topic's session `size`.
- Números is drawn, not listed: `spellNumber` (`numbers.ts`) spells 0–1000; a session is ten random distinct numbers, three from 0–20, three from 21–99, four from 100–1000, in that order. A new draw on every entry, resuming at the saved position. The answer may be words or figures.
- Word order inside a listed topic is the difficulty curve: authored easiest first, never shuffled. Agent-drafted, not yet reviewed by the speech therapist.
- Rules: `src/lib/application/games/letras/index.ts` — `createRound`, `hint`, `submit`, `advance`, `slotsOf`, `isRight`.
- Round: the avatar says one word; no options. The learner types it whole; `Comprobar` or Enter checks.
- `isRight` ignores capitals, accents and punctuation; `ñ` stays distinct.
- `Pista` uncovers one more letter from the left. No slots before the first hint; a space between two words is a gap that costs no hint; disabled once every letter shows.
- Wrong: same word, `No es esa. Mírala otra vez.`, the field keeps the text selected. Right: `¡Muy bien!`, the next word after 1.8 s with an empty field.
- Field, `Comprobar` and `Pista` are disabled until the word has been played once.
- Last word of a topic → finished panel; `Volver a empezar` restarts the topic.
- Same shell as the sentence games (`useRoundPlayer`, `RoundStage`); `VELOCIDAD`, `DIFICULTAD` and exaggeration along the topic (`phraseExaggeration`) as there.
- Resumes the last topic answered (`palabras.ultimo`) at its saved word; a topic picked but never answered is not saved.

## Sentence games — shared rules

Four follow-ups to ¡Adivina la palabra! for the same learners. Three are themed games over `THEMES`: ¿Qué frase dijo?, Ordena la frase and Construye la frase. Frases por sílaba stays its own authored syllable-group game.

- Watch-and-respond only. No speech input; no mic pill on these screens.
- Sentences go through `articulate` unchanged: one g2p pass per word, every word keeps its own lexical stress (function words included), no cross-word linking — pipeline stage 3 is still OPEN. Decided for the MVP; revisit if the speech therapist flags a sentence.
- Same shell as the word game: `Player` + `Face`, voice off by default, app-wide mute toggle, replay on demand, answers locked until the sentence has been played once, autoplay ~1s into every round after the learner's first manual play. `src/app/(product)/juegos/shared/round-player.tsx` (`useRoundPlayer`, `RoundStage`, `useSeededGame`) is that shell; ¡Adivina la palabra! renders it too. Never fork it per game.
- `VELOCIDAD` and `DIFICULTAD` as in the word game: saved per game, restored on entry, and used at the start of each round; `DIFICULTAD` shifts exaggeration by the same ±5 level offset and silences the voice at Difícil (`voiceAllowed`).
- Exaggeration — `phraseExaggeration(progressOf(round, 10), offset)` lays each themed session's 0-indexed round onto `levelExaggeration`'s 1–25 line.
- Feedback for children: `¡Muy bien!` on a right answer; on a miss the right card carries ✓, the wrong one goes red and the others fade (`WordCard` `dimmed`), so nothing else reads as green.
- Credits show only on `Frases largas` (Alberto Abarca) and on Frases por sílaba (Cristina Vega and Goretti Rodríguez); the ten `THEMES` sessions carry no credit line.
- Rules are pure, in `src/lib/application/games/frases/` (`shared.ts`, `deal.ts`, `que-frase.ts`, `ordena.ts`, `construye.ts`), tested there.

### Themes and sessions

- `src/lib/domain/phrases/themes.json` — ten themes × forty sentences: `{ id, label, sentences }`. `index.ts` re-exports `THEMES`. Written final; edit only with the user's decision.
- Sentence session: ten rounds from one theme. `dealSentences({ pool, recent, count, rng })` deals distinct sentences in random order, preferring sentences not in `recent`; when unseen ones run short, fills with the least recently seen (`recent` is oldest → newest). `dealSession` then sorts the dealt rounds by word count ascending, so the session starts easy and the random set changes the first sentence.
- `remember(recent, sentence, limit = 150)` appends, dedupes and keeps the newest `limit`.
- `src/components/recent-sentences.ts` — one app-wide store shared by the three themed games, mirrored to `localStorage` key `vilabia.frases.vistas`, every storage access in `try`/`catch`. A sentence is remembered when its round is shown (`rememberSentence`); switching game avoids every recent sentence while unseen ones remain.
- `src/app/(product)/juegos/shared/theme-picker.tsx` — shared `ThemePicker` board of illustrated tiles in all three themed games (layout in [ui.md](ui.md)), label `Elige un tema`: tiles for the ten `THEMES` labels plus `Frases largas` last. A game opens on the theme picked in it this visit, else the one its saved progress stopped at (`ultimoTema`), else the last theme picked in another game. A pick alone is not persisted; a correct answer is. It replaces the old syllable/word-count pickers and level progression selectors in these three games; progression itself is persisted per theme by the progress store.
- `Frases largas` — Alberto Abarca's material: ¿Qué frase dijo? plays `FIND_SENTENCES` with each slide's authored cards; Ordena and Construye play `ORDER_SENTENCES` + `FIND_SENTENCES` targets, deduped.
- Progress bar reads `Frase k de 10`, measures passed levels of the current theme, and rises immediately on a correct answer; the last correct answer finishes at 100%. The last round's `FinishedPanel` button reads `Otra ronda` and deals a new session. Frases por sílaba keeps `Volver a empezar`.
- `VELOCIDAD` and `DIFICULTAD` still apply and persist per game; `useSeededGame` seeds after mount and `localStorage` progress/settings are read only after mount.
- No distractor editing by rule: theme distractors are sentences of the same theme; reject any whose viseme sequence equals the target's (unanswerable).

### Phrase data

- `src/lib/domain/phrases/phrases.json` — authored syllable groups, kept `encuentraFrase` slides and `ordena` sentences; typos corrected (`está`, `Pepe`, `ríe`, `quién`). `encuentraFrase` keeps `frases_1` slides `[1,2,3,5,6,7,12,15]` and `frases_2` slides `[1,2,3,6,8,9,10,13,22,24]`; the rest are deleted.
- `src/lib/domain/phrases/index.ts` — `SYLLABLE_GROUPS`, `FIND_SENTENCES` (both decks flattened, `frases_1` first, tagged with `deck`), `ORDER_SENTENCES`, `THEMES`, `PHRASE_CREDITS`.
- `phrases.test.ts` — no empty entry, no duplicate sentence within a card set, every `encuentraFrase` target among its four cards, `THEMES` shape. `src/lib/application/games/frases/articulates.test.ts` — every authored and every `THEMES` sentence articulates.

## Frases por sílaba — gentle on-ramp

- Source: `porSilaba`. A group is one consonant sound (`ba · bo · be · bu · bi`) and its sentences.
- Round: the avatar articulates one sentence of the group; the learner picks it among up to four of the group's sentences (target plus three others at random; a smaller group shows them all).
- A correct answer retires the sentence; a wrong one sends it to the back of the group. The group passes once every sentence has been recognised; then the next group in document order.
- Every group is also its own entry point: a tile on the sound board (`groupShortLabels` — each group's first syllable not already shown by an earlier one, so the two `ja` groups read `ja` and `gi`).
- Progress stores completed groups and the last opened group by syllable key; reopening resumes that group.
- Progress bar reads `Sonido n de 21 · Frase k de m` and measures recognised sentences of the current sound.

## ¿Qué frase dijo? — recognition

- Source: one chosen theme from `THEMES`, or `Frases largas` = `FIND_SENTENCES` (the kept slides, 8 from `frases_1` and 10 from `frases_2`) with each slide's authored cards.
- Session: ten rounds from the theme sorted by word count. Each round articulates `target`; the learner picks it among four cards: `target` plus three other sentences of the same theme drawn at random from the eight closest in word count, rejecting any viseme-identical distractor. `Frases largas` uses the slide's authored four cards.
- Wrong answer: the same sentence again, reshuffled, after a longer pause (2.8s) so the learner reads the ✓ card.
- Progress reads `Frase k de 10`; the last correct answer finishes the session.

## Ordena la frase — recognition and memory

- Source: the chosen theme's sentences of three words or more; `Frases largas` is `ORDER_SENTENCES` + `FIND_SENTENCES` targets, deduped. No level list and no word-count picker: a session is ten dealt rounds sorted by word count ascending.
- Words are split on spaces, punctuation stripped, every word lowercased (`tokenize`) — a capital singles a chip out, whether the first word or a name (`Lola`). The solved sentence is then shown as authored.
- The chips are shown in an order that never equals the answer (`shuffleTokens`: random shuffles, then a guaranteed swap of two different words).
- Tap a chip to put it in the next empty slot; tap a placed word to send it back. `Borrar` empties every slot not yet confirmed. Replay the avatar at any time.
- No check button: placing the word that fills the last slot checks the sentence (`placeAndCheck`). The check scores words in the right place, matching by text so a repeated word (`de … de`) counts in either of its places. All right passes the round and advances; otherwise the right words lock green and the wrong ones return to the pile, with `n de m palabras en su sitio`.
- Progress reads `Frase k de 10`.

## Construye la frase — recognition, memory and discrimination

- Ordena la frase with extra words in the pile that are not in the sentence: the learner picks only the words said and orders them. Same rules and screen as Ordena (`WordOrderGame`, `construye.ts`).
- Source: the chosen theme's sentences of three words or more, ten per session sorted by word count; `Frases largas` is `ORDER_SENTENCES` + `FIND_SENTENCES` targets, deduped.
- Extras are words of the theme's other sentences, never written by rule (`extrasFor`). A word the sentence has is never an extra.
- Extras dealt per round grow with length (`extraCountFor`): 2 up to four words, 3 up to six, 4 from seven — capped by the pool and by `extraCountFor`. Drawn at random each round, dropped among the shuffled words (`dealPile`), which still never read in order.
- One slot per sentence word. An extra placed in a slot is wrong at the check and goes back to the pile; the round passes with only the sentence's words, in order.
- Progress reads `Frase k de 10`; the last round's `FinishedPanel` button reads `Otra ronda` and deals a new session.

## Generated sentences with Tiny Aya

- Scope: ¿Qué frase dijo?, Ordena la frase and Construye la frase only. No other game mentions the model. `Frases largas` is always prepared: its selector, status line and tag are hidden.
- Selector: in the alert box below the game, a real radio group labelled `Frases` with `Preparadas` and `Nuevas con IA` (≥44 px, keyboard usable). Default `Nuevas con IA` when the device qualifies, else `Preparadas`; the learner's choice persists in `localStorage` key `vilabia.frases.modo` (try/catch) and is shared by the three games.
- Status line in the same box (`role="status"`): `Comprobando si tu equipo puede crear frases nuevas…` · unsupported (option disabled) `Este equipo no puede crear frases nuevas. Estás jugando con las preparadas.` · downloading with a progress bar `Descargando la IA: N %. Solo la primera vez (2,3 GB). Mientras tanto, juegas con las frases preparadas.` (files already cached: `Preparando la IA: N %. Mientras tanto, …`) · generating none ready `La IA está creando frases. Mientras tanto, juegas con las preparadas.` · ready `La IA está creando frases nuevas para ti. Puede equivocarse.` · chosen prepared `Estás jugando con las frases preparadas.` · failed `No se han podido crear frases nuevas. Seguimos con las que ya tenemos.` plus `Reintentar`.
- Round source, heading of the same box, describing the round TARGET only: `Frase creada con IA` or `Frase preparada`. Never on option cards or distractors.
- Qualification: pure `qualifies(facts)` in `src/lib/application/games/frases/qualify.ts`; browser facts read live in `src/components/sentence-model/device.ts`. All must hold: WebGPU adapter with `shader-f16`; not a phone or tablet; `connection.saveData` off; `deviceMemory` absent or ≥ 8 GB; `storage.estimate()` leaves ≥ 5 GB free, or the model is already cached.
- Engine: worker, protocol, factory, device and app-wide store live in `src/components/sentence-model/`; `/debug` and the three games share them. Transformers.js (`@huggingface/transformers` pinned `4.3.2`) stays imported only in the worker; the worker starts lazily on opening one of the three games in `Nuevas con IA`, never on `INICIO`, the catalogue or other games.
- One app-wide store holds mode, status, overall percentage and ready/generated sentences per theme; survives changing game and theme. Changing theme generates for the new one. `Preparadas` terminates the worker and any download at once, clears generated sentences and deals none from then on; going back to `Nuevas con IA` restarts and finished model files come from the cache.
- Generation: batches of 10 with `promptFor` (5 random theme examples, `avoid` = last 10 generated) filtered by `acceptGenerated` with `seen` = theme sentences + recent store + already generated. Keep ≥ 10 unplayed ready per theme. After 3 batches in a row with none accepted, stop until the next round and stay on ready or prepared sentences.
- Dealing: pure `withGenerated(rounds, fromIndex, fresh)` replaces upcoming rounds, never the one on screen; a new session deals generated first and prepared to fill. Every round carries `source: 'ai' | 'prepared'`. A generated sentence is never dealt twice.
- Distractors for ¿Qué frase dijo?, Ordena and Construye come from the theme's prepared and generated sentences together; Ordena/Construye still need ≥ 3 words. Failure falls back to prepared sentences.
- A model failure never touches the session in play: dealt AI sentences stay, progress stays. Only choosing `Preparadas` restarts a session that holds AI rounds.
- Debug log: English, browser console, prefix `[vilabia:ai]` — device check with every failed requirement (`blockers(facts)` in `qualify.ts`) and the raw facts, worker start, model load time, each batch with raw output and accepted lines, failures with their phase and cause.
- Virtual machines whose virtual GPU offers OpenGL only (virtio `virgl`, no Vulkan) expose `navigator.gpu` but no adapter: unsupported. `http://<ip>` is not a secure context and has no WebGPU; use `localhost` or HTTPS.
- Engine tests use a fake worker: prepared before ready; generated after; `Preparadas` terminates the worker and deals none; failure falls back; tag matches source; unsupported disables the option; mode survives switching game.

## Juego libre — free play

- Free play with no round, score, level or `DIFICULTAD`; keeps `VELOCIDAD` (saved per game in `vilabia.progreso` and restored on entry) and the app-wide mute. Square stage, text field (`Escribe una palabra o una frase`, `maxLength` 80) with `Decir` button (Enter submits), and `ALPHABET` letter buttons (`aria-label` `Letra A`, ≥48 px). Stores no progress, only its speed setting.
- `src/lib/application/games/libre/utterance.ts` — pure `toUtterance(text)`, trimmed and case-insensitive:
  - lone vowel (`a e i o u`, accented, `ü`) → that vowel, `holdMs: 2500`, silent.
  - lone `h` → `{ kind: 'mute' }`; mouth stays still and a `role="status"` line reads `La H es muda: la boca no se mueve.`
  - lone letter or digraph found in `ALPHABET` (accented vowels count as their plain vowel; `ñ` stays `ñ`) → clip with `sounds` = the entry's own sounds, `voiced: false`, `holdMs`: 2500 for a vowel, otherwise `1500 × number of sounds`. C, G, R, X, Y show both their mouths in order; no added vowel.
  - empty or no Spanish letter → `{ kind: 'empty' }`.
  - anything else → the trimmed text, voiced.
- Letters are always silent: no `speechSynthesis` call, even while another clip plays. Words and sentences speak, subject to the mute button. A click or submit commits the new text and starts playback after that commit, with the autoplay timer pattern; a click works while another clip plays.
- Every letter clip's sounded timeline equals its `ALPHABET` sounds exactly; its sounded time is `holdMs` at any `VELOCIDAD`. `articulate`'s `sounds` option builds the clip from those phonemes as one stressed syllable (see [timing.md](timing.md)).

## Habla con la logopeda — conversation with Tiny Aya

- AI only: no prepared questions; Tiny Aya runs in a Web Worker. An incompatible device opens the game disabled with a plain message. No microphone, no saved conversations, no card in `PROGRESO` and no progress or speed saved.
- Rules: `src/lib/application/games/conversacion/index.ts` — `Kind`, `Turn` (`kind`), `OPENING`, `QUESTIONS = 6`, `MAX_ANSWER = 120`, `planKinds`, `notUnderstood`, `kindFor`, `maxWordsFor`, `messagesFor`, `acceptLine`, `SAFE_LINES`, `SAFE_COMMENT_LINES`, `safeLine`, `understood`; tested in `index.test.ts`.
- `planKinds(rng)`: the 6 AI lines have exactly 3 `question` and 3 `comment`, first `question`, never 3 `comment` in a row, picked uniformly among valid orders; drawn once per chat, the code chooses the kind, never the model.
- `notUnderstood(answer)`, ignoring case and accents: the answer contains `no entiendo`, `no te entiendo`, `no te he entendido`, `no lo entiendo` or `no he entendido`, or is exactly `repite` or `otra vez`.
- `kindFor(turns, plan)`: the planned kind for the next line; when the last answer is `notUnderstood`, repeats the kind of the last line (`comment` after a `reply`). Otherwise, when `isQuestion(answer)`, `reply`: the therapist answers the learner's question before anything else, in place of the planned line.
- `isQuestion(answer)`: any `¿`/`?`, or a question start without marks (`qué medicina tomo`, `cual es tu…`, `te gusta…`, `y tú`). Exclamations (`Qué rico`) are not questions. `¿Qué?`, `¿Cómo?` and `¿Puedes repetir?` count as `notUnderstood`.
- `acceptLine` for `reply`: as a comment, from 2 words; a question after the answer is cut off. Reserve: `SAFE_REPLY_LINES` (three different `no lo sé` lines).
- `isFinished`: the sixth line or later is answered and that answer is not a question; a final question still gets its reply.
- `maxWordsFor(turns)`: last turn hinted → 5; last two turns both not hinted → 9; otherwise 7 (only the opening → 7).
- `Más fácil`, before `Pista`, only on the latest unanswered line: `easierJob` asks for the same line in simpler words (2–5, kind kept). The new line replaces it in the same bubble, stays hidden and plays; `Turn.earlier` keeps the harder versions. Not a hint and not a turn; the next line is capped at 5 words. After 3 rejected attempts the same line plays again. The opening uses the fixed `EASY_OPENING` once, without the model.
- Persona: `persona.ts` — Marina, forty, speech therapist born and living in Gijón; a fictional character. She always answers: unlisted facts about herself get a plain answer that fits her life; what she does not know she says so and comments on the topic. Asked whether she is real, she says she is an AI character.
- System message exact text lives only in `index.ts`; `{tema}` = trimmed/cut topic, `{max}` = `maxWordsFor(turns)`, `{turno}` = the question block or the comment block with examples. It teaches the lipreading game, keeps the role and adapts difficulty.
- `messagesFor(turns, kind)`: system message + every answered turn, so the model remembers the whole chat; the topic turn is one `user` message with `OPENING` omitted; every other answered turn is assistant line + user answer; answers trimmed and cut to `MAX_ANSWER`.
- `acceptLine(raw, { previous, maxWords, kind, heard })`: try the whole output, then each of its sentences; the first that passes wins. Clean: join lines, strip markdown, quotes, emoji and leading `Logopeda:`/`Asistente:`, collapse spaces. Question: ends `?`, at most one `¿`. Comment: rejects any `¿` or `?`, must end in `.` or `!` (missing final punctuation gets a `.`; other trailing punctuation rejects). Both: Spanish letters and `.,;:¿?¡!` only, 3 to `maxWords + 2` words, not equal to an earlier line ignoring case and accents, never `no puedo responder/contestar`, never an echo of any answer (`heard`).
- `echoes(line, answer)`: the line is a run of the answer's words, or contains a whole answer of 3+ words.
- `safeLine(previous, kind)`: first unused line of `SAFE_LINES` (questions) or `SAFE_COMMENT_LINES` (`Te entiendo muy bien.`, `Gracias por contármelo.`, `Me gusta hablar contigo.`); reserve fallback after 3 rejected attempts.
- `understood(turns)`: answered AI turns (opening excluded) with `hinted === false`.
- `session.ts`: `TOPICS` (`Comida`, `Familia`, `Animales`, `Vacaciones`, `Música`, `Películas`), `TEXT_SIZES` 18/20/24/28/34 px, default 20, `parseTextSize`/`smallerTextSize`/`largerTextSize`, `initialTurns`, `answerLatest`, `appendLine`, `hintTurn`, `isFinished`; tested in `session.test.ts`.
- Start states: checking `Comprobando tu equipo…`; incompatible title `Este juego necesita un ordenador más potente`, plain body and link `Ver otros juegos` to `/juegos`; compatible: one card with the therapist's face (smiling, static mouth) beside `¿Charlamos un rato?`, three numbered steps and one action. Model cached: it loads by itself on entry, `Preparando a la logopeda: N %` with a bar, then `Empezar`. Not cached: `Descargar` with `La primera vez se descargan 2,3 GB. Después ya no hace falta.`, nothing downloads before the click, then the same bar and `Empezar`. While loading (`warm-up.tsx`) the face silently says `WARM_UP_WORDS` one after another under the caption `Estoy diciendo <word>`. ; load failure `No se ha podido preparar a la logopeda.` + `Reintentar`.
- Chat: the opening (`OPENING`, a fixed question) + 6 AI lines + summary. Every new line plays by itself, opening included. Avatar large and always visible; conversation beside it on desktop, below it on narrow windows.
- Hidden line: bubble with `Lee mis labios` and `Pista`; pressing it replaces that text with the line. Only the latest unanswered line sets `hinted`; Pista on an earlier or answered line only shows the text. End shows every line.
- Suggested topics only on the opening turn, inside the conversation under the first bubble: `Elige un tema o escribe el tuyo` over six buttons (`Comida`, `Familia`, `Animales`, `Vacaciones`, `Música`, `Películas`); pressing one sends it as the answer.
- Answer field `Escribe tu respuesta` (`maxLength` 120) with `Enviar`; empty answers are not sent; focus returns to the field after each line. The newest line scrolls inside the conversation only; page and avatar do not move.
- Text size: `A−` / `A+` (`Letra más pequeña` / `Letra más grande`) in the chat card's header; five steps 18/20/24/28/34 px, default 20; scale bubbles, topics, `Pista` and the answer field, never the avatar; disabled at ends; persisted in `localStorage` key `vilabia.conversacion.letra` (`try`/`catch`).
- Avatar: `Player`, `Face`, `useArticulation` as Juego libre. The corner icon is a replay arrow (`Player` `idleIcon`/`idleLabel`, `Repetir`): clicking it or the avatar replays the latest line from the start, no limit; clicking while it speaks pauses. Round `?` badge 64 px bottom-right only when the latest line is a question, accessible name `Es una pregunta`; comments show nothing. Speed slider 0.5–2 default 1, not saved. Sound off on entry (`setMuted(true)` on mount); the learner can turn it on.
- While generating: a bubble with moving dots and `La logopeda está pensando…` where the next line will appear, and the same dots in the avatar's bottom-right corner in place of `?`. Failure: `La logopeda no ha podido responder.` + `Reintentar`, repeating the same turn and keeping the conversation. End after the sixth answer: `Entendiste N de M sin pista` (M = AI lines, 6 or more), every line visible, `Hablar de otra cosa` starts a new chat without reloading the model.
- Engine: `src/components/sentence-model/conversation.ts` (`useConversation`) checks the device with `readBrowserFacts` + `blockers`, loads with percentage, runs the 3-attempt next line, stores failure and retries the same turn, terminates its worker on unmount. Worker requests `load`, `generate` and `chat`; `chat` sends `maxNewTokens: 48`.
- One model in memory: `store.ts` exports `releaseSentenceModel()` (terminates its worker, returns to phase `idle`, keeps mode and ready sentences); the game calls it on entry.
- `/debug` panel `src/app/debug/conversacion.tsx` shares the hook and rules: shows and copies each line's kind, manual chat and `Probar 11 charlas` with hints on turns 2 and 4; see `architecture.md`.

## Audio

One job. It may use the network in the MVP — decided, do not re-litigate.

- Speak the word — built. The avatar's voice, replayable, off by default; `speechSynthesis` through `useArticulation`'s `voice` option. `VELOCIDAD` reaches it through the timeline; `DIFICULTAD` gates it off at Difícil. Mute is the player icon. See [voice.md](voice.md).
- Hear the answer — not supported. No speech input and no control for it in the UI.
- Set `lang` from the dialect setting: `es-ES` by default, `es-419` under seseo, so the voice matches the visemes on screen.
- Offline promise now reads: pipeline and gameplay offline, audio online. See [architecture.md](architecture.md).
