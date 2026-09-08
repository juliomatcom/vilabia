import { act, renderHook } from '@testing-library/react';
import { CALIBRATION_WORDS, rateFor, type VoiceInfo } from '@/lib/speech';
import {
  SILENT_SPEAKER,
  setMuted,
  useMuted,
  useVoice,
  type SpeakRequest,
  type Speaker,
} from './voice';

const MONICA: VoiceInfo = { name: 'Mónica', lang: 'es-ES', localService: true };
const SAMANTHA: VoiceInfo = { name: 'Samantha', lang: 'en-US', localService: true };
const SPANISH: readonly VoiceInfo[] = [MONICA];
const ENGLISH: readonly VoiceInfo[] = [SAMANTHA];

const FLO = { syllablesPerSecond: 6.12, overheadMs: 328 };
const PALA = { text: 'pala', syllables: 2, targetMs: 490 };

const fakeSpeaker = (voices = SPANISH) => {
  const spoken: SpeakRequest[] = [];
  const cancels = { count: 0 };
  const speaker: Speaker = {
    supported: true,
    voices: () => voices,
    subscribe: () => () => {},
    speak: (request) => {
      spoken.push(request);
    },
    cancel: () => {
      cancels.count += 1;
    },
  };
  return { speaker, spoken, cancels, last: () => spoken[spoken.length - 1]! };
};

const syllablesOf = (text: string): number =>
  CALIBRATION_WORDS.find((word) => word.text === text)?.syllables ?? PALA.syllables;

/** Answers the pending utterance as a real voice of this pace and overhead would. */
const reply = (request: SpeakRequest) => {
  act(() => request.onStart());
  act(() =>
    jest.advanceTimersByTime(
      FLO.overheadMs + (syllablesOf(request.text) / (FLO.syllablesPerSecond * request.rate)) * 1000,
    ),
  );
  act(() => request.onEnd());
};

const measured = (fake: ReturnType<typeof fakeSpeaker>, speak: () => boolean) => {
  act(() => {
    speak();
  });
  CALIBRATION_WORDS.forEach(() => reply(fake.last()));
};

describe('useVoice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => jest.useRealTimers());

  it('says nothing the first time a voice is used, and measures it in silence instead', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));

    let spoke = true;
    act(() => {
      spoke = result.current.speak(PALA);
    });

    expect(spoke).toBe(false);
    expect(fake.spoken).toHaveLength(1);
    expect(fake.last().volume).toBe(0);
    expect(fake.last().text).toBe(CALIBRATION_WORDS[0]!.text);
    expect(result.current.measuring).toBe(true);
  });

  it('measures on two words of different lengths, then knows the voice', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));

    measured(fake, () => result.current.speak(PALA));

    expect(fake.spoken.map((request) => request.text)).toEqual(
      CALIBRATION_WORDS.map((word) => word.text),
    );
    expect(result.current.measuring).toBe(false);
    expect(result.current.pace?.syllablesPerSecond).toBeCloseTo(FLO.syllablesPerSecond, 1);
    expect(result.current.pace?.overheadMs).toBeCloseTo(FLO.overheadMs, 0);
  });

  it('speaks the clip at the rate its own measurement asks for', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker, volume: 0.4 }));

    measured(fake, () => result.current.speak(PALA));
    let spoke = false;
    act(() => {
      spoke = result.current.speak(PALA);
    });
    expect(spoke).toBe(true);

    expect(fake.last().text).toBe('pala');
    expect(fake.last().volume).toBe(0.4);
    expect(fake.last().rate).toBeCloseTo(rateFor({ ...PALA, pace: result.current.pace }), 5);
  });

  it('gives the same clip the same rate however many times it is played', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));

    measured(fake, () => result.current.speak(PALA));
    const rates = [...Array(5)].map(() => {
      act(() => {
        result.current.speak(PALA);
      });
      const { rate } = fake.last();
      reply(fake.last());
      return rate;
    });

    expect(new Set(rates).size).toBe(1);
  });

  it('measures a voice once and never again, even across mounts', () => {
    const fake = fakeSpeaker();
    const first = renderHook(() => useVoice({ speaker: fake.speaker }));
    measured(fake, () => first.result.current.speak(PALA));
    const passes = fake.spoken.length;

    const second = renderHook(() => useVoice({ speaker: fake.speaker }));
    act(() => {
      second.result.current.speak(PALA);
    });

    expect(fake.spoken).toHaveLength(passes + 1);
    expect(fake.last().volume).toBe(1);
  });

  it('stays silent when disabled, when muted, and with no Spanish voice', () => {
    const fake = fakeSpeaker();
    const off = renderHook(() => useVoice({ enabled: false, speaker: fake.speaker }));
    const muted = renderHook(() => useVoice({ volume: 0, speaker: fake.speaker }));
    const foreign = renderHook(() => useVoice({ speaker: fakeSpeaker(ENGLISH).speaker }));

    expect(off.result.current.speak(PALA)).toBe(false);
    expect(muted.result.current.speak(PALA)).toBe(false);
    expect(foreign.result.current.speak(PALA)).toBe(false);
    expect(fake.spoken).toHaveLength(0);
  });

  it('reports no support instead of throwing where the API is absent', () => {
    const { result } = renderHook(() => useVoice({ speaker: SILENT_SPEAKER }));

    expect(result.current.supported).toBe(false);
    expect(result.current.speak(PALA)).toBe(false);
  });

  it('learns what the engine takes to start speaking', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));

    result.current.speak(PALA);
    act(() => jest.advanceTimersByTime(200));
    act(() => fake.last().onStart());

    expect(result.current.latencyMs).toBe(200);
  });

  it('cancels through to the speaker', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));

    result.current.cancel();

    expect(fake.cancels.count).toBe(1);
  });

  it('keeps what it measured for the next session', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));
    measured(fake, () => result.current.speak(PALA));

    const later = renderHook(() => useVoice({ speaker: fakeSpeaker().speaker }));

    expect(later.result.current.pace?.syllablesPerSecond).toBeCloseTo(FLO.syllablesPerSecond, 1);
  });

  it('forgets a voice on request, since samples belong to one voice', () => {
    const fake = fakeSpeaker();
    const { result } = renderHook(() => useVoice({ speaker: fake.speaker }));
    measured(fake, () => result.current.speak(PALA));

    act(() => result.current.forget());

    expect(result.current.pace).toBeUndefined();
  });
});

describe('useMuted', () => {
  beforeEach(() => {
    localStorage.clear();
    setMuted(false);
    localStorage.clear();
  });

  it('starts unmuted', () => {
    const { result } = renderHook(() => useMuted());

    expect(result.current[0]).toBe(false);
  });

  it('shares one value across every reader', () => {
    const a = renderHook(() => useMuted());
    const b = renderHook(() => useMuted());

    act(() => a.result.current[1](true));

    expect(a.result.current[0]).toBe(true);
    expect(b.result.current[0]).toBe(true);
  });

  it('persists the choice for the next session', () => {
    const { result } = renderHook(() => useMuted());

    act(() => result.current[1](true));

    expect(localStorage.getItem('vilabia.voice.muted')).toBe('1');
  });
});
