import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { progressSnapshot, recordTema, resetProgress } from '@/components/progress';
import { forgetRecentSentences } from '@/components/recent-sentences';
import { configureSentenceModel, resetSentenceModel } from '@/components/sentence-model/store';
import { getThemeProgress } from '@/lib/application/progress';
import { construyeRounds } from '@/lib/application/games/frases/construye';
import { tokenize } from '@/lib/application/games/frases/ordena';
import { DEFAULT_THEME } from '@/lib/application/games/frases/shared';
import { ConstruyeScreen } from './screen';
import { chooseGameTheme } from '../shared/theme-picker';

const rounds = () => construyeRounds(DEFAULT_THEME, [], () => 0);
const pendingFacts = () => new Promise<never>(() => {});
const pile = () => within(screen.getByRole('list', { name: 'Palabras' }));
const tap = async (word: string) => {
  const chip = pile()
    .getAllByRole('button', { name: word })
    .find((button) => !(button as HTMLButtonElement).disabled);
  if (!chip) throw new Error(`no free chip for ${word}`);
  await userEvent.click(chip);
};

describe('Construye la frase screen', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
    resetSentenceModel();
    configureSentenceModel({ readFacts: pendingFacts });
    forgetRecentSentences();
    chooseGameTheme(DEFAULT_THEME);
  });
  afterEach(() => jest.restoreAllMocks());

  it('deals the sentence’s words plus extra words, with one slot per sentence word', () => {
    const first = rounds()[0];
    render(<ConstruyeScreen />);
    const words = tokenize(first?.sentence ?? '');
    expect(pile().getAllByRole('button')).toHaveLength(words.length + (first?.extraCount ?? 0));
    expect(
      within(screen.getByRole('list', { name: 'Tu frase' })).getAllByRole('listitem'),
    ).toHaveLength(words.length);
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
    expect(
      screen.getByText('¡Cuidado! Hay palabras de más que la logopeda no dijo.'),
    ).toBeInTheDocument();
  });

  it('passes with only the sentence’s words, the extras left in the pile', async () => {
    render(<ConstruyeScreen />);
    const first = rounds()[0];
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    for (const token of tokenize(first?.sentence ?? '')) await tap(token.text);
    expect(screen.getByText(/¡Muy bien!/)).toBeInTheDocument();
    expect(pile().getAllByRole('button')).toHaveLength(first?.extraCount ?? 0);
  });

  it('resumes its own saved level and records a correct answer without touching other games', async () => {
    recordTema('construye-la-frase', DEFAULT_THEME, 2, true);
    const before = progressSnapshot();
    render(<ConstruyeScreen />);
    expect(screen.getByText('Frase 3 de 10')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'Construye la frase' });
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 3 de 10');
    expect(progressSnapshot()).toBe(before);

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    for (const token of tokenize(rounds()[2]?.sentence ?? '')) await tap(token.text);
    expect(getThemeProgress(progressSnapshot(), 'construye-la-frase', DEFAULT_THEME)).toEqual({
      level: 4,
      completed: false,
    });
    expect(getThemeProgress(progressSnapshot(), 'ordena-la-frase', DEFAULT_THEME)).toEqual({
      level: 1,
      completed: false,
    });
    expect(bar).toHaveAttribute('aria-valuenow', '3');
  });
});
