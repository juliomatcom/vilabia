import { OPENING, type Turn } from './index';
import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZES,
  TOPICS,
  answerLatest,
  appendLine,
  hintTurn,
  initialTurns,
  isFinished,
  largerTextSize,
  parseTextSize,
  smallerTextSize,
} from './session';

const opening: Turn = { line: OPENING, hinted: false, kind: 'question' };

describe('conversation session helpers', () => {
  it('offers the six fixed topics in order', () => {
    expect(TOPICS).toEqual(['Comida', 'Familia', 'Animales', 'Vacaciones', 'Música', 'Películas']);
  });

  it('uses five text sizes from 18 to 34 and defaults to 20', () => {
    expect(TEXT_SIZES).toEqual([18, 20, 24, 28, 34]);
    expect(DEFAULT_TEXT_SIZE).toBe(20);
    expect(parseTextSize(null)).toBe(20);
    expect(parseTextSize('nope')).toBe(20);
    expect(parseTextSize('21')).toBe(20);
    expect(parseTextSize('28')).toBe(28);
  });

  it('steps text size and stops at each end', () => {
    expect(largerTextSize(18)).toBe(20);
    expect(largerTextSize(20)).toBe(24);
    expect(largerTextSize(34)).toBe(34);
    expect(smallerTextSize(34)).toBe(28);
    expect(smallerTextSize(20)).toBe(18);
    expect(smallerTextSize(18)).toBe(18);
  });

  it('starts a chat with the opening as a question without an answer', () => {
    expect(initialTurns()).toEqual([opening]);
  });

  it('records the answer on the latest turn only', () => {
    const turns = [opening, { line: '¿Qué tal?', hinted: false, kind: 'question' as const }];
    const answered = answerLatest(turns, 'Comida');
    expect(answered[0]?.answer).toBeUndefined();
    expect(answered[1]?.answer).toBe('Comida');
    expect(turns[1]?.answer).toBeUndefined();
  });

  it('appends generated lines as unhinted turns with their kind', () => {
    expect(appendLine([opening], { line: 'Esa película es muy bonita.', kind: 'comment' })).toEqual(
      [opening, { line: 'Esa película es muy bonita.', kind: 'comment', hinted: false }],
    );
  });

  it('hints only the latest unanswered line', () => {
    const turns: readonly Turn[] = [
      opening,
      { line: '¿Qué tal?', hinted: false, kind: 'question' },
    ];
    expect(hintTurn(turns, 0)[0]?.hinted).toBe(false);
    expect(hintTurn(turns, 1)[1]?.hinted).toBe(true);
    expect(hintTurn(answerLatest(turns, 'Bien'), 1)[1]?.hinted).toBe(false);
  });

  it('finishes only after the sixth AI line is answered', () => {
    const five = [
      opening,
      ...Array.from({ length: 5 }, () => ({
        line: '¿Qué tal?',
        hinted: false,
        kind: 'question' as const,
        answer: 'Bien',
      })),
    ];
    expect(isFinished(answerLatest(five, 'Bien'))).toBe(false);
    expect(isFinished([...five, { line: 'Muy bien.', hinted: false, kind: 'comment' }])).toBe(
      false,
    );
    const six = [...five, { line: 'Muy bien.', hinted: false, kind: 'comment' as const }];
    expect(isFinished(answerLatest(six, 'Gracias'))).toBe(true);
    expect(isFinished(answerLatest(six, '¿Y a ti?'))).toBe(false);
  });
});
