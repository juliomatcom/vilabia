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
import { createQueFrase } from '@/lib/application/games/frases/que-frase';
import { DEFAULT_THEME, THEME_CHOICES } from '@/lib/application/games/frases/shared';
import { QueFraseScreen } from './screen';
import { chooseGameTheme } from '../shared/theme-picker';

const freshGame = () => createQueFrase(() => 0, { theme: DEFAULT_THEME });

const pendingFacts = () => new Promise<never>(() => {});

describe('¿Qué frase dijo? screen', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
    resetSentenceModel();
    configureSentenceModel({ readFacts: pendingFacts });
    forgetRecentSentences();
    chooseGameTheme(DEFAULT_THEME);
  });
  afterEach(() => jest.restoreAllMocks());

  it('locks the four sentences until the learner plays the avatar', async () => {
    const game = freshGame();
    render(<QueFraseScreen />);
    const cards = game.round.options.map((card) => screen.getByRole('button', { name: card }));
    expect(cards).toHaveLength(4);
    cards.forEach((card) => expect(card).toBeDisabled());
    expect(screen.getByText(/primero mira a la logopeda/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    cards.forEach((card) => expect(card).toBeEnabled());
  });

  it('praises the right sentence, shows progress and hides the credit outside Frases largas', async () => {
    const game = freshGame();
    render(<QueFraseScreen />);
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: '¿Qué frase dijo?' });
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '10');
    expect(screen.getByText('Ya sabes de qué tema habla: úsalo como pista.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: game.round.target }));
    expect(screen.getByText('¡Muy bien!')).toBeInTheDocument();
    expect(screen.getByText('Frase 2 de 10')).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 2 de 10');
    expect(screen.queryByText(/Alberto Abarca/)).not.toBeInTheDocument();
  });

  it('does not raise the bar on a wrong answer', async () => {
    const game = freshGame();
    render(<QueFraseScreen />);
    const wrong = game.round.options.find((option) => option !== game.round.target) as string;
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: wrong }));
    expect(screen.getByRole('progressbar', { name: '¿Qué frase dijo?' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('reaches 100% on the last round and resets on Otra ronda', async () => {
    recordTema('que-frase-dijo', DEFAULT_THEME, 9, true);
    const expected = createQueFrase(() => 0, { theme: DEFAULT_THEME, level: 10 });
    render(<QueFraseScreen />);
    const bar = screen.getByRole('progressbar', { name: '¿Qué frase dijo?' });
    expect(bar).toHaveAttribute('aria-valuenow', '9');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 10 de 10');

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: expected.round.target }));
    expect(bar).toHaveAttribute('aria-valuenow', '10');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 10 de 10');
    expect(progressSnapshot().temas['que-frase-dijo']?.[DEFAULT_THEME]).toEqual({
      level: 1,
      completed: true,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Otra ronda' }));
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveAttribute('aria-valuetext', 'Frase 1 de 10');
  });

  it('restores and saves its own speed and difficulty', async () => {
    recordVelocidad('que-frase-dijo', 1.25);
    recordDificultad('que-frase-dijo', 5);
    recordVelocidad('ordena-la-frase', 0.5);
    render(<QueFraseScreen />);

    const speed = screen.getByLabelText('Velocidad');
    expect(speed).toHaveValue('1.25');
    expect(screen.getByRole('button', { name: 'Difícil' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(speed, { target: { value: '1.5' } });
    expect(progressSnapshot().ajustes['que-frase-dijo'].velocidad).toBe(1.5);
    await userEvent.click(screen.getByRole('button', { name: 'Fácil' }));
    expect(progressSnapshot().ajustes['que-frase-dijo']).toEqual({
      velocidad: 1.5,
      dificultad: -5,
    });
    expect(progressSnapshot().ajustes['ordena-la-frase'].velocidad).toBe(0.5);
  });

  it('keeps the heading for screen readers and search on mobile, and hides the lock hint', () => {
    render(<QueFraseScreen />);

    expect(screen.getByRole('heading', { name: '¿Qué frase dijo?' }).closest('div')).toHaveClass(
      'sr-only',
      'md:not-sr-only',
    );
    expect(screen.getByText(/primero mira a la logopeda/i)).toHaveClass('hidden', 'md:block');
  });

  it('picks a theme from the shared picker, with Frases largas last and its credit', async () => {
    render(<QueFraseScreen />);
    const picker = screen.getByRole('navigation', { name: 'Elige un tema' });
    const buttons = within(picker).getAllByRole('button');
    expect(screen.getByText('Elige un tema')).toBeInTheDocument();
    expect(buttons.map((button) => button.textContent)).toEqual(
      THEME_CHOICES.map((theme) => theme.label),
    );
    expect(buttons.at(-1)).toHaveTextContent('Frases largas');
    expect(within(picker).getByRole('button', { name: 'Saludos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await userEvent.click(within(picker).getByRole('button', { name: 'Frases largas' }));
    expect(within(picker).getByRole('button', { name: 'Frases largas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/Frases: Alberto Abarca/)).toBeInTheDocument();
    expect(
      screen.getByText('Las frases se parecen mucho: fíjate en la palabra que cambia.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
  });

  it('resumes the saved level for the theme and records the next one', async () => {
    recordTema('que-frase-dijo', 'saludos', 4, true);
    const expected = createQueFrase(() => 0, { theme: DEFAULT_THEME, level: 5 });
    render(<QueFraseScreen />);
    expect(screen.getByText('Frase 5 de 10')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: expected.round.target }));
    expect(progressSnapshot().temas['que-frase-dijo']?.['saludos']).toEqual({
      level: 6,
      completed: false,
    });
  });

  it('opens on the theme its saved progress stopped at, until another is picked', async () => {
    recordTema('que-frase-dijo', 'casa', 7, true);
    render(<QueFraseScreen />);
    expect(screen.getByRole('button', { name: 'En casa' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Frase 8 de 10')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Saludos' }));
    expect(screen.getByRole('button', { name: 'Saludos' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
  });

  it('does not record progress when changing theme', async () => {
    render(<QueFraseScreen />);
    const before = progressSnapshot();
    await userEvent.click(screen.getByRole('button', { name: 'En casa' }));
    expect(screen.getByText('Frase 1 de 10')).toBeInTheDocument();
    expect(progressSnapshot()).toBe(before);
  });
});
