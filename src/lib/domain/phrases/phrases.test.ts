import { FIND_SENTENCES, ORDER_SENTENCES, PHRASE_CREDITS, SYLLABLE_GROUPS, THEMES } from './index';

const blank = (text: string): boolean => text.trim().length === 0;
const duplicates = (items: readonly string[]): readonly string[] =>
  items.filter((item, index) => items.indexOf(item) !== index);

describe('phrases por sílaba', () => {
  it('keeps the document’s twenty-one groups in order', () => {
    expect(SYLLABLE_GROUPS).toHaveLength(21);
    expect(SYLLABLE_GROUPS[0]?.syllables[0]).toBe('ba');
    expect(SYLLABLE_GROUPS.at(-1)?.syllables[0]).toBe('ga');
  });

  it('holds no empty syllable or sentence', () => {
    expect(SYLLABLE_GROUPS.filter((group) => group.syllables.length === 0)).toEqual([]);
    expect(SYLLABLE_GROUPS.flatMap((group) => group.sentences).filter(blank)).toEqual([]);
    expect(SYLLABLE_GROUPS.flatMap((group) => group.syllables).filter(blank)).toEqual([]);
  });

  it('gives every group at least two sentences to choose between', () => {
    expect(SYLLABLE_GROUPS.filter((group) => group.sentences.length < 2)).toEqual([]);
  });

  it('repeats no sentence within a group', () => {
    expect(SYLLABLE_GROUPS.flatMap((group) => duplicates(group.sentences))).toEqual([]);
  });

  it('fixes the authored typos', () => {
    expect(SYLLABLE_GROUPS[3]?.sentences).toContain('Lola está sola.');
    expect(SYLLABLE_GROUPS[13]?.sentences).toContain('Pepe chuta la pelota.');
    expect(SYLLABLE_GROUPS[12]?.sentences).toContain('El bebé llora y ríe.');
    expect(ORDER_SENTENCES).toContain('Yo no sabía quién era mi nueva vecina.');
  });
});

describe('themes', () => {
  it('holds ten themes of forty distinct, non-empty sentences', () => {
    expect(THEMES).toHaveLength(10);
    THEMES.forEach((theme) => {
      expect(theme.id.length).toBeGreaterThan(0);
      expect(theme.label.length).toBeGreaterThan(0);
      expect(theme.sentences).toHaveLength(40);
      expect(theme.sentences.filter(blank)).toEqual([]);
      expect(duplicates(theme.sentences)).toEqual([]);
    });
  });
});

describe('encuentra la frase', () => {
  it('keeps only the selected slides of both decks, frases_1 first', () => {
    const slides = (deck: 'frases_1' | 'frases_2'): readonly number[] =>
      FIND_SENTENCES.filter((entry) => entry.deck === deck)
        .map((entry) => entry.slide)
        .sort((a, b) => a - b);
    expect(FIND_SENTENCES).toHaveLength(18);
    expect(FIND_SENTENCES.slice(0, 8).every((entry) => entry.deck === 'frases_1')).toBe(true);
    expect(slides('frases_1')).toEqual([1, 2, 3, 5, 6, 7, 12, 15]);
    expect(slides('frases_2')).toEqual([1, 2, 3, 6, 8, 9, 10, 13, 22, 24]);
  });

  it('gives every entry four distinct, non-empty cards', () => {
    expect(FIND_SENTENCES.filter((entry) => entry.cards.length !== 4)).toEqual([]);
    expect(FIND_SENTENCES.flatMap((entry) => entry.cards).filter(blank)).toEqual([]);
    expect(FIND_SENTENCES.flatMap((entry) => duplicates(entry.cards))).toEqual([]);
  });

  it('has every target among its own cards', () => {
    expect(FIND_SENTENCES.filter((entry) => !entry.cards.includes(entry.target))).toEqual([]);
  });
});

describe('ordena la frase', () => {
  it('holds twenty distinct, non-empty sentences of several words', () => {
    expect(ORDER_SENTENCES).toHaveLength(20);
    expect(ORDER_SENTENCES.filter(blank)).toEqual([]);
    expect(duplicates(ORDER_SENTENCES)).toEqual([]);
    expect(ORDER_SENTENCES.filter((sentence) => sentence.split(/\s+/u).length < 3)).toEqual([]);
  });
});

describe('credits', () => {
  it('names the authors of every set', () => {
    expect(PHRASE_CREDITS.encuentraFrase).toContain('Alberto Abarca');
    expect(PHRASE_CREDITS.ordena).toContain('Alberto Abarca');
    expect(PHRASE_CREDITS.porSilaba).toContain('Cristina Vega');
    expect(PHRASE_CREDITS.porSilaba).toContain('Goretti Rodríguez');
  });
});
