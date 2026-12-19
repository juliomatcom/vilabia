import { FIND_SENTENCES, ORDER_SENTENCES, THEMES } from '@/lib/domain/phrases';
import {
  DIFFICULTY_RANGE,
  levelExaggeration,
  MAX_LEVEL,
  MIN_LEVEL,
} from '@/lib/application/games/adivina/level';

export type Rng = () => number;

export const shuffle = <T>(items: readonly T[], rng: Rng): readonly T[] =>
  items
    .map((item) => ({ item, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

export type Token = {
  readonly id: number;
  readonly text: string;
};

// Lowercased: a capital would single a chip out (the first word, a name).
export const tokenize = (sentence: string): readonly Token[] =>
  sentence
    .split(/\s+/u)
    .map((word) => word.replace(/[.,;:¿?¡!«»"]/gu, ''))
    .filter((word) => word.length > 0)
    .map((word, id) => ({ id, text: word.toLocaleLowerCase('es') }));

export const wordCount = (sentence: string): number => tokenize(sentence).length;

export const MIN_SENTENCE_WORDS = 3;
export const ROUNDS_PER_SESSION = 10;

export const LARGAS_THEME = 'frases-largas';
export type GameThemeId = string;

export const THEME_CHOICES: readonly { readonly id: GameThemeId; readonly label: string }[] = [
  ...THEMES.map(({ id, label }) => ({ id, label })),
  { id: LARGAS_THEME, label: 'Frases largas' },
];

export const DEFAULT_THEME: GameThemeId = THEME_CHOICES[0]?.id ?? LARGAS_THEME;

const unique = (items: readonly string[]): readonly string[] =>
  items.filter((item, index) => items.indexOf(item) === index);

export const themeSentences = (theme: GameThemeId): readonly string[] =>
  theme === LARGAS_THEME
    ? unique([...ORDER_SENTENCES, ...FIND_SENTENCES.map((entry) => entry.target)])
    : (THEMES.find((candidate) => candidate.id === theme)?.sentences ?? []);

// The sentence games walk an authored list, not a 25-level curve: their progress (0 to 1)
// is laid onto the word game's levels so exaggeration falls the same way.
export const phraseExaggeration = (progress: number, difficultyOffset: number): number =>
  levelExaggeration(MIN_LEVEL + progress * (MAX_LEVEL - MIN_LEVEL) + difficultyOffset);

export const progressOf = (index: number, count: number): number =>
  count <= 1 ? 0 : Math.min(1, Math.max(0, index / (count - 1)));

export const voiceAllowed = (difficultyOffset: number): boolean =>
  difficultyOffset < DIFFICULTY_RANGE.hardest;

export type ChoicePhase = 'playing' | 'correct' | 'wrong';

export type ChoiceRound = {
  readonly target: string;
  readonly options: readonly string[];
};

export const choiceRound = (target: string, cards: readonly string[], rng: Rng): ChoiceRound => ({
  target,
  options: shuffle(cards, rng),
});
