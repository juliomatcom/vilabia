import { OPENING, QUESTIONS, isQuestion, type Kind, type Turn } from './index';

export const TOPICS: readonly string[] = [
  'Comida',
  'Familia',
  'Animales',
  'Vacaciones',
  'Música',
  'Películas',
];

export const WARM_UP_WORDS: readonly string[] = [
  'Hola',
  'Mamá',
  'Café',
  'Luna',
  'Familia',
  'Pelota',
  'Foto',
  'Playa',
  'Amigo',
  'Uva',
  'Paloma',
  'Chocolate',
];

export const TEXT_SIZES: readonly number[] = [18, 20, 24, 28, 34];
export const DEFAULT_TEXT_SIZE = 20;

export const parseTextSize = (raw: string | null): number => {
  const value = Number(raw);
  return TEXT_SIZES.includes(value) ? value : DEFAULT_TEXT_SIZE;
};

export const smallerTextSize = (size: number): number => {
  const smaller = TEXT_SIZES.filter((candidate) => candidate < size);
  return smaller[smaller.length - 1] ?? size;
};

export const largerTextSize = (size: number): number => {
  const larger = TEXT_SIZES.find((candidate) => candidate > size);
  return larger ?? size;
};

export const initialTurns = (): readonly Turn[] => [
  { line: OPENING, hinted: false, kind: 'question' },
];

export const answerLatest = (turns: readonly Turn[], answer: string): readonly Turn[] => {
  const last = turns.length - 1;
  return turns.map((turn, index) => (index === last ? { ...turn, answer } : turn));
};

export const appendLine = (
  turns: readonly Turn[],
  { line, kind }: { readonly line: string; readonly kind: Kind },
): readonly Turn[] => [...turns, { line, kind, hinted: false }];

export const simplifyLatest = (turns: readonly Turn[], line: string): readonly Turn[] => {
  const last = turns.length - 1;
  return turns.map((turn, index) =>
    index === last ? { ...turn, line, earlier: [...(turn.earlier ?? []), turn.line] } : turn,
  );
};

export const hintTurn = (turns: readonly Turn[], index: number): readonly Turn[] => {
  const latest = turns.length - 1;
  if (index !== latest || turns[index]?.answer !== undefined) return turns;
  return turns.map((turn, at) => (at === index ? { ...turn, hinted: true } : turn));
};

export const isFinished = (turns: readonly Turn[]): boolean => {
  const answer = turns.at(-1)?.answer;
  return turns.length > QUESTIONS && answer !== undefined && !isQuestion(answer);
};
