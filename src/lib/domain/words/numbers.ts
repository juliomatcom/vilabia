const BELOW_THIRTY = [
  'cero',
  'uno',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
  'once',
  'doce',
  'trece',
  'catorce',
  'quince',
  'dieciséis',
  'diecisiete',
  'dieciocho',
  'diecinueve',
  'veinte',
  'veintiuno',
  'veintidós',
  'veintitrés',
  'veinticuatro',
  'veinticinco',
  'veintiséis',
  'veintisiete',
  'veintiocho',
  'veintinueve',
];

const TENS = ['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];

const HUNDREDS = [
  'ciento',
  'doscientos',
  'trescientos',
  'cuatrocientos',
  'quinientos',
  'seiscientos',
  'setecientos',
  'ochocientos',
  'novecientos',
];

export const MAX_SPELLED = 1000;

/** A whole number from 0 to `MAX_SPELLED` in Spanish words. */
export const spellNumber = (value: number): string => {
  if (value < 30) return BELOW_THIRTY[value]!;
  if (value < 100) {
    const tens = TENS[Math.floor(value / 10) - 3]!;
    return value % 10 === 0 ? tens : `${tens} y ${BELOW_THIRTY[value % 10]}`;
  }
  if (value === 100) return 'cien';
  if (value === MAX_SPELLED) return 'mil';
  const hundreds = HUNDREDS[Math.floor(value / 100) - 1]!;
  return value % 100 === 0 ? hundreds : `${hundreds} ${spellNumber(value % 100)}`;
};
