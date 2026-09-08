# Voice

> **Maintenance Invariant:** How the avatar's voice is chosen, timed and synced. Update in the SAME commit as any change to `src/lib/speech/` or `src/components/voice.ts`. Terms are defined once, in [glossary.md](glossary.md).
> **Answers:** How does the avatar speak, how does the voice stay on the lips, what breaks it?

## Contract

- Web Speech `speechSynthesis` only. No asset, no build step, no server. Online is permitted here and nowhere else in the pipeline — see [architecture.md](architecture.md).
- The timeline is the clock. The voice bends to the lips through `rate`; the lips never bend to the voice.
- A missing, blocked, muted or failed voice never degrades the animation. Every silent path plays the clip exactly as before.
- Voice is an option on `useArticulation`, not a prop on `Player`. A caller that omits it is silent; a caller that passes it is voiced.

## Modules

- `src/lib/speech/` — pure policy. No DOM, no React. `langFor`, `pickVoice`, `spanishVoices`, `rateFor`, `calibrate`, `canFit`, `fitPace`; constants in `rates.ts`.
- `src/components/voice.ts` — the imperative edge. `browserSpeaker()` wraps `window.speechSynthesis` behind the `Speaker` port; `useVoices` subscribes to it; `useVoice` turns an utterance request into a spoken one. Options: `gender`, `name`, `volume`, `pitch`, `rate`, `syllablesPerSecond`.
- `src/lib/timing`'s `speechSpan(timeline)` gives the span the voice has to fill: the clip minus its lead-in and tail rest.

## Mute

- `useMuted()` in `src/components/voice.ts` — one app-wide store over `useSyncExternalStore`, persisted to `localStorage` (`vilabia.voice.muted`), unmuted by default. Returns `[muted, setMuted]`; `setMuted` is also a bare export.
- A voiced caller folds `muted` into `voice.enabled` (the game: `enabled: !muted && difficulty < Difícil`). Muted takes the silent path immediately — no utterance, no start-event wait — and clears `silenced`, since nothing was asked of the voice.
- `Player` renders the toggle top-right when the caller passes `onMuteToggle`, mirroring the play icon, visible while playing. `SoundIcon` unmuted, `MuteIcon` when `muted` or `silenced`. Labels `Silenciar` / `Activar sonido`, `aria-pressed` on the state.
- The caller hides the toggle where `speechSynthesis` is absent (passes no `onMuteToggle`); `Player` then falls back to the standalone `silenced` indicator.
- No mute surface outside the player icon — `AJUSTES` does not carry one.

## Choosing a voice

- `langFor(dialect)` → `es-ES` under distinción, `es-419` under seseo, so voice and visemes agree.
- `pickVoice` ranks language first, then gender, then local over network — an `es-ES` male voice beats an `es-419` female one, because the language is what the visemes were built for. An explicit name beats the ranking outright; that is how `/debug` pins one voice.
- Gender defaults to `mujer`: the avatar is a woman, and `GÉNERO` is the only thing that should change it. The Web Speech API exposes no gender, so `genderOf` reads the given name out of the platform's voice label against a table in `src/lib/speech/`. An unlisted voice is simply unknown and ranks without the bonus — extend the table when a platform ships a name it does not know.
- No Spanish voice installed → nothing is spoken, and the clip plays silently.
- Voices arrive asynchronously: `getVoices()` is empty on the first synchronous call in Chrome. `useVoices` re-reads on `voiceschanged`.

## Timing the utterance

- Playback is deterministic. The same clip on the same voice sounds identical on every press, because the voice's numbers are measured once and then fixed. Nothing a play does changes what the next play sounds like.
- Nothing is hardcoded either: no prior, no per-voice constant, no calibration knob.
- A voice's duration takes two numbers: `measured = overheadMs + syllables / (pace × rate)`. The overhead is silence the engine wraps every utterance in whatever its length — `Flo (es-ES)` adds about 330 ms. One utterance cannot separate the two.
- So a voice is measured once, in a silent pass: `CALIBRATION_WORDS` — two real words of different syllable counts — spoken at `volume: 0` and rate 1, then `fitPace` solves both numbers by least squares. `voice.measuring` is true while it runs.
- That pass costs the first clip of a new voice its sound: it plays silently, marked. From then on the voice is known and every clip is spoken.
- The result is kept in `localStorage` per voice name, so a voice is measured once per device rather than once per session.
- What survives in `rates.ts` are bounds and one perceptual constant, none of them per-voice: rate clamps, plausibility limits, the fit's spread guard, the drift tolerance, and `MOUTH_LEAD_MS`.

## Silence beats a sound off the lips

- `rate` is a coarse multiplier, clamped to `MIN_RATE`–`MAX_RATE`. Outside that band the engine cannot stretch or hurry far enough, and no scheduling can fix it: `speechSynthesis` has no phoneme control and will not sustain a vowel.
- `canFit` asks, per word, whether the span is reachable. If any word in the clip is out of range the whole clip plays silently — a voice that is right for three words and wrong for the fourth is worse than none.
- `useArticulation` reports this as `silenced`, and `Player` draws a struck-through speaker when it is set. The learner sees why there is no sound instead of hearing something that contradicts the mouth.
- A voice that has never been heard is silent for one clip while it measures itself, and marked the same way.
- This binds first at slow speeds, which is where the trainer lives: at `VELOCIDAD` x0.5 the clip is twice as long as the voice can stretch to, so the voice drops out and the mouth carries the exercise.

## Staying in sync

- The timeline drives everything. `usePlayback` plays the clip from `toTimeline` and nothing the voice does ever moves it — no start gating, no re-anchoring. Two clocks running side by side cannot be made to agree; there is one clock.
- The voice is fired BY that clock, one utterance per word: when the clip reaches a word's span, that word is spoken, launched `latencyMs` early so the sound lands on time. `latencyMs` is what the engine takes between `speak()` and its start event, measured per voice and learned as it plays.
- Each word gets the rate that fits its own span, so a long phrase cannot accumulate error: every word re-syncs by construction because the clock, not the previous word, decides when it starts.
- `mouthLeadMs` (`MOUTH_LEAD_MS`, 60 ms) delays the sound behind the mouth. Real articulation precedes its own sound, and viewers tolerate a mouth that leads far better than one that trails.
- The clock waits at the start only when the first word cannot be launched early enough — when the clip's lead-in rest is shorter than the engine's latency. Otherwise it plays immediately.
- A word still sounding when the next is due is cut off. The clip's timing wins; that is the whole point.
- Resuming mid-clip schedules only the words that have not been heard yet.

## When the totals match and it still looks wrong

- Total duration is the weak constraint; distribution is the strong one. A drift of a few tens of milliseconds over a long word can still show the mouth trailing the voice through the middle and catching up at the end.
- That is a timing-model problem, not a voice problem: the clip spends its time more evenly than speech does. See the distribution section of [timing.md](timing.md); `stressFactor` and `finalFactor` are the knobs.
- Nothing inside a single word can be corrected: the engine exposes no phoneme timing. A long word has to be right by construction, which is what the timing model's distribution decides.

## What breaks it

- Autoplay policy: Safari refuses to speak before a user gesture. Every voiced player starts from a click, so the first utterance is always gesture-backed.
- Chrome drops an utterance queued in the same task as `cancel()`. `browserSpeaker` defers the `speak` call by one task.
- Chrome renders any `utterance.volume` below ~1 as silence, not a quieter voice. Treat volume as on/off only: callers that want a quieter voice cannot have one, and `DIFICULTAD` gates the game's voice instead of fading it. `/debug`'s volume slider inherits the same limitation.
- `speechSynthesis` is absent in some environments (jsdom included). `browserSpeaker()` degrades to `SILENT_SPEAKER`, and `useVoice` reports `supported: false`.
- A `Speaker` implementation must return a stable array from `voices()`. `useSyncExternalStore` loops forever on a fresh array per call.
- Voice quality is the platform's, not ours. A network voice can lag by hundreds of milliseconds before `start`; prefer local voices, which is what the ranking does.
