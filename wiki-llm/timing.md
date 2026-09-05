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
- Rough classes: vowels ~110, fricatives ~110, affricate 120, stops ~75, nasals ~80, laterals 70, glides 60, trill 85, tap 30.
- A segment in a stressed syllable is multiplied by `STRESS_FACTOR` (1.25).
- Adjacent identical visemes merge into one longer hold. `innato` shows one `DENTAL`, not two.
- The clip is framed by `REST`: 150 ms lead-in, 250 ms tail. Both are options.
- `speed` divides every boundary — x2 halves the clip, x0.5 doubles it. It never changes the viseme sequence. Zero or less throws.

## Notes

- Durations are first-pass values chosen by articulation class, not measured. Tune them against the render, not in the abstract.
- Tap vs trill survives here even though [visemes.md](visemes.md) merges them: `pero` and `perro` share every viseme and differ in length. Duration is the only cue a lipreader gets for that pair.
- No pause between words: a phrase runs continuously. Inter-word timing belongs with sinalefa in the phrase pass — see [architecture.md](architecture.md). OPEN.
