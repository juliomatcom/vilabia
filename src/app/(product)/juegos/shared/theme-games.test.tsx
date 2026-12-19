import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetProgress } from '@/components/progress';
import { forgetRecentSentences, RECENT_SENTENCES_KEY } from '@/components/recent-sentences';
import { configureSentenceModel, resetSentenceModel } from '@/components/sentence-model/store';
import { construyeRounds } from '@/lib/application/games/frases/construye';
import { ordenaRounds } from '@/lib/application/games/frases/ordena';
import { createQueFrase } from '@/lib/application/games/frases/que-frase';
import { DEFAULT_THEME } from '@/lib/application/games/frases/shared';
import { ConstruyeScreen } from '../construye-la-frase/screen';
import { OrdenaScreen } from '../ordena-la-frase/screen';
import { QueFraseScreen } from '../que-frase-dijo/screen';
import { chooseGameTheme } from './theme-picker';

const stored = (): readonly string[] => {
  try {
    const raw = localStorage.getItem(RECENT_SENTENCES_KEY);
    return raw === null ? [] : (JSON.parse(raw) as string[]);
  } catch {
    return [];
  }
};

describe('shared recent-sentences store across the three sentence games', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
    resetSentenceModel();
    configureSentenceModel({ readFacts: () => new Promise<never>(() => {}) });
    forgetRecentSentences();
    chooseGameTheme(DEFAULT_THEME);
  });
  afterEach(() => jest.restoreAllMocks());

  it('remembers each shown round and deals the next game from the store without repeats', () => {
    const seen: string[] = [];

    const queFrase = render(<QueFraseScreen />);
    const first = createQueFrase(() => 0, { theme: DEFAULT_THEME }).round.target;
    expect(stored()).toEqual([first]);
    seen.push(first);
    queFrase.unmount();

    const ordena = render(<OrdenaScreen />);
    const second = ordenaRounds(DEFAULT_THEME, seen, () => 0)[0]?.sentence as string;
    expect(second).not.toBe(first);
    expect(stored()).toEqual([first, second]);
    seen.push(second);
    ordena.unmount();

    render(<ConstruyeScreen />);
    const third = construyeRounds(DEFAULT_THEME, seen, () => 0)[0]?.sentence as string;
    expect(third).not.toBe(first);
    expect(third).not.toBe(second);
    expect(stored()).toEqual([first, second, third]);
  });

  it('keeps the chosen theme when switching games', async () => {
    const ordena = render(<OrdenaScreen />);
    const picker = screen.getByRole('navigation', { name: 'Elige un tema' });
    await userEvent.click(within(picker).getByRole('button', { name: 'En casa' }));
    ordena.unmount();

    render(<QueFraseScreen />);
    const nextPicker = screen.getByRole('navigation', { name: 'Elige un tema' });
    expect(within(nextPicker).getByRole('button', { name: 'En casa' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
