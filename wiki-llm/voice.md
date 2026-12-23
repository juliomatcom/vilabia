# Voice

> **Maintenance Invariant:** How the avatar's voice is chosen, timed and synced. Update in the SAME commit as any change to `src/lib/application/speech/` or `src/components/voice.ts`. Terms are defined once, in [glossary.md](glossary.md).
> **Answers:** How does the avatar speak, how does the voice stay on the lips, what breaks it?

## Contract

- Web Speech `speechSynthesis` only. No asset, no build step, no server. Online is permitted here and nowhere else in the pipeline — see [architecture.md](architecture.md).
- The voice bends to the lips through `rate`; the lips never bend to the voice.
- A missing, blocked, muted or failed voice never degrades the animation. Every silent path plays the clip exactly as before.
- Voice is an option on `useArticulation`, not a prop on `Player`. A caller that omits it is silent; a caller that passes it is voiced.
- A voice without a recorded pace must be measured before it can be spoken, and that costs one silent clip. The app pays it at load, before any player mounts.

## Modules

- `src/lib/application/speech/` — pure policy. No DOM, no React. `langFor`, `pickVoice`, `spanishVoices`, `rateFor`, `calibrate`, `canFit`, `fitPace`; constants in `rates.ts`.
- `src/components/voice.ts` — the imperative edge. `browserSpeaker()` wraps `window.speechSynthesis` behind the `Speaker` port; `useVoices` subscribes to it; `useVoice` turns an utterance request into a spoken one. Options: `gender`, `name`, `volume`, `pitch`, `rate`, `syllablesPerSecond`.
- One app-wide store holds what is known about the engine's voices — pace, start latency, whether a pass is running — over `useSyncExternalStore`, published by `measureVoice` and read by every `useVoice`. Nothing about a voice is component state: it belongs to the engine, not to a player.
- `forgetVoices()` drops all of it, in-flight pass included. `/debug` calls it through `voice.forget` when the pinned voice changes.
- `src/lib/domain/timing`'s `speechSpan(timeline)` gives the span the voice has to fill: the clip minus its lead-in and tail rest.

## Mute

- `useMuted()` in `src/components/voice.ts` — one app-wide store over `useSyncExternalStore`, held for the session only. Returns `[muted, setMuted]`; `setMuted` is also a bare export.
- Every load starts with sound OFF in every game: they train lipreading, and sound is the help the learner asks for. Turning it on covers all games until the page reloads; not persisted, on purpose.
- A voiced caller folds `muted` into `voice.enabled` (the game: `enabled: !muted && difficulty < Difícil`). Muted takes the silent path immediately — no utterance, no start-event wait — and clears `silenced`, since nothing was asked of the voice.
- `Player` renders the toggle top-right when the caller passes `onMuteToggle`, mirroring the play icon, visible while playing. `SoundIcon` unmuted, `MuteIcon` when `muted` or `silenced`. Labels `Silenciar` / `Activar sonido`, `aria-pressed` on the state.
- The caller hides the toggle where `speechSynthesis` is absent (passes no `onMuteToggle`); `Player` then falls back to the standalone `silenced` indicator.
- No mute surface outside the player icon — `AJUSTES` does not carry one.

## Warming up

- `<VoiceWarmup />` in `src/app/layout.tsx` — mounted above every route, renders nothing, measures the default `es-ES` voice on load. `useVoiceWarmup` is the hook behind it.
- One pass serves the whole app: pace is the engine's number, so it does not vary by game, word, level or speed. A game never measures anything itself.
- Autoplay policy refuses an utterance with no user activation behind it, so the load-time attempt fails on Chrome and Safari. The first `pointerdown` or `keydown` anywhere retries it — the walk from `INICIO` to a game is several gestures, so the voice is ready before the play button is ever pressed.
- Both attempts are silent (`volume: 0`) and idempotent, and the listeners come off as soon as the voice is known.
- Warm-up ignores mute and `DIFICULTAD`: the pass makes no sound, and the learner who unmutes later should not pay for it then.
- Worst case survives: a deep link straight into a game whose first gesture is the play button plays that one clip silent, exactly as before.

## Choosing a voice

- `langFor(dialect)` → `es-ES` under distinción, `es-419` under seseo, so voice and visemes agree.
- `pickVoice` ranks gender, then a human-sounding voice (`NATURAL_VOICE`: Chrome's `Google …`, Edge `Natural`, Apple `Premium`/`Enhanced`/`Mejorada`), then exact language, then local: the avatar is a woman and system voices sound robotic, so Chrome's `Google español de Estados Unidos` beats a local woman from Spain, and Edge's neural `es-ES` beats it. An explicit name beats the ranking outright; that is how `/debug` pins one voice.
- Gender defaults to `mujer`; only `GÉNERO` changes it. The Web Speech API exposes no gender, so `genderOf` reads the given name out of the platform's voice label against a table in `src/lib/application/speech/`. An unlisted voice is unknown and ranks without the bonus — extend the table.
- Chrome's own voices carry no given name (`UNNAMED_VOICES`, told apart by recorded pitch): `Google español` is a man, `Google español de Estados Unidos` a woman. The woman is the US one, so on Chrome the avatar's voice has seseo while the mouth keeps distinción; it is a network voice, so offline it plays silently.
- No Spanish voice installed → nothing is spoken, and the clip plays silently.
- Voices arrive asynchronously: `getVoices()` is empty on the first synchronous call in Chrome. `useVoices` re-reads on `voiceschanged`.

## Timing the utterance

- Playback is deterministic. The same clip on the same voice sounds identical on every press: the voice's numbers are fixed once known.
- Chrome's two voices use `RECORDED_PACES`, fitted to recorded audio: their `end` event is up to 1 s late, so an event-timed pass makes them finish early. Never measured at runtime. Every other voice is measured.
- Length is `spokenLength` (`src/lib/domain/timing`): the text's own phoneme durations in average syllables, not a syllable count. `¿Cuántos años cumples?` and `Mamá no tiene butano.` last the same on Chrome's `Google español` with 6 and 8 syllables.
- Duration model: `measured = overheadMs + (paddingMs + length / pace) / rate`. `overheadMs` is silence no rate changes; `paddingMs` is speech every utterance carries whatever its length, which rate does scale. Rate is `(paddingMs + length / pace) / target`.
- Measured once in a silent pass, `CALIBRATION_WORDS`: a sentence and a word at rate 1 (pace and intercept, least squares in `fitPace`), then the word again at `SLOW_RATE` (splits the intercept into silence and padding). `voice.measuring` is true while it runs.
- The pass is normally over before a player mounts (see Warm-up). A clip that does hit an unmeasured voice plays silently, marked, and asks for the pass itself.
- One pass at a time, guarded by module state, not by render state.
- The pass owns the channel while it runs. `voice.cancel()` is a no-op during it. So pressing play again mid-pass does not restart it.
- A pass that is interrupted or answered late lands on a stale pass id and is dropped, samples included.
- `MEASURE_TIMEOUT_MS` (4 s) per utterance. An engine that swallows one fires neither `start` nor `end`.
- The result is kept in `localStorage` per voice name (`vilabia.voice.pace.2`; bump the suffix when `Pace` or the calibration changes) and in the store.
- Start latency (`latencyMs`) is recorded per voice for `/debug`; sync does not use it, it waits for the `start` event.
- `rates.ts` holds bounds and constants common to all voices; per-voice numbers live only in `RECORDED_PACES`.

## Silence beats a sound off the lips

- `rate` is a coarse multiplier, clamped to `MIN_RATE`–`MAX_RATE`. Outside that band the engine cannot stretch or hurry far enough, and no scheduling can fix it: `speechSynthesis` has no phoneme control and will not sustain a vowel.
- `canFit` asks whether the whole clip's speech span is reachable. Too long for the slowest rate → the clip plays silently. Too short for the fastest → spoken anyway while it overruns the mouth by at most `MAX_OVERRUN_MS`.
- `useArticulation` reports this as `silenced`, and `Player` draws a struck-through speaker when it is set. The learner sees why there is no sound instead of hearing something that contradicts the mouth.
- A voice still being measured is silent for that clip, and marked the same way. Warm-up means the learner rarely sees it.
- This binds first at slow speeds, which is where the trainer lives: at `VELOCIDAD` x0.5 the clip is twice as long as the voice can stretch to, so the voice drops out and the mouth carries the exercise.

## Staying in sync

- The mouth waits for the voice, then runs on its own clock. `play()` speaks first; the timeline starts when the engine's `start` event fires. Nothing the voice does afterwards moves it.
- ONE utterance per clip, whole sentence included (`voiceCue`). Never one per word: `speak` cancels what is sounding, and an engine takes 200–350 ms to start and as long again to let go, so each word cut off the one before it and short words were never heard.
- From `start` to the ear: `ENGINE_SILENCE_MS` (recorded) plus the device's output latency. `clockStart` starts the timeline so the first word's span meets the sound.
- Output latency: `src/components/output-latency.ts` reads `AudioContext.outputLatency`, averaged across plays. The context wakes on unmute (a gesture) and is suspended on mute.
- `playing` is true while the mouth waits. The engine fails, or stays quiet for `VOICE_WAIT_MS` → the clip plays in silence.
- The voice gets the original text, so it keeps question intonation; punctuation inside the sentence is removed, because the voice would pause where the mouth does not.
- Games run words together (`interWordMs: 0`, `LINKED_WORDS` in `round-player.tsx`), as the voice does. With the default gap most sentences would need a rate under `MIN_RATE`. `/debug` keeps the gap as a control.
- `mouthLeadMs` (`MOUTH_LEAD_MS`, 30 ms) delays the sound behind the mouth. Viewers tolerate a mouth that leads far better than one that trails.
- Resuming mid-clip repeats the interrupted word and speaks from there, as one utterance.

## When the totals match and it still looks wrong

- Total duration is the weak constraint; distribution is the strong one. A drift of a few tens of milliseconds over a long word can still show the mouth trailing the voice through the middle and catching up at the end.
- That is a timing-model problem, not a voice problem: the clip spends its time more evenly than speech does. See the distribution section of [timing.md](timing.md); `stressFactor` and `finalFactor` are the knobs.
- Nothing inside a single word can be corrected: the engine exposes no phoneme timing. A long word has to be right by construction, which is what the timing model's distribution decides.

## What breaks it

- Autoplay policy: Chrome and Safari refuse to speak before a user gesture. Every voiced player starts from a click, so the first utterance is always gesture-backed; warm-up retries on the first gesture instead.
- Chrome garbage-collects an utterance nothing references, and its `end` never fires; `browserSpeaker` holds the current one.
- Chrome fires `end` well after the sound stops (0.4–1 s on its own voices): judge sync by recorded audio against the wall clock, not by events nor by a Web Audio tick, which carries its own delay.
- Chrome drops an utterance queued in the same task as `cancel()`. `browserSpeaker` defers the `speak` call by one task.
- Chrome renders any `utterance.volume` below ~1 as silence, not a quieter voice. Treat volume as on/off only: callers that want a quieter voice cannot have one, and `DIFICULTAD` gates the game's voice instead of fading it. `/debug`'s volume slider inherits the same limitation.
- `speechSynthesis` is absent in some environments (jsdom included). `browserSpeaker()` degrades to `SILENT_SPEAKER`, and `useVoice` reports `supported: false`.
- A `Speaker` implementation must return a stable array from `voices()`. `useSyncExternalStore` loops forever on a fresh array per call.
- Voice quality is the platform's, not ours. A network voice can lag by hundreds of milliseconds before `start`; the mouth waits for it. The ranking still prefers a natural network voice over a robotic local one.
