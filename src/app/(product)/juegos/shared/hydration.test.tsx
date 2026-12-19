import type { ReactElement } from 'react';
import { screen } from '@testing-library/react';
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { PROGRESS_KEY, progressSnapshot, resetProgress } from '@/components/progress';
import { forgetRecentSentences, RECENT_SENTENCES_KEY } from '@/components/recent-sentences';
import { configureSentenceModel, resetSentenceModel } from '@/components/sentence-model/store';
import {
  advanceAdivina,
  advanceTema,
  completeSilaba,
  emptyProgress,
  getThemeProgress,
  openSilaba,
  setDificultad,
  setVelocidad,
  syllableKey,
} from '@/lib/application/progress';
import { ordenaRounds } from '@/lib/application/games/frases/ordena';
import { createQueFrase } from '@/lib/application/games/frases/que-frase';
import { DEFAULT_THEME } from '@/lib/application/games/frases/shared';
import { SYLLABLE_GROUPS } from '@/lib/domain/phrases';
import { AdivinaScreen } from '../adivina-la-palabra/screen';
import { ConstruyeScreen } from '../construye-la-frase/screen';
import { PorSilabaScreen } from '../frases-por-silaba/screen';
import { OrdenaScreen } from '../ordena-la-frase/screen';
import { QueFraseScreen } from '../que-frase-dijo/screen';
import { chooseGameTheme } from './theme-picker';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const stored = (): readonly string[] => {
  try {
    const raw = localStorage.getItem(RECENT_SENTENCES_KEY);
    return raw === null ? [] : (JSON.parse(raw) as string[]);
  } catch {
    return [];
  }
};

const seeded = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};

const hydrate = async (element: ReactElement) => {
  const container = document.createElement('div');
  container.innerHTML = renderToString(element);
  document.body.appendChild(container);
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(container, element);
  });
  await act(async () => {});
  return { container, root: root as ReturnType<typeof hydrateRoot> };
};

describe('recent sentences after hydration', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockImplementation(seeded(7));
    resetProgress();
    resetSentenceModel();
    configureSentenceModel({ readFacts: () => new Promise<never>(() => {}) });
    forgetRecentSentences();
    chooseGameTheme(DEFAULT_THEME);
  });
  afterEach(() => jest.restoreAllMocks());

  it('applies saved progress after mount without recording or losing it', async () => {
    resetProgress();
    const tematic = advanceTema(
      advanceTema(
        advanceTema(emptyProgress(), 'que-frase-dijo', DEFAULT_THEME, 4, true),
        'ordena-la-frase',
        DEFAULT_THEME,
        4,
        true,
      ),
      'construye-la-frase',
      DEFAULT_THEME,
      4,
      true,
    );
    const saved = setVelocidad(
      setDificultad(
        setDificultad(
          setVelocidad(
            completeSilaba(
              openSilaba(advanceAdivina(tematic, 4, true), syllableKey(SYLLABLE_GROUPS[4]!)),
              syllableKey(SYLLABLE_GROUPS[0]!),
            ),
            'adivina-la-palabra',
            1.5,
          ),
          'adivina-la-palabra',
          -5,
        ),
        'que-frase-dijo',
        5,
      ),
      'que-frase-dijo',
      1.25,
    );
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(saved));

    const adivinaHtml = renderToString(<AdivinaScreen />);
    expect(adivinaHtml).toMatch(/Nivel (?:<!-- -->)?1 de 25/);
    const adivina = await hydrate(<AdivinaScreen />);
    expect(screen.getByText('Nivel 5 de 25')).toBeInTheDocument();
    expect(screen.getByLabelText('Velocidad')).toHaveValue('1.5');
    expect(screen.getByRole('button', { name: 'Fácil' })).toHaveAttribute('aria-pressed', 'true');
    expect(progressSnapshot().adivina).toEqual({ level: 5, completed: false });
    expect(progressSnapshot().ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1.5,
      dificultad: -5,
    });
    await act(async () => adivina.root.unmount());
    adivina.container.remove();

    const porSilaba = await hydrate(<PorSilabaScreen />);
    expect(screen.getByText(/Sonido 5 de 21/)).toBeInTheDocument();
    expect(progressSnapshot().silabas.current).toBe(syllableKey(SYLLABLE_GROUPS[4]!));
    await act(async () => porSilaba.root.unmount());
    porSilaba.container.remove();

    for (const [Screen, game] of [
      [QueFraseScreen, 'que-frase-dijo'],
      [OrdenaScreen, 'ordena-la-frase'],
      [ConstruyeScreen, 'construye-la-frase'],
    ] as const) {
      const hydrated = await hydrate(<Screen />);
      expect(screen.getByText('Frase 5 de 10')).toBeInTheDocument();
      if (game === 'que-frase-dijo') {
        expect(screen.getByLabelText('Velocidad')).toHaveValue('1.25');
        expect(screen.getByRole('button', { name: 'Difícil' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
      }
      expect(getThemeProgress(progressSnapshot(), game, DEFAULT_THEME)).toEqual({
        level: 5,
        completed: false,
      });
      await act(async () => hydrated.root.unmount());
      hydrated.container.remove();
    }
  });

  it('QueFraseScreen remembers only the seeded round, not the hydration placeholder', async () => {
    const expected = createQueFrase(seeded(7), { theme: DEFAULT_THEME }).round.target;
    expect(expected).not.toBe(createQueFrase(() => 0, { theme: DEFAULT_THEME }).round.target);
    const { container, root } = await hydrate(<QueFraseScreen />);

    expect(stored()).toEqual([expected]);

    await act(async () => root.unmount());
    container.remove();
  });

  it('OrdenaScreen remembers only the seeded round, not the hydration placeholder', async () => {
    const expected = ordenaRounds(DEFAULT_THEME, [], seeded(7))[0]?.sentence as string;
    expect(expected).not.toBe(ordenaRounds(DEFAULT_THEME, [], () => 0)[0]?.sentence);
    const { container, root } = await hydrate(<OrdenaScreen />);

    expect(stored()).toEqual([expected]);

    await act(async () => root.unmount());
    container.remove();
  });
});
