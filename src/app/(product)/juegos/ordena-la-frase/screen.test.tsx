import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  progressSnapshot,
  recordDificultad,
  recordTema,
  recordVelocidad,
  resetProgress,
} from '@/components/progress';
import { forgetRecentSentences } from '@/components/recent-sentences';
import { configureSentenceModel, resetSentenceModel } from '@/components/sentence-model/store';
import { getThemeProgress } from '@/lib/application/progress';
import { ordenaRounds, tokenize } from '@/lib/application/games/frases/ordena';
import { DEFAULT_THEME, THEME_CHOICES } from '@/lib/application/games/frases/shared';
import { OrdenaScreen } from './screen';
import { chooseGameTheme } from '../shared/theme-picker';

const rounds = () => ordenaRounds(DEFAULT_THEME, [], () => 0);
const pendingFacts = () => new Promise<never>(() => {});

const pileButton = (word: string): HTMLElement => {
  const pile = screen.getByRole('list', { name: 'Palabras' });
  const match = within(pile)
    .getAllByRole('button', { name: word })
    .find((button) => !(button as HTMLButtonElement).disabled);
  if (!match) throw new Error(`no free chip for ${word}`);
  return match;
};

describe('Ordena la frase screen', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
    resetSentenceModel();
    configureSentenceModel({ readFacts: pendingFacts });
    forgetRecentSentences();
    chooseGameTheme(DEFAULT_THEME);
  });
  afterEach(() => jest.restoreAllMocks());

  it('locks the words until the learner plays the avatar', async () => {
    const first = rounds()[0];
    render(<OrdenaScreen />);
    const [word] = tokenize(first?.sentence ?? '');
    expect(
      within(screen.getByRole('list', { name: 'Palabras' })).getByRole('button', {
        name: word?.text,
      }),
    ).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Comprobar' })).not.toBeInTheDocument();
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Puedes volver a ver a la logopeda todas las veces que quieras: toca su cara.',
      ),
    ).toBeInTheDocument();
  });

  it('checks by itself when the last word is placed, and passes the right order', async () => {
    render(<OrdenaScreen />);
    const bar = screen.getByRole('progressbar', { name: 'Ordena la frase' });
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    for (const token of tokenize(rounds()[0]?.sentence ?? '')) {
      await userEvent.click(pileButton(token.text));
    }
    expect(screen.getByText(/¡Muy bien!/)).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 1 de 10');
  });

  it('scores a wrong order and sends the misplaced words back', async () => {
    render(<OrdenaScreen />);
    const bar = screen.getByRole('progressbar', { name: 'Ordena la frase' });
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    const [a, b, ...rest] = tokenize(rounds()[0]?.sentence ?? '');
    for (const token of [b, a, ...rest]) {
      await userEvent.click(pileButton(token?.text ?? ''));
    }
    expect(
      screen.getByText(new RegExp(`${rest.length} de ${rest.length + 2} palabras`)),
    ).toBeInTheDocument();
    expect(pileButton(a?.text ?? '')).toBeEnabled();
    expect(bar).toHaveAttribute('aria-valuenow', '0');
  });

  it('reaches 100% on the last round and resets on Otra ronda', async () => {
    recordTema('ordena-la-frase', DEFAULT_THEME, 9, true);
    const last = rounds()[9];
    render(<OrdenaScreen />);
    const bar = screen.getByRole('progressbar', { name: 'Ordena la frase' });
    expect(bar).toHaveAttribute('aria-valuenow', '9');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 10 de 10');

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    for (const token of tokenize(last?.sentence ?? '')) {
      await userEvent.click(pileButton(token.text));
    }
    expect(bar).toHaveAttribute('aria-valuenow', '10');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 10 de 10');
    expect(getThemeProgress(progressSnapshot(), 'ordena-la-frase', DEFAULT_THEME)).toEqual({
      level: 1,
      completed: true,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Otra ronda' }));
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 1 de 10');
  });

  it('restores and saves its own speed and difficulty', async () => {
    recordVelocidad('ordena-la-frase', 1.5);
    recordDificultad('ordena-la-frase', -5);
    recordVelocidad('que-frase-dijo', 0.75);
    render(<OrdenaScreen />);

    const speed = screen.getByLabelText('Velocidad');
    expect(speed).toHaveValue('1.5');
    expect(screen.getByRole('button', { name: 'Fácil' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(speed, { target: { value: '0.5' } });
    expect(progressSnapshot().ajustes['ordena-la-frase'].velocidad).toBe(0.5);
    await userEvent.click(screen.getByRole('button', { name: 'Difícil' }));
    expect(progressSnapshot().ajustes['ordena-la-frase']).toEqual({
      velocidad: 0.5,
      dificultad: 5,
    });
    expect(progressSnapshot().ajustes['que-frase-dijo'].velocidad).toBe(0.75);
  });

  it('picks a theme from the shared picker and shows Alberto’s credit only for Frases largas', async () => {
    render(<OrdenaScreen />);
    const picker = screen.getByRole('navigation', { name: 'Elige un tema' });
    const buttons = within(picker).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(
      THEME_CHOICES.map((theme) => theme.label),
    );
    expect(screen.queryByText(/Frases: Alberto Abarca/)).not.toBeInTheDocument();

    await userEvent.click(within(picker).getByRole('button', { name: 'Frases largas' }));
    expect(within(picker).getByRole('button', { name: 'Frases largas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/Frases: Alberto Abarca/)).toBeInTheDocument();
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
  });

  it('records the saved level only on a correct answer and never on a theme change', async () => {
    recordTema('ordena-la-frase', DEFAULT_THEME, 4, true);
    const before = progressSnapshot();
    render(<OrdenaScreen />);
    expect(screen.getByText('Frase 5 de 10')).toBeInTheDocument();
    expect(progressSnapshot()).toBe(before);

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    for (const token of tokenize(rounds()[4]?.sentence ?? '')) {
      await userEvent.click(pileButton(token.text));
    }
    const after = progressSnapshot();
    expect(getThemeProgress(after, 'ordena-la-frase', DEFAULT_THEME)).toEqual({
      level: 6,
      completed: false,
    });

    await userEvent.click(screen.getByRole('button', { name: 'En casa' }));
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
    expect(progressSnapshot()).toBe(after);
  });
});
