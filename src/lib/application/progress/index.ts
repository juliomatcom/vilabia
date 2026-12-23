import {
  DIFFICULTY_RANGE,
  MAX_LEVEL,
  MIN_LEVEL,
  clampLevel,
} from '@/lib/application/games/adivina/level';
import { LARGAS_THEME, ROUNDS_PER_SESSION } from '@/lib/application/games/frases/shared';
import { SYLLABLE_GROUPS, THEMES, type SyllableGroup } from '@/lib/domain/phrases';
import { TOPICS } from '@/lib/domain/words/topics';

export const PROGRESS_VERSION = 1 as const;

export const SPEED_MIN = 0.5;
export const SPEED_MAX = 2;
export const DEFAULT_SPEED = 1;
export const DEFAULT_DIFFICULTY = 0;
export const DIFFICULTY_VALUES: readonly number[] = [
  DIFFICULTY_RANGE.easiest,
  0,
  DIFFICULTY_RANGE.hardest,
];

export const PROGRESS_GAMES = [
  'adivina-la-palabra',
  'letra-a-letra',
  'frases-por-silaba',
  'que-frase-dijo',
  'ordena-la-frase',
  'construye-la-frase',
  'juego-libre',
] as const;

export type ProgressGameSlug = (typeof PROGRESS_GAMES)[number];
export type PlayGameSlug = Exclude<ProgressGameSlug, 'juego-libre'>;

export const TEMATIC_GAMES = ['que-frase-dijo', 'ordena-la-frase', 'construye-la-frase'] as const;

export type TematicSlug = (typeof TEMATIC_GAMES)[number];

export type AdivinaProgress = {
  readonly level: number;
  readonly completed: boolean;
};

export type SilabaProgress = {
  /** Group identities are their syllables, never their array index. */
  readonly completed: readonly string[];
  readonly current: string | null;
};

export type ThemeProgress = {
  readonly level: number;
  readonly completed: boolean;
};

export type TematicProgress = Readonly<
  Record<TematicSlug, Readonly<Record<string, ThemeProgress>>>
>;

export type PalabrasProgress = {
  readonly temas: Readonly<Record<string, ThemeProgress>>;
  readonly ultimo: string | null;
};

export type GameSettings = {
  readonly velocidad: number;
  readonly dificultad: number;
};

export type FreePlaySettings = {
  readonly velocidad: number;
};

export type ProgressSettings = {
  readonly 'adivina-la-palabra': GameSettings;
  readonly 'letra-a-letra': GameSettings;
  readonly 'frases-por-silaba': GameSettings;
  readonly 'que-frase-dijo': GameSettings;
  readonly 'ordena-la-frase': GameSettings;
  readonly 'construye-la-frase': GameSettings;
  readonly 'juego-libre': FreePlaySettings;
};

export type UltimoTema = Readonly<Record<TematicSlug, string | null>>;

export type ProgressData = {
  readonly version: typeof PROGRESS_VERSION;
  readonly adivina: AdivinaProgress;
  readonly silabas: SilabaProgress;
  readonly palabras: PalabrasProgress;
  readonly temas: TematicProgress;
  readonly ultimoTema: UltimoTema;
  readonly ajustes: ProgressSettings;
};

export const syllableKey = (group: SyllableGroup): string => group.syllables.join('·');

export const SYLLABLE_KEYS: readonly string[] = SYLLABLE_GROUPS.map(syllableKey);

export const TEMATIC_THEMES: readonly string[] = [...THEMES.map((theme) => theme.id), LARGAS_THEME];

export const THEMED_LEVEL_TOTAL = TEMATIC_THEMES.length * ROUNDS_PER_SESSION;

const EMPTY_THEME: ThemeProgress = { level: 1, completed: false };

const emptyPalabras = (): PalabrasProgress => ({
  temas: Object.fromEntries(TOPICS.map((topic) => [topic.id, EMPTY_THEME])),
  ultimo: null,
});

const isPlayGame = (game: ProgressGameSlug): game is PlayGameSlug => game !== 'juego-libre';

const defaultGameSettings = (): GameSettings => ({
  velocidad: DEFAULT_SPEED,
  dificultad: DEFAULT_DIFFICULTY,
});

export const emptySettings = (): ProgressSettings => ({
  'adivina-la-palabra': defaultGameSettings(),
  'letra-a-letra': defaultGameSettings(),
  'frases-por-silaba': defaultGameSettings(),
  'que-frase-dijo': defaultGameSettings(),
  'ordena-la-frase': defaultGameSettings(),
  'construye-la-frase': defaultGameSettings(),
  'juego-libre': { velocidad: DEFAULT_SPEED },
});

const emptyUltimoTema = (): UltimoTema => ({
  'que-frase-dijo': null,
  'ordena-la-frase': null,
  'construye-la-frase': null,
});

const emptyTemas = (): TematicProgress =>
  TEMATIC_GAMES.reduce<Record<string, Record<string, ThemeProgress>>>(
    (byGame, game) => ({
      ...byGame,
      [game]: TEMATIC_THEMES.reduce<Record<string, ThemeProgress>>(
        (byTheme, theme) => ({ ...byTheme, [theme]: EMPTY_THEME }),
        {},
      ),
    }),
    {},
  ) as TematicProgress;

export const emptyProgress = (): ProgressData => ({
  version: PROGRESS_VERSION,
  adivina: { level: MIN_LEVEL, completed: false },
  silabas: { completed: [], current: null },
  palabras: emptyPalabras(),
  temas: emptyTemas(),
  ultimoTema: emptyUltimoTema(),
  ajustes: emptySettings(),
});

export const EMPTY_PROGRESS: ProgressData = emptyProgress();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const intInRange = (value: unknown, min: number, max: number): number | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : undefined;

const isTheme = (theme: string): boolean => TEMATIC_THEMES.includes(theme);

const isSilable = (key: string): boolean => SYLLABLE_KEYS.includes(key);

const roundedSpeed = (value: unknown): number | undefined => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const speed = Math.round(value * 100) / 100;
  return speed >= SPEED_MIN && speed <= SPEED_MAX ? speed : undefined;
};

const parseSpeed = (value: unknown): number => roundedSpeed(value) ?? DEFAULT_SPEED;

const parseDifficulty = (value: unknown): number =>
  typeof value === 'number' && DIFFICULTY_VALUES.includes(value) ? value : DEFAULT_DIFFICULTY;

const gameSettingsFrom = (raw: unknown): GameSettings => {
  const entry = isRecord(raw) ? raw : undefined;
  return {
    velocidad: parseSpeed(entry?.velocidad),
    dificultad: parseDifficulty(entry?.dificultad),
  };
};

const palabrasFrom = (raw: unknown): PalabrasProgress => {
  const entry = isRecord(raw) ? raw : {};
  const temas = isRecord(entry.temas) ? entry.temas : {};
  const ultimo = entry.ultimo;
  return {
    temas: Object.fromEntries(
      TOPICS.map(({ id, size }) => {
        const saved = temas[id];
        const theme = isRecord(saved) ? saved : undefined;
        return [
          id,
          {
            level: intInRange(theme?.level, 1, size) ?? EMPTY_THEME.level,
            completed: theme?.completed === true,
          },
        ];
      }),
    ),
    ultimo: TOPICS.some((topic) => topic.id === ultimo) ? (ultimo as string) : null,
  };
};

export const parseProgress = (raw: unknown): ProgressData => {
  if (!isRecord(raw) || raw.version !== PROGRESS_VERSION) return EMPTY_PROGRESS;

  const adivinaRaw = isRecord(raw.adivina) ? raw.adivina : undefined;
  const adivinaLevel = intInRange(adivinaRaw?.level, MIN_LEVEL, MAX_LEVEL) ?? MIN_LEVEL;
  const adivinaCompleted =
    typeof adivinaRaw?.completed === 'boolean' ? adivinaRaw.completed : false;

  const silabasRaw = isRecord(raw.silabas) ? raw.silabas : undefined;
  const completedRaw = Array.isArray(silabasRaw?.completed) ? silabasRaw.completed : [];
  const silabasCompleted = completedRaw
    .filter((item): item is string => typeof item === 'string' && isSilable(item))
    .filter((item, index, all) => all.indexOf(item) === index);
  const currentRaw = silabasRaw?.current;
  const silabasCurrent =
    typeof currentRaw === 'string' && isSilable(currentRaw) ? currentRaw : null;

  const temasRaw = isRecord(raw.temas) ? raw.temas : {};
  const temas = TEMATIC_GAMES.reduce<Record<string, Record<string, ThemeProgress>>>(
    (byGame, game) => {
      const gameRaw = isRecord(temasRaw[game]) ? (temasRaw[game] as Record<string, unknown>) : {};
      const byTheme = TEMATIC_THEMES.reduce<Record<string, ThemeProgress>>((entries, theme) => {
        const entry = isRecord(gameRaw[theme]) ? gameRaw[theme] : undefined;
        const level = intInRange(entry?.level, 1, ROUNDS_PER_SESSION) ?? EMPTY_THEME.level;
        const completed =
          typeof entry?.completed === 'boolean' ? entry.completed : EMPTY_THEME.completed;
        return { ...entries, [theme]: { level, completed } };
      }, {});
      return { ...byGame, [game]: byTheme };
    },
    {},
  ) as TematicProgress;

  const ultimoTemaRaw = isRecord(raw.ultimoTema) ? raw.ultimoTema : {};
  const ultimoTema = TEMATIC_GAMES.reduce<Record<string, string | null>>((byGame, game) => {
    const theme = ultimoTemaRaw[game];
    return { ...byGame, [game]: typeof theme === 'string' && isTheme(theme) ? theme : null };
  }, {}) as UltimoTema;

  const ajustesRaw = isRecord(raw.ajustes) ? raw.ajustes : {};
  const ajustes = {
    'adivina-la-palabra': gameSettingsFrom(ajustesRaw['adivina-la-palabra']),
    'letra-a-letra': gameSettingsFrom(ajustesRaw['letra-a-letra']),
    'frases-por-silaba': gameSettingsFrom(ajustesRaw['frases-por-silaba']),
    'que-frase-dijo': gameSettingsFrom(ajustesRaw['que-frase-dijo']),
    'ordena-la-frase': gameSettingsFrom(ajustesRaw['ordena-la-frase']),
    'construye-la-frase': gameSettingsFrom(ajustesRaw['construye-la-frase']),
    'juego-libre': {
      velocidad: parseSpeed(
        isRecord(ajustesRaw['juego-libre']) ? ajustesRaw['juego-libre'].velocidad : undefined,
      ),
    },
  } satisfies ProgressSettings;

  return {
    version: PROGRESS_VERSION,
    adivina: { level: adivinaLevel, completed: adivinaCompleted },
    silabas: { completed: silabasCompleted, current: silabasCurrent },
    palabras: palabrasFrom(raw.palabras),
    temas,
    ultimoTema,
    ajustes,
  };
};

export const parseProgressJson = (raw: string | null): ProgressData => {
  if (raw === null) return EMPTY_PROGRESS;
  try {
    return parseProgress(JSON.parse(raw) as unknown);
  } catch {
    return EMPTY_PROGRESS;
  }
};

export const syllableIndexOf = (key: string | null): number => {
  if (key === null) return 0;
  const index = SYLLABLE_KEYS.indexOf(key);
  return index < 0 ? 0 : index;
};

export const syllableKeyAt = (index: number): string =>
  SYLLABLE_KEYS[Math.min(SYLLABLE_KEYS.length - 1, Math.max(0, index))] ?? '';

export const getThemeProgress = (
  data: ProgressData,
  game: TematicSlug,
  theme: string,
): ThemeProgress => data.temas[game]?.[theme] ?? EMPTY_THEME;

export const isThemeStarted = (progress: ThemeProgress): boolean =>
  progress.completed || progress.level > 1;

export const themeRoundCount = (progress: ThemeProgress): number =>
  progress.completed
    ? ROUNDS_PER_SESSION
    : Math.min(ROUNDS_PER_SESSION, Math.max(0, progress.level - 1));

export const adivinaPassed = (progress: AdivinaProgress): number =>
  progress.completed ? MAX_LEVEL : Math.min(MAX_LEVEL, Math.max(0, progress.level - 1));

export const themedLevelsPassed = (data: ProgressData, game: TematicSlug): number =>
  TEMATIC_THEMES.reduce(
    (total, theme) => total + themeRoundCount(getThemeProgress(data, game, theme)),
    0,
  );

export const getLastThemeInProgress = (
  data: ProgressData,
  game: TematicSlug,
): { readonly theme: string; readonly progress: ThemeProgress } | undefined => {
  const theme = data.ultimoTema[game];
  if (theme === null) return undefined;
  const progress = getThemeProgress(data, game, theme);
  return !progress.completed && isThemeStarted(progress) ? { theme, progress } : undefined;
};

export const advanceAdivina = (
  data: ProgressData,
  answeredLevel: number,
  correct: boolean,
): ProgressData => {
  if (!correct || intInRange(answeredLevel, MIN_LEVEL, MAX_LEVEL) === undefined) {
    return data;
  }
  const level = clampLevel(answeredLevel);
  if (level >= MAX_LEVEL) {
    if (data.adivina.completed && data.adivina.level === MAX_LEVEL) return data;
    return { ...data, adivina: { level: MAX_LEVEL, completed: true } };
  }
  const nextLevel = Math.min(MAX_LEVEL, Math.max(data.adivina.level, level + 1));
  if (nextLevel === data.adivina.level) return data;
  return { ...data, adivina: { ...data.adivina, level: nextLevel } };
};

export const openSilaba = (data: ProgressData, key: string): ProgressData => {
  if (!isSilable(key) || data.silabas.current === key) return data;
  return { ...data, silabas: { ...data.silabas, current: key } };
};

export const completeSilaba = (data: ProgressData, key: string): ProgressData => {
  if (!isSilable(key) || data.silabas.completed.includes(key)) return data;
  return {
    ...data,
    silabas: { ...data.silabas, completed: [...data.silabas.completed, key] },
  };
};

export const advanceTema = (
  data: ProgressData,
  game: TematicSlug,
  theme: string,
  answeredLevel: number,
  correct: boolean,
): ProgressData => {
  if (!correct || !TEMATIC_GAMES.includes(game) || !isTheme(theme)) return data;
  const level = intInRange(answeredLevel, 1, ROUNDS_PER_SESSION);
  if (level === undefined) return data;
  const previous = getThemeProgress(data, game, theme);
  const next: ThemeProgress =
    level >= ROUNDS_PER_SESSION
      ? { level: 1, completed: true }
      : {
          level: Math.min(ROUNDS_PER_SESSION, Math.max(previous.level, level + 1)),
          completed: previous.completed,
        };
  const sameProgress = next.level === previous.level && next.completed === previous.completed;
  const sameTheme = data.ultimoTema[game] === theme;
  if (sameProgress && sameTheme) return data;
  return {
    ...data,
    temas: sameProgress
      ? data.temas
      : { ...data.temas, [game]: { ...data.temas[game], [theme]: next } },
    ultimoTema: sameTheme ? data.ultimoTema : { ...data.ultimoTema, [game]: theme },
  };
};

export const getPalabraProgress = (data: ProgressData, topic: string): ThemeProgress =>
  data.palabras.temas[topic] ?? EMPTY_THEME;

export const palabrasPassed = (data: ProgressData): number =>
  TOPICS.reduce((total, { id, size }) => {
    const { level, completed } = getPalabraProgress(data, id);
    return total + (completed ? size : level - 1);
  }, 0);

export const PALABRAS_TOTAL = TOPICS.reduce((total, topic) => total + topic.size, 0);

export const advancePalabra = (
  data: ProgressData,
  topic: string,
  answeredLevel: number,
): ProgressData => {
  const size = TOPICS.find((candidate) => candidate.id === topic)?.size;
  if (size === undefined || intInRange(answeredLevel, 1, size) === undefined) return data;
  const previous = getPalabraProgress(data, topic);
  const next: ThemeProgress =
    answeredLevel >= size
      ? { level: 1, completed: true }
      : { ...previous, level: Math.max(previous.level, answeredLevel + 1) };
  return {
    ...data,
    palabras: { temas: { ...data.palabras.temas, [topic]: next }, ultimo: topic },
  };
};

export const setVelocidad = (
  data: ProgressData,
  game: ProgressGameSlug,
  value: number,
): ProgressData => {
  if (!PROGRESS_GAMES.includes(game)) return data;
  const velocidad = roundedSpeed(value);
  if (velocidad === undefined || data.ajustes[game].velocidad === velocidad) return data;
  return {
    ...data,
    ajustes: {
      ...data.ajustes,
      [game]: { ...data.ajustes[game], velocidad },
    } as ProgressSettings,
  };
};

export const setDificultad = (
  data: ProgressData,
  game: ProgressGameSlug,
  value: number,
): ProgressData => {
  if (!isPlayGame(game) || typeof value !== 'number' || !DIFFICULTY_VALUES.includes(value)) {
    return data;
  }
  if (data.ajustes[game].dificultad === value) return data;
  return {
    ...data,
    ajustes: {
      ...data.ajustes,
      [game]: { ...data.ajustes[game], dificultad: value },
    },
  };
};

export const hasProgress = (data: ProgressData): boolean => {
  if (data.adivina.level > MIN_LEVEL || data.adivina.completed) return true;
  if (data.silabas.completed.length > 0 || data.silabas.current !== null) return true;
  if (data.palabras.ultimo !== null) return true;
  if (
    TEMATIC_GAMES.some((game) =>
      TEMATIC_THEMES.some((theme) => isThemeStarted(getThemeProgress(data, game, theme))),
    )
  ) {
    return true;
  }
  if (data.ajustes['juego-libre'].velocidad !== DEFAULT_SPEED) return true;
  return PROGRESS_GAMES.filter(isPlayGame).some((game) => {
    const settings = data.ajustes[game];
    return settings.velocidad !== DEFAULT_SPEED || settings.dificultad !== DEFAULT_DIFFICULTY;
  });
};
