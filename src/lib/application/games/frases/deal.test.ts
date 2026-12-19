import { THEMES } from '@/lib/domain/phrases';
import {
  dealSentences,
  dealSession,
  dealSourced,
  remember,
  withGenerated,
  type SourcedSentence,
} from './deal';
import { wordCount } from './shared';

const pool = Array.from({ length: 20 }, (_, index) => `frase ${index}`);

describe('dealSentences', () => {
  it('deals count distinct sentences in random order', () => {
    const dealt = dealSentences({ pool, recent: [], count: 10, rng: Math.random });

    expect(dealt).toHaveLength(10);
    expect(new Set(dealt).size).toBe(10);
    expect(dealt.every((sentence) => pool.includes(sentence))).toBe(true);
  });

  it('prefers sentences not in recent', () => {
    const recent = pool.slice(0, 12);
    const dealt = dealSentences({ pool, recent, count: 8, rng: Math.random });

    expect(dealt.every((sentence) => !recent.includes(sentence))).toBe(true);
  });

  it('fills with the least recently seen when unseen sentences run short', () => {
    const recent = pool.slice(0, 15);
    const unseen = pool.slice(15);
    const dealt = dealSentences({ pool, recent, count: 8, rng: Math.random });

    expect(dealt.filter((sentence) => unseen.includes(sentence))).toHaveLength(5);
    expect(dealt.filter((sentence) => recent.includes(sentence)).sort()).toEqual(
      recent.slice(0, 3).sort(),
    );
  });
});

describe('remember', () => {
  it('appends, dedupes and keeps the newest limit', () => {
    expect(remember(['a', 'b', 'c'], 'b')).toEqual(['a', 'c', 'b']);
    expect(remember(['a', 'b', 'c'], 'd', 3)).toEqual(['b', 'c', 'd']);
  });
});

describe('dealSession', () => {
  it('deals ten theme sentences sorted by word count ascending', () => {
    const theme = THEMES[0]!;
    const session = dealSession({ pool: theme.sentences, recent: [], rng: Math.random });
    const counts = session.map(wordCount);

    expect(session).toHaveLength(10);
    expect(new Set(session).size).toBe(10);
    expect(counts.every((count, index) => index === 0 || count >= counts[index - 1]!)).toBe(true);
  });

  it('leaves no sentence in common between two consecutive games of one theme', () => {
    const theme = THEMES[0]!;
    const first = dealSession({ pool: theme.sentences, recent: [], rng: Math.random });
    const recent = first.reduce<readonly string[]>(
      (history, sentence) => remember(history, sentence),
      [],
    );
    const second = dealSession({ pool: theme.sentences, recent, rng: Math.random });

    expect(second.filter((sentence) => first.includes(sentence))).toEqual([]);
  });
});

describe('dealSourced', () => {
  it('deals generated sentences first and fills the rest with prepared ones', () => {
    const prepared = ['Uno dos tres.', 'Cuatro cinco seis.', 'Siete ocho nueve.'];
    const generated = ['Diez once doce.', 'Trece catorce quince.'];
    const dealt = dealSourced({
      prepared,
      generated: { ready: generated, all: generated },
      recent: [],
      rng: () => 0,
      count: 5,
    });

    expect(dealt.filter((round) => round.source === 'ai').map((round) => round.sentence)).toEqual(
      generated,
    );
    expect(
      dealt
        .filter((round) => round.source === 'prepared')
        .map((round) => round.sentence)
        .sort(),
    ).toEqual([...prepared].sort());
  });
});

describe('withGenerated', () => {
  const rounds: readonly SourcedSentence[] = [
    { sentence: 'uno', source: 'prepared' },
    { sentence: 'dos', source: 'prepared' },
    { sentence: 'tres', source: 'prepared' },
    { sentence: 'cuatro', source: 'prepared' },
  ];

  it('replaces upcoming rounds without touching earlier ones', () => {
    const fresh = [
      { sentence: 'nuevo uno', source: 'ai' as const },
      { sentence: 'nuevo dos', source: 'ai' as const },
    ];
    expect(withGenerated(rounds, 2, fresh)).toEqual([rounds[0], rounds[1], fresh[0], fresh[1]]);
  });

  it('never grows the session and leaves the tail when fresh is short', () => {
    const fresh = [{ sentence: 'nuevo uno', source: 'ai' as const }];
    expect(withGenerated(rounds, 1, fresh)).toEqual([rounds[0], fresh[0], rounds[2], rounds[3]]);
    expect(withGenerated(rounds, 1, [...fresh, ...fresh, ...fresh, ...fresh])).toHaveLength(
      rounds.length,
    );
  });

  it('returns the same rounds when there is nothing to replace', () => {
    expect(withGenerated(rounds, 2, [])).toBe(rounds);
    expect(withGenerated(rounds, 10, rounds)).toBe(rounds);
  });
});
