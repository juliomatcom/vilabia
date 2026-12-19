import { THEMES } from '@/lib/domain/phrases';
import { acceptGenerated, promptFor } from './generate';
import { shuffle } from './shared';

const theme = THEMES[0]!;

describe('promptFor', () => {
  it('asks for ten everyday Spanish sentences of 3–7 words with examples and avoidance', () => {
    const examples = theme.sentences.slice(0, 5);
    const avoid = ['No quiero repetir esta frase.'];
    const prompt = promptFor(theme, examples, avoid);

    expect(prompt).toContain('10 frases');
    expect(prompt).toContain('español de España');
    expect(prompt).toContain('3 a 7 palabras');
    expect(prompt).toContain(`Tema: ${theme.label}`);
    examples.forEach((example) => expect(prompt).toContain(example));
    avoid.forEach((sentence) => expect(prompt).toContain(sentence));
  });

  it('omits the avoidance block when there is nothing to avoid', () => {
    const prompt = promptFor(theme, theme.sentences.slice(0, 5), []);
    expect(prompt).not.toContain('No repitas');
  });
});

describe('acceptGenerated', () => {
  it('strips numbering, bullets, quotes and bold, and keeps 3–8 word lines', () => {
    const raw = [
      '1. "Hola amigo mío."',
      '- **Nos vemos mañana.**',
      '• «¿Qué tal estás?»',
      '2) Luego te llamo.',
      '3) Solo dos.',
      '4) Esta frase tiene demasiadas palabras para que la acceptemos aquí.',
    ].join('\n');

    expect(acceptGenerated(raw, { seen: [] })).toEqual([
      'Hola amigo mío.',
      'Nos vemos mañana.',
      '¿Qué tal estás?',
      'Luego te llamo.',
    ]);
  });

  it('rejects lines ending in a colon, invalid characters and punctuation-only lines', () => {
    const raw = [
      'Frases para practicar:',
      'Hola amigo 123.',
      'Hola 😀 amigo mío.',
      '...',
      'Hola amigo mío.',
    ].join('\n');

    expect(acceptGenerated(raw, { seen: [] })).toEqual(['Hola amigo mío.']);
  });

  it('rejects duplicates, seen sentences and viseme-identical lines', () => {
    const raw = [
      'Mi gato come pescado.',
      'Mi gato come pescado.',
      'Mi gato come pescado!',
      'Hola amigo mío.',
      'Ola amigo mío.',
      'Luego te llamo.',
    ].join('\n');

    expect(acceptGenerated(raw, { seen: ['Luego te llamo.'] })).toEqual([
      'Mi gato come pescado.',
      'Hola amigo mío.',
    ]);
  });

  it('accepts a generated line once and rejects a later viseme-identical one', () => {
    const raw = ['Vamos a la playa.', 'Bamos a la playa.', 'Nos vemos mañana.'].join('\n');
    expect(acceptGenerated(raw, { seen: [] })).toEqual(['Vamos a la playa.', 'Nos vemos mañana.']);
  });

  it('leaves no duplicate in the accepted list', () => {
    const raw = ['Hola amigo mío.', 'hola amigo mío.', 'Hola amigo mío!'].join('\n');
    expect(acceptGenerated(raw, { seen: [] })).toEqual(['Hola amigo mío.']);
  });

  it('rejects an unaccented interrogative right after ¿, in any case and as a whole word', () => {
    const raw = [
      '¿Donde está el baño?',
      '¿Que tal tu día?',
      '¿Cuando vienes a casa?',
      '¿Como estás hoy?',
      '¿Quien llama a la puerta?',
      '¿Quienes vienen mañana?',
      '¿Cual te gusta más?',
      '¿Cuales quieres llevarte?',
      '¿Cuanto cuesta la entrada?',
      '¿Cuanta agua queda?',
      '¿Cuantos años tienes?',
      '¿Cuantas sillas hay?',
      '¿COMO estás hoy?',
      '¿Dónde está el baño?',
      '¿Qué tal tu día?',
      '¿Cómo estás hoy?',
      'Dime donde vives tú.',
      '¿A que hora vienes?',
    ].join('\n');

    expect(acceptGenerated(raw, { seen: [] })).toEqual([
      '¿Dónde está el baño?',
      '¿Qué tal tu día?',
      '¿Cómo estás hoy?',
      'Dime donde vives tú.',
      '¿A que hora vienes?',
    ]);
  });

  it('shuffles themes without changing the pool', () => {
    const pool = [...theme.sentences];
    const chosen = shuffle(pool, Math.random).slice(0, 5);
    expect(chosen).toHaveLength(5);
    expect(new Set(chosen).size).toBe(5);
    expect(pool).toEqual([...theme.sentences]);
  });
});
