import { toPhonemes } from '@/lib/g2p';
import { toVisemes } from '@/lib/viseme';
import {
  LEAD_IN_MS,
  TAIL_MS,
  durationMs,
  toTimeline,
  toWordSpans,
  type TimingOptions,
} from './index';

const timeline = (text: string, options?: TimingOptions) =>
  toTimeline(toVisemes(toPhonemes(text)), options);

const codes = (text: string, options?: TimingOptions) =>
  timeline(text, options).map((entry) => entry.viseme);

const wordSpans = (text: string, options?: TimingOptions) =>
  toWordSpans(toVisemes(toPhonemes(text)), options);

describe('shape of the timeline', () => {
  it('frames the word in rest', () => {
    expect(codes('pala')).toEqual(['REST', 'BILABIAL', 'A', 'DENTAL', 'A', 'REST']);
  });

  it('is contiguous — every entry starts where the last one ended', () => {
    timeline('pingüino').reduce((previousEnd, entry) => {
      expect(entry.startMs).toBe(previousEnd);
      expect(entry.endMs).toBeGreaterThan(entry.startMs);
      return entry.endMs;
    }, 0);
  });

  it('holds a repeated viseme once instead of twice', () => {
    expect(codes('innato')).toEqual(['REST', 'I', 'DENTAL', 'A', 'DENTAL', 'O', 'REST']);
  });

  it('returns nothing for empty input', () => {
    expect(timeline('')).toEqual([]);
    expect(durationMs([])).toBe(0);
  });
});

describe('word boundaries', () => {
  it('rests between words so the learner can group syllables', () => {
    expect(codes('gato negro')).toEqual([
      'REST',
      'VELAR',
      'A',
      'DENTAL',
      'O',
      'REST',
      'DENTAL',
      'E',
      'VELAR',
      'DENTAL',
      'O',
      'REST',
    ]);
  });

  it('never merges a viseme across a word boundary', () => {
    const entries = timeline('casa alta');
    expect(entries.filter((entry) => entry.viseme === 'REST')).toHaveLength(3);
  });

  it('can be switched off, leaving only the rest that frames the clip', () => {
    const entries = timeline('gato negro', { interWordMs: 0 });
    expect(entries.filter((entry) => entry.viseme === 'REST')).toHaveLength(2);
  });
});

describe('stress', () => {
  it('holds the stressed vowel longer than the same unstressed vowel', () => {
    const [, , stressed, , unstressed] = timeline('pala');
    const held = (entry: { startMs: number; endMs: number }) => entry.endMs - entry.startMs;
    expect(held(stressed!)).toBeGreaterThan(held(unstressed!));
  });
});

describe('speed', () => {
  it('halves the clip at x2', () => {
    expect(durationMs(timeline('pingüino', { speed: 2 }))).toBeCloseTo(
      durationMs(timeline('pingüino')) / 2,
      -0.5,
    );
  });

  it('doubles the clip at x0.5', () => {
    expect(durationMs(timeline('pingüino', { speed: 0.5 }))).toBeCloseTo(
      durationMs(timeline('pingüino')) * 2,
      -0.5,
    );
  });

  it('leaves the viseme sequence untouched', () => {
    expect(codes('pingüino', { speed: 2 })).toEqual(codes('pingüino'));
  });

  it('rejects a speed of zero or less', () => {
    expect(() => timeline('pala', { speed: 0 })).toThrow(RangeError);
  });
});

describe('word spans', () => {
  it('gives one span per word, in order, spanning the whole clip', () => {
    const spans = wordSpans('gato negro');
    expect(spans.map((span) => span.wordIndex)).toEqual([0, 1]);
    expect(spans[0]!.startMs).toBe(LEAD_IN_MS);
    expect(spans[1]!.startMs).toBeGreaterThan(spans[0]!.endMs);
    expect(spans[1]!.endMs).toBe(durationMs(timeline('gato negro')) - TAIL_MS);
  });

  it('scales with speed like the timeline it comes from', () => {
    const base = wordSpans('gato negro');
    const fast = wordSpans('gato negro', { speed: 2 });
    expect(fast[1]!.endMs).toBeCloseTo(base[1]!.endMs / 2, -0.5);
  });
});

describe('what timing recovers that visemes lose', () => {
  it('separates pero from perro by duration, though they share every viseme', () => {
    expect(codes('perro')).toEqual(codes('pero'));
    expect(durationMs(timeline('perro'))).toBeGreaterThan(durationMs(timeline('pero')));
  });
});
