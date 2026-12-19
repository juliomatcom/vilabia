import { SYLLABLE_GROUPS } from '@/lib/domain/phrases';
import {
  DEFAULT_DIFFICULTY,
  DEFAULT_SPEED,
  EMPTY_PROGRESS,
  SYLLABLE_KEYS,
  THEMED_LEVEL_TOTAL,
  adivinaPassed,
  advanceAdivina,
  advanceTema,
  completeSilaba,
  emptyProgress,
  getLastThemeInProgress,
  getThemeProgress,
  hasProgress,
  isThemeStarted,
  openSilaba,
  parseProgress,
  parseProgressJson,
  setDificultad,
  setVelocidad,
  syllableIndexOf,
  syllableKey,
  themeRoundCount,
  themedLevelsPassed,
} from './index';

const firstGroup = SYLLABLE_GROUPS[0]!;
const fifthGroup = SYLLABLE_GROUPS[5]!;

describe('emptyProgress / parseProgress', () => {
  it('starts with every game, theme and setting empty', () => {
    const data = emptyProgress();
    expect(data.version).toBe(1);
    expect(data.adivina).toEqual({ level: 1, completed: false });
    expect(data.silabas).toEqual({ completed: [], current: null });
    expect(data.ultimoTema).toEqual({
      'que-frase-dijo': null,
      'ordena-la-frase': null,
      'construye-la-frase': null,
    });
    expect(data.ajustes['adivina-la-palabra']).toEqual({
      velocidad: DEFAULT_SPEED,
      dificultad: DEFAULT_DIFFICULTY,
    });
    expect(data.ajustes['juego-libre']).toEqual({ velocidad: DEFAULT_SPEED });
    expect(getThemeProgress(data, 'que-frase-dijo', 'saludos')).toEqual({
      level: 1,
      completed: false,
    });
    expect(hasProgress(data)).toBe(false);
    expect(THEMED_LEVEL_TOTAL).toBe(110);
  });

  it('ignores corrupt or missing data without throwing', () => {
    [null, undefined, 'nope', 42, [], {}, { version: 2 }, { version: 1, adivina: 'x' }].forEach(
      (raw) => {
        const data = parseProgress(raw);
        expect(data.version).toBe(1);
        expect(hasProgress(data)).toBe(false);
      },
    );
    expect(parseProgressJson('{bad json')).toEqual(EMPTY_PROGRESS);
    expect(parseProgressJson(null)).toEqual(EMPTY_PROGRESS);
  });

  it('keeps valid fields and ignores corrupt or out-of-range ones', () => {
    const valid = advanceAdivina(
      openSilaba(completeSilaba(emptyProgress(), syllableKey(firstGroup)), syllableKey(fifthGroup)),
      5,
      true,
    );
    const withTheme = advanceTema(valid, 'ordena-la-frase', 'casa', 3, true);
    const raw = {
      version: 1,
      adivina: { level: 99, completed: 'yes' },
      silabas: {
        completed: [syllableKey(firstGroup), 'inventado', 7, syllableKey(fifthGroup)],
        current: 'inventado',
      },
      temas: {
        'ordena-la-frase': {
          casa: { level: 99, completed: false },
          saludos: { level: 4, completed: 'nope' },
          inventado: { level: 2, completed: true },
        },
        'juego-libre': { saludos: { level: 1, completed: true } },
      },
      ultimoTema: {
        'ordena-la-frase': 'saludos',
        'construye-la-frase': 'inventado',
      },
      ajustes: {
        'adivina-la-palabra': { velocidad: 1.25, dificultad: -5 },
        'frases-por-silaba': { velocidad: 9, dificultad: 2 },
        'juego-libre': { velocidad: 0.5, dificultad: 5 },
      },
    };

    const parsed = parseProgress(raw);
    expect(parsed.adivina).toEqual({ level: 1, completed: false });
    expect(parsed.silabas).toEqual({
      completed: [syllableKey(firstGroup), syllableKey(fifthGroup)],
      current: null,
    });
    expect(parsed.ultimoTema).toEqual({
      'que-frase-dijo': null,
      'ordena-la-frase': 'saludos',
      'construye-la-frase': null,
    });
    expect(parsed.ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1.25,
      dificultad: -5,
    });
    expect(parsed.ajustes['frases-por-silaba']).toEqual({
      velocidad: DEFAULT_SPEED,
      dificultad: DEFAULT_DIFFICULTY,
    });
    expect(parsed.ajustes['juego-libre']).toEqual({ velocidad: 0.5 });
    expect(getThemeProgress(parsed, 'ordena-la-frase', 'casa')).toEqual({
      level: 1,
      completed: false,
    });
    expect(getThemeProgress(parsed, 'ordena-la-frase', 'saludos')).toEqual({
      level: 4,
      completed: false,
    });
    expect(Object.keys(parsed.temas)).toEqual([
      'que-frase-dijo',
      'ordena-la-frase',
      'construye-la-frase',
    ]);
    expect(withTheme.temas['ordena-la-frase']?.['casa']).toEqual({
      level: 4,
      completed: false,
    });
  });

  it('decodes valid stored JSON and refuses invalid JSON', () => {
    const data = advanceAdivina(emptyProgress(), 1, true);
    expect(parseProgressJson(JSON.stringify(data))).toEqual(data);
    expect(parseProgressJson('{"version":1,"adivina":{"level":3}}')).toEqual({
      ...EMPTY_PROGRESS,
      adivina: { level: 3, completed: false },
    });
  });
});

describe('syllable identities', () => {
  it('stores and resolves sounds by their group syllables, not index', () => {
    expect(syllableKey(fifthGroup)).toBe(fifthGroup.syllables.join('·'));
    expect(SYLLABLE_KEYS[syllableIndexOf(syllableKey(fifthGroup))]).toBe(syllableKey(fifthGroup));
    expect(syllableIndexOf(null)).toBe(0);
    expect(syllableIndexOf('inventado')).toBe(0);
  });

  it('opens and completes a sound without losing the earlier ones', () => {
    const opened = openSilaba(emptyProgress(), syllableKey(fifthGroup));
    expect(opened.silabas.current).toBe(syllableKey(fifthGroup));
    const completed = completeSilaba(opened, syllableKey(fifthGroup));
    expect(completed.silabas.completed).toEqual([syllableKey(fifthGroup)]);
    expect(openSilaba(completed, 'inventado')).toBe(completed);
    expect(completeSilaba(completed, syllableKey(fifthGroup))).toBe(completed);
    expect(completeSilaba(completed, syllableKey(firstGroup)).silabas.completed).toEqual([
      syllableKey(fifthGroup),
      syllableKey(firstGroup),
    ]);
  });
});

describe('Adivina la palabra progress', () => {
  it('saves the next level only on a correct answer', () => {
    const wrong = advanceAdivina(emptyProgress(), 1, false);
    expect(wrong.adivina).toEqual({ level: 1, completed: false });
    const right = advanceAdivina(emptyProgress(), 1, true);
    expect(right.adivina).toEqual({ level: 2, completed: false });
    expect(advanceAdivina(right, 2, true).adivina.level).toBe(3);
    expect(adivinaPassed({ level: 1, completed: false })).toBe(0);
    expect(adivinaPassed({ level: 7, completed: false })).toBe(6);
  });

  it('never goes backwards and records passing level 25', () => {
    const at24 = advanceAdivina(emptyProgress(), 24, true);
    expect(at24.adivina).toEqual({ level: 25, completed: false });
    expect(adivinaPassed(at24.adivina)).toBe(24);
    const done = advanceAdivina(at24, 25, true);
    expect(done.adivina).toEqual({ level: 25, completed: true });
    expect(adivinaPassed(done.adivina)).toBe(25);
    expect(advanceAdivina(done, 25, true)).toBe(done);
    expect(advanceAdivina(done, 1, true).adivina.completed).toBe(true);
    expect(advanceAdivina(emptyProgress(), 26, true)).toEqual(emptyProgress());
  });
});

describe('themed sentence games progress', () => {
  it('advances per game and theme and keeps completed when repeating', () => {
    let data = emptyProgress();
    data = advanceTema(data, 'que-frase-dijo', 'saludos', 1, false);
    expect(getThemeProgress(data, 'que-frase-dijo', 'saludos')).toEqual({
      level: 1,
      completed: false,
    });
    expect(data.ultimoTema['que-frase-dijo']).toBeNull();
    data = advanceTema(data, 'que-frase-dijo', 'saludos', 1, true);
    expect(getThemeProgress(data, 'que-frase-dijo', 'saludos')).toEqual({
      level: 2,
      completed: false,
    });
    expect(data.ultimoTema['que-frase-dijo']).toBe('saludos');
    expect(getThemeProgress(data, 'ordena-la-frase', 'saludos').level).toBe(1);
    expect(getThemeProgress(data, 'que-frase-dijo', 'casa').level).toBe(1);

    data = advanceTema(data, 'que-frase-dijo', 'saludos', 10, true);
    expect(getThemeProgress(data, 'que-frase-dijo', 'saludos')).toEqual({
      level: 1,
      completed: true,
    });
    data = advanceTema(data, 'que-frase-dijo', 'saludos', 1, true);
    expect(getThemeProgress(data, 'que-frase-dijo', 'saludos')).toEqual({
      level: 2,
      completed: true,
    });
    data = advanceTema(data, 'que-frase-dijo', 'saludos', 10, true);
    expect(getThemeProgress(data, 'que-frase-dijo', 'saludos')).toEqual({
      level: 1,
      completed: true,
    });
  });

  it('tracks the last played theme and reports partial levels', () => {
    let data = advanceTema(emptyProgress(), 'construye-la-frase', 'frases-largas', 4, true);
    const progress = getThemeProgress(data, 'construye-la-frase', 'frases-largas');
    expect(progress).toEqual({ level: 5, completed: false });
    expect(isThemeStarted(progress)).toBe(true);
    expect(themeRoundCount(progress)).toBe(4);
    expect(getLastThemeInProgress(data, 'construye-la-frase')).toEqual({
      theme: 'frases-largas',
      progress: { level: 5, completed: false },
    });
    expect(themedLevelsPassed(data, 'construye-la-frase')).toBe(4);

    data = advanceTema(data, 'construye-la-frase', 'casa', 2, true);
    expect(data.ultimoTema['construye-la-frase']).toBe('casa');
    expect(getLastThemeInProgress(data, 'construye-la-frase')).toEqual({
      theme: 'casa',
      progress: { level: 3, completed: false },
    });
    expect(themedLevelsPassed(data, 'construye-la-frase')).toBe(6);

    data = advanceTema(data, 'construye-la-frase', 'casa', 10, true);
    expect(getThemeProgress(data, 'construye-la-frase', 'casa')).toEqual({
      level: 1,
      completed: true,
    });
    expect(getLastThemeInProgress(data, 'construye-la-frase')).toBeUndefined();
    expect(themedLevelsPassed(data, 'construye-la-frase')).toBe(14);

    expect(isThemeStarted({ level: 1, completed: false })).toBe(false);
    expect(themeRoundCount({ level: 1, completed: true })).toBe(10);
    expect(advanceTema(data, 'que-frase-dijo', 'no-existe', 1, true)).toBe(data);
  });
});

describe('per-game settings', () => {
  it('saves speed and difficulty independently for each game', () => {
    let data = setVelocidad(emptyProgress(), 'adivina-la-palabra', 1.5);
    data = setDificultad(data, 'adivina-la-palabra', 5);
    data = setVelocidad(data, 'que-frase-dijo', 0.75);
    expect(data.ajustes['adivina-la-palabra']).toEqual({ velocidad: 1.5, dificultad: 5 });
    expect(data.ajustes['que-frase-dijo']).toEqual({ velocidad: 0.75, dificultad: 0 });
    expect(data.ajustes['frases-por-silaba']).toEqual({ velocidad: 1, dificultad: 0 });
    expect(hasProgress(data)).toBe(true);
  });

  it('validates settings, ignores invalid changes and keeps free play speed-only', () => {
    const start = emptyProgress();
    expect(setVelocidad(start, 'adivina-la-palabra', 9)).toBe(start);
    expect(setVelocidad(start, 'adivina-la-palabra', 0.1)).toBe(start);
    expect(setVelocidad(start, 'adivina-la-palabra', Number.NaN)).toBe(start);
    expect(setDificultad(start, 'adivina-la-palabra', 2)).toBe(start);
    expect(setDificultad(start, 'juego-libre', 5)).toBe(start);

    const data = setDificultad(setVelocidad(start, 'juego-libre', 1.35), 'frases-por-silaba', -5);
    expect(data.ajustes['juego-libre']).toEqual({ velocidad: 1.35 });
    expect(data.ajustes['frases-por-silaba']).toEqual({ velocidad: 1, dificultad: -5 });
  });
});
