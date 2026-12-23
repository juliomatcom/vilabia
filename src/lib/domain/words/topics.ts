import { MAX_SPELLED, spellNumber } from './numbers';
import topics from './topics.json';

export type Topic = {
  readonly id: string;
  readonly label: string;
  /** Easiest first: the order is the game's difficulty curve. */
  readonly words: readonly string[];
  /** Words in one session; fewer than `words` means the session is drawn from them. */
  readonly size: number;
};

export const NUMBERS_TOPIC = 'numeros';
const NUMBERS_PER_SESSION = 10;

const NUMBERS = Array.from({ length: MAX_SPELLED + 1 }, (_, value) => spellNumber(value));

export const TOPICS: readonly Topic[] = topics.map((topic) =>
  topic.id === NUMBERS_TOPIC
    ? { ...topic, words: NUMBERS, size: NUMBERS_PER_SESSION }
    : { ...topic, size: topic.words.length },
);
