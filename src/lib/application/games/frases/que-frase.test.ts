import { articulate } from '@/lib/application/articulation';
import { FIND_SENTENCES, THEMES, type PhraseTheme } from '@/lib/domain/phrases';
import { remember } from './deal';
import { answerQueFrase, createQueFrase, distractorsFor, nextQueFrase } from './que-frase';
import { DEFAULT_THEME, LARGAS_THEME, ROUNDS_PER_SESSION, wordCount } from './shared';

const visemesOf = (sentence: string): string =>
  articulate(sentence)
    .segments.map((segment) => segment.viseme)
    .join(',');

const wrongPick = (options: readonly string[], target: string): string =>
  options.find((option) => option !== target) as string;

const seeded = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};

const crowdedTheme = (): { readonly theme: PhraseTheme; readonly target: string } => {
  const candidates = THEMES.flatMap((theme) =>
    theme.sentences
      .filter(
        (sentence) =>
          theme.sentences.filter((other) => wordCount(other) === wordCount(sentence)).length > 9,
      )
      .map((target) => ({ theme, target })),
  );
  return candidates[0] as { readonly theme: PhraseTheme; readonly target: string };
};

describe('¿Qué frase dijo?', () => {
  it('deals ten rounds from the chosen theme sorted by word count', () => {
    const theme = THEMES[0]!;
    const game = createQueFrase(() => 0, { theme: theme.id });
    const counts = game.rounds.map((round) => wordCount(round.sentence));

    expect(game.theme).toBe(theme.id);
    expect(game.rounds).toHaveLength(ROUNDS_PER_SESSION);
    expect(new Set(game.rounds.map((round) => round.sentence)).size).toBe(ROUNDS_PER_SESSION);
    expect(game.rounds.every((round) => theme.sentences.includes(round.sentence))).toBe(true);
    expect(counts.every((count, index) => index === 0 || count >= counts[index - 1]!)).toBe(true);
  });

  it('uses the first theme by default', () => {
    expect(createQueFrase().theme).toBe(DEFAULT_THEME);
  });

  it('starts from a saved level in a fresh session without skipping the target', () => {
    const game = createQueFrase(() => 0, { theme: THEMES[0]!.id, level: 5 });
    expect(game.level).toBe(5);
    expect(game.round.target).toBe(game.rounds[4]?.sentence);
    expect(createQueFrase(() => 0, { theme: THEMES[0]!.id, level: 99 }).level).toBe(10);
  });

  it('gives every round four distinct options with no viseme-identical distractor', () => {
    THEMES.forEach((theme) => {
      let game = createQueFrase(() => 0, { theme: theme.id });
      for (let round = 0; round < ROUNDS_PER_SESSION; round += 1) {
        const { target, options } = game.round;
        const targetVisemes = visemesOf(target);
        expect(options).toHaveLength(4);
        expect(new Set(options).size).toBe(4);
        expect(options).toContain(target);
        options
          .filter((option) => option !== target)
          .forEach((option) => expect(visemesOf(option)).not.toBe(targetVisemes));
        game = nextQueFrase(answerQueFrase(game, target), () => 0);
      }
    });
  });

  it('draws distractors from the eight closest sentences in word count', () => {
    THEMES.forEach((theme) => {
      let game = createQueFrase(() => 0, { theme: theme.id });
      for (let round = 0; round < ROUNDS_PER_SESSION; round += 1) {
        const { target, options } = game.round;
        const targetCount = wordCount(target);
        const targetVisemes = visemesOf(target);
        const distances = theme.sentences
          .filter((sentence) => sentence !== target && visemesOf(sentence) !== targetVisemes)
          .map((sentence) => Math.abs(wordCount(sentence) - targetCount))
          .sort((a, b) => a - b);
        const cutoff = distances[7] as number;
        options
          .filter((option) => option !== target)
          .forEach((option) => {
            expect(Math.abs(wordCount(option) - targetCount)).toBeLessThanOrEqual(cutoff);
          });
        game = nextQueFrase(answerQueFrase(game, target), () => 0);
      }
    });
  });

  it('breaks same-length ties across the pool instead of by pool order', () => {
    const { theme, target } = crowdedTheme();
    const used = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      distractorsFor(target, theme.sentences, seeded(seed)).forEach((sentence) =>
        used.add(sentence),
      );
    }
    expect(used.size).toBeGreaterThan(8);
  });

  it('uses Alberto Abarca’s slides with their authored cards for Frases largas', () => {
    let game = createQueFrase(Math.random, { theme: LARGAS_THEME });
    const cardsByTarget = new Map(
      FIND_SENTENCES.map((entry) => [entry.target, entry.cards] as const),
    );
    expect(game.rounds.every((round) => cardsByTarget.has(round.sentence))).toBe(true);
    for (let round = 0; round < ROUNDS_PER_SESSION; round += 1) {
      const cards = cardsByTarget.get(game.round.target);
      expect(cards).toBeDefined();
      expect([...game.round.options].sort()).toEqual([...(cards ?? [])].sort());
      const targetVisemes = visemesOf(game.round.target);
      game.round.options
        .filter((option) => option !== game.round.target)
        .forEach((option) => expect(visemesOf(option)).not.toBe(targetVisemes));
      game = nextQueFrase(answerQueFrase(game, game.round.target), Math.random);
    }
  });

  it('advances one round on a correct answer and holds on a wrong one', () => {
    const game = createQueFrase(() => 0, { theme: THEMES[0]!.id });
    const right = answerQueFrase(game, game.round.target);
    expect(right.phase).toBe('correct');
    expect(right.level).toBe(2);
    const wrong = answerQueFrase(game, wrongPick(game.round.options, game.round.target));
    expect(wrong.phase).toBe('wrong');
    expect(wrong.level).toBe(1);
  });

  it('ignores a second answer in the same round', () => {
    const game = answerQueFrase(createQueFrase(), 'x');
    expect(answerQueFrase(game, game.round.target)).toBe(game);
  });

  it('retries the same sentence after a wrong answer', () => {
    const game = createQueFrase(() => 0, { theme: THEMES[0]!.id });
    const retry = nextQueFrase(
      answerQueFrase(game, wrongPick(game.round.options, game.round.target)),
      () => 0,
    );
    expect(retry.phase).toBe('playing');
    expect(retry.pick).toBeUndefined();
    expect(retry.round.target).toBe(game.round.target);
    expect([...retry.round.options].sort()).toEqual([...game.round.options].sort());
  });

  it('plays ten rounds end to end and finishes on the last', () => {
    let game = createQueFrase(() => 0, { theme: THEMES[0]!.id });
    for (let round = 0; round < ROUNDS_PER_SESSION; round += 1) {
      expect(game.level).toBe(round + 1);
      const done = answerQueFrase(game, game.round.target);
      expect(done.finished).toBe(round === ROUNDS_PER_SESSION - 1);
      game = nextQueFrase(done, () => 0);
    }
    expect(game.finished).toBe(true);
    expect(nextQueFrase(game, () => 0)).toBe(game);
  });

  it('shares no sentence between two consecutive games of the same theme', () => {
    const theme = THEMES[1]!;
    const first = createQueFrase(Math.random, { theme: theme.id });
    const firstSentences = first.rounds.map((round) => round.sentence);
    const recent = firstSentences.reduce<readonly string[]>(
      (history, sentence) => remember(history, sentence),
      [],
    );
    const second = createQueFrase(Math.random, { theme: theme.id, recent });

    expect(second.rounds.filter((round) => firstSentences.includes(round.sentence))).toEqual([]);
  });

  it('starts from the same dealt session but a new first sentence after recent changes', () => {
    const theme = THEMES[2]!;
    const first = createQueFrase(() => 0, { theme: theme.id });
    const firstSentence = first.rounds[0]?.sentence as string;
    const recent = remember([], firstSentence);
    const second = createQueFrase(() => 0, { theme: theme.id, recent });
    expect(second.rounds.map((round) => round.sentence)).not.toContain(firstSentence);
  });

  it('deals generated sentences first and fills with prepared ones', () => {
    const theme = THEMES[0]!;
    const generated = ['El dragón verde canta ópera.', 'Mi robot cocina paella valenciana.'];
    const game = createQueFrase(() => 0, {
      theme: theme.id,
      generated: { ready: generated, all: generated },
    });
    const ai = game.rounds.filter((round) => round.source === 'ai').map((round) => round.sentence);
    const prepared = game.rounds.filter((round) => round.source === 'prepared');

    expect(ai.sort()).toEqual([...generated].sort());
    expect(prepared).toHaveLength(ROUNDS_PER_SESSION - generated.length);
    expect(game.rounds).toHaveLength(ROUNDS_PER_SESSION);
  });
});
