import { toPhonemes } from '@/lib/domain/g2p';
import { TOPICS } from './topics';

describe('word topics', () => {
  it('names every topic once', () => {
    expect(new Set(TOPICS.map((topic) => topic.id)).size).toBe(TOPICS.length);
  });

  it.each(TOPICS.map((topic) => [topic.id, topic.words] as const))(
    '%s has distinct words the mouth can say',
    (_, words) => {
      expect(new Set(words).size).toBe(words.length);
      words.forEach((word) => {
        expect(word).toMatch(/^\p{L}+( \p{L}+)*$/u);
        expect(toPhonemes(word).length).toBeGreaterThan(0);
      });
    },
  );
});
