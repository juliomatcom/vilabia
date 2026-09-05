# Timing

> **Maintenance Invariant:** Duration constants and the timeline contract. Update in the SAME commit as any change to `src/lib/timing/`.
> **Answers:** How do viseme codes become a timed clip, what are the durations, what does speed change?

## Stage contract

- Input: `VisemeSegment[]` from [visemes.md](visemes.md). Output: `{ viseme, startMs, endMs }[]`.
- Contiguous by construction: every entry starts where the previous ended. No gaps, no overlaps.
- `durationMs(timeline)` gives the clip length. Empty input yields an empty timeline, not a lone rest.
- This is the library's final output and the player's only input. The player knows nothing about phonemes.

## Rules

- Each phoneme carries a base duration in milliseconds — `BASE_MS` in `src/lib/timing/durations.ts`.
- Rough classes: vowels ~150, fricatives ~140, affricate 150, stops ~100, nasals ~110, laterals 95, glides 80, trill 145, tap 50.
- A segment in a stressed syllable is multiplied by `STRESS_FACTOR` (1.30).
- Adjacent identical visemes merge into one longer hold. `innato` shows one `DENTAL`, not two.
- The clip is framed by `REST`: 200 ms lead-in, 300 ms tail. Both are options.
- Words are separated by 250 ms of `REST`, which also prevents a viseme merging across a word boundary. Set `interWordMs: 0` to run them together.
- `speed` divides every boundary — x2 halves the clip, x0.5 doubles it. It never changes the viseme sequence. Zero or less throws.

## What the numbers produce

| Word       | Phonemes         | Syllables |  Speech | With rest | Syll/s |
| :--------- | :--------------- | --------: | ------: | --------: | -----: |
| pala       | /ˈpa.la/         |         2 |  570 ms |   1070 ms |    3.5 |
| caza       | /ˈka.θa/         |         2 |  622 ms |   1122 ms |    3.2 |
| pingüino   | /pin.ˈɡwi.no/    |         3 | 1003 ms |   1503 ms |    3.0 |
| gato negro | /ˈɡa.to ˈne.ɡɾo/ |         4 | 1450 ms |   1950 ms |    2.8 |

## Notes

- Durations target demonstrative speech, not conversation: about 3.0–3.5 syllables per second at x1, against 6.5–8.0 for conversational peninsular Spanish. `pala` runs 570 ms of speech.
- They are longer than real speech on purpose. Interpolated 2D needs enough frames to show a closure before moving on, and a learner needs time to fix on each posture.
- Tap vs trill survives here even though [visemes.md](visemes.md) merges them: `pero` and `perro` share every viseme and differ in length. Duration is the only cue a lipreader gets for that pair.
- The inter-word pause contradicts sinalefa, which merges vowels across a word boundary in natural speech. Lexical boundaries win here: a learner must be able to tell where one word ends. Revisit only if a phrase-level game needs natural linking.
- `lib/viseme` marks the first segment of each word with `startsWord`, which is what makes the pause possible.
