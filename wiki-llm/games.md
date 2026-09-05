# Games

> **Maintenance Invariant:** One section per game. Shared contract first, then the games. No pipeline internals — those live in [architecture.md](architecture.md). Update in the SAME commit as any new game or any change to a round loop.
> **Answers:** What games exist, which is the MVP, what does a game get from the pipeline and what does it own?
> **Design reference:** `.local/vilabia-design.jpeg` (untracked, `.local` is gitignored).

## Catalogue

| Game                 | Status            | Shape                                                                |
| :------------------- | :---------------- | :------------------------------------------------------------------- |
| ¡Adivina la palabra! | MVP, design only  | Forced choice: avatar articulates a word, learner picks one of four. |
| —                    | Not yet specified | More games planned. Add a row before adding a section.               |

## Shared contract

- The pipeline supplies: viseme sequence, timing, avatar player, dialect setting, word bank. See [architecture.md](architecture.md).
- A game owns: round rules, scoring, distractor policy, level progression, and its own screens under `JUEGOS`.
- Prohibit a game re-implementing G2P or viseme mapping. A game that needs new phonetic behaviour changes the pipeline, not itself.
- Settings split: global (dialect, avatar) in `AJUSTES`; per-round (speed, difficulty) exposed by the game.
- `PROGRESO` aggregates across games, so every game reports results in the same shape. OPEN: that shape.

## ¡Adivina la palabra! — MVP

### Why this one first

- It is the evaluation harness for the model. Forced choice over viseme-confusable sets produces a per-viseme confusion matrix from ordinary play.
- Success signal: learners separate what the mouth genuinely distinguishes (`/t/` from the bilabials) and fail at chance on what it cannot (`/m/` vs `/p/` vs `/b/`). A model that beats chance on a same-viseme set is rendering something that is not there.
- Cheapest game to build: no free-text input, no scoring model, four buttons.

### Round loop

1. Prompt `¡ADIVINA LA PALABRA!`; a target word is chosen for the level.
2. The avatar articulates it. Replay on demand via the play button.
3. Learner answers by picking one of four illustrated cards, or by saying the word (`HABLAR PALABRA`).
4. Correct card is marked; level and progress advance.

### Distractors

- The four cards are a viseme-confusable set, not random words. `MALA` `TALA` `PALA` `BALA`.
- `/m/ /p/ /b/` share one bilabial viseme — indistinguishable on the lips by construction. `/t/` is coronal and visibly different, so `TALA` is the easier out.
- Selection is a consumer of the viseme mapping: group the word bank by viseme sequence, pick same-class words for hard rounds, cross-class for easy ones. Difficulty is therefore viseme distance, and the floor at maximum difficulty is chance.
- Word bank needs an icon per word. Icon coverage caps the vocabulary before phonetics does.

### Settings

- `GÉNERO` — avatar identity. Must not change the viseme sequence, only its rendering.
- `VELOCIDAD` — x0.5 to x2.0. Scales the timing stage; does not re-run G2P.
- `DIFICULTAD` — Fácil / Media / Difícil. Drives viseme distance between distractors. OPEN: whether audio is available as a hint at low difficulty.
- A second difficulty axis, free with the parametric mouth: lower the exaggeration factor. The same words and distractors become harder to read as the articulation moves from clinical demonstration towards natural speech. See [avatar.md](avatar.md).
- Fácil pairs visually antagonistic groups: `BILABIAL` against `VELAR`, `bala` / `cala`. Extreme visual difference, suitable for children.
- Difícil pairs inside one viseme row: `mata` / `pata` / `bata`. Anatomically impossible to separate on the lips without context — that is the point of the level, and the ceiling of lipreading itself.
- Prohibit pure homophenes as wrong answers at Fácil. A learner who cannot possibly see the difference reads the round as broken, not as hard.

## Audio

Two jobs only. Both may use the network in the MVP — decided, do not re-litigate.

- Speak the word — the avatar's voice, replayable. Web Speech `speechSynthesis` with an `es-*` voice. No asset, no build step.
- Hear the answer — `HABLAR PALABRA` transcribes the learner's speech and auto-selects the matching card. Web Speech `SpeechRecognition` (`webkitSpeechRecognition` prefix). Sends audio to a vendor server in Chrome; acceptable for MVP.
- Recognition is a closed 4-word choice, not open dictation. Match the transcript against the four card labels: lowercase, strip accents, then nearest-match. Reject if no card is close.
- Set `lang` from the dialect setting: `es-ES` by default, `es-419` under seseo, so both voice and recogniser match the visemes on screen.
- Mic is progressive enhancement: `SpeechRecognition` is missing in Firefox. Cards always work; hide the mic button when the API is absent.
- Offline promise now reads: pipeline and gameplay offline, audio online. See [architecture.md](architecture.md).
