import { SHAPES } from '@/lib/domain/mouth';
import { articulate, frameAt, clockStart, voiceCue, voiceFits } from './index';

describe('articulate', () => {
  it('turns text into a framed, timed clip', () => {
    const clip = articulate('pala');
    expect(clip.words.map((word) => word.text)).toEqual(['pala']);
    expect(clip.timeline.map((entry) => entry.phoneme ?? 'REST')).toEqual([
      'REST',
      'p',
      'a',
      'l',
      'a',
      'REST',
    ]);
    expect(clip.totalMs).toBe(clip.timeline[clip.timeline.length - 1]!.endMs);
  });

  it('halves every duration at double speed', () => {
    expect(articulate('pala', { speed: 2 }).totalMs).toBeCloseTo(
      articulate('pala').totalMs / 2,
      -1,
    );
  });
});

describe('holdMs', () => {
  it.each([0.5, 2])('holds a lone vowel for 2500 ms at speed %s', (speed) => {
    const clip = articulate('a', { speed, holdMs: 2500 });
    const vowel = clip.timeline.find((entry) => entry.viseme === 'A');

    expect(vowel).toBeDefined();
    expect(vowel!.endMs - vowel!.startMs).toBe(2500);
  });
});

describe('sounds', () => {
  it('builds the clip from exactly those phonemes as one stressed syllable', () => {
    const clip = articulate('pala', { sounds: ['k', 'θ'] });

    expect(clip.words).toEqual([
      { text: 'pala', syllables: [{ phonemes: ['k', 'θ'], stressed: true }] },
    ]);
    expect(
      clip.timeline.filter((entry) => entry.viseme !== 'REST').map((entry) => entry.phoneme),
    ).toEqual(['k', 'θ']);
  });
});

describe('frameAt', () => {
  const clip = articulate('pala');
  const p = clip.timeline[1]!;

  it('shows the sound held in the middle of its block', () => {
    const frame = frameAt(clip, (p.startMs + p.endMs) / 2);
    expect(frame.sound).toBe('p');
    expect(frame.viseme).toBe('BILABIAL');
    expect(frame.shape).toEqual(SHAPES.p);
  });
});

describe('voice', () => {
  const clip = articulate('gato negro');

  it('fits any clip while the voice is unmeasured', () => {
    expect(voiceFits(clip, undefined)).toBe(true);
  });

  it('says the whole sentence in one utterance', () => {
    expect(voiceCue(clip, 0)).toEqual({
      cue: {
        text: 'gato negro',
        syllables: expect.any(Number),
        targetMs: clip.speech.endMs - clip.speech.startMs,
      },
      wordMs: clip.wordSpans[0]!.startMs,
      restMs: clip.wordSpans[0]!.startMs,
    });
  });

  it('keeps the intonation marks and drops the pauses the mouth does not make', () => {
    const say = (text: string) => voiceCue(articulate(text), 0).cue?.text;
    expect(say('¿Qué tal, María?')).toBe('¿Qué tal María?');
    expect(say('Luego te llamo.')).toBe('Luego te llamo.');
  });

  it('says the interrupted word again when resuming, and nothing once all is said', () => {
    const second = clip.wordSpans[1]!;
    const resumed = voiceCue(clip, second.startMs + 10);
    expect(resumed.cue?.text).toBe('negro');
    expect(resumed.wordMs).toBe(second.startMs);
    expect(voiceCue(clip, clip.totalMs).cue).toBeUndefined();
  });

  it.each([0, 90, 274, 500])('moves the lips just before a sound %i ms away', (soundDelayMs) => {
    const plan = voiceCue(clip, 0);
    const { positionMs, waitMs } = clockStart(plan, { soundDelayMs, mouthLeadMs: 30 });
    expect(waitMs + plan.wordMs - positionMs).toBe(soundDelayMs - 30);
  });
});
