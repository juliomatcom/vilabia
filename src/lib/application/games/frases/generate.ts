import { toPhonemes } from '@/lib/domain/g2p';
import type { PhraseTheme } from '@/lib/domain/phrases';
import { toVisemeCodes } from '@/lib/domain/viseme';
import { wordCount } from './shared';

const ALLOWED = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.,;:¿?¡!«»"'()\-–—…]+$/u;
const LEADING = /^(?:[-*•–—]\s*|\d+\s*[.):\-]\s*)/u;
const UNACCENTED_QUESTION =
  /¿\s*(?:que|donde|cuando|como|quien|quienes|cual|cuales|cuanto|cuanta|cuantos|cuantas)(?!\p{L})/iu;

const keyOf = (sentence: string): string =>
  sentence.toLocaleLowerCase('es').replace(/\s+/gu, ' ').trim();

const visemesOf = (sentence: string): string => toVisemeCodes(toPhonemes(sentence)).join('|');

const cleanLine = (raw: string): string => {
  let line = raw
    .replace(/\*\*/gu, '')
    .replace(/[«»"“”‘’']/gu, '')
    .trim();
  let previous = '';
  while (line !== previous) {
    previous = line;
    line = line.replace(LEADING, '').trim();
  }
  return line.replace(/\s+/gu, ' ').trim();
};

export const promptFor = (
  theme: PhraseTheme,
  examples: readonly string[],
  avoid: readonly string[],
): string =>
  [
    'Escribe 10 frases cotidianas en español de España, de 3 a 7 palabras cada una, una por línea, sin numerar y sin explicaciones.',
    `Tema: ${theme.label}.`,
    '',
    'Ejemplos del tema:',
    ...examples,
    ...(avoid.length > 0 ? ['', 'No repitas estas frases:', ...avoid] : []),
  ].join('\n');

export const acceptGenerated = (
  raw: string,
  { seen }: { readonly seen: readonly string[] },
): readonly string[] => {
  const seenKeys = seen.map(keyOf);
  const seenVisemes = seen.map(visemesOf);

  return raw
    .split(/\r?\n/u)
    .map(cleanLine)
    .reduce<readonly string[]>((accepted, line) => {
      if (line.length === 0 || line.endsWith(':')) return accepted;
      if (!ALLOWED.test(line)) return accepted;
      if (UNACCENTED_QUESTION.test(line)) return accepted;
      const words = wordCount(line);
      if (words < 3 || words > 8) return accepted;
      const key = keyOf(line);
      if (seenKeys.includes(key) || accepted.some((item) => keyOf(item) === key)) {
        return accepted;
      }
      const visemes = visemesOf(line);
      if (seenVisemes.includes(visemes) || accepted.some((item) => visemesOf(item) === visemes)) {
        return accepted;
      }
      return [...accepted, line];
    }, []);
};
