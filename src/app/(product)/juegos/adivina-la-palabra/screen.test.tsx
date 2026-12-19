import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  progressSnapshot,
  recordAdivina,
  recordDificultad,
  recordVelocidad,
  resetProgress,
} from '@/components/progress';
import { createGame } from '@/lib/application/games/adivina/game';
import { AdivinaScreen } from './screen';

describe('¡Adivina la palabra! screen progress', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
  });
  afterEach(() => jest.restoreAllMocks());

  it('resumes the saved level and records the next one on a correct answer', async () => {
    recordAdivina(4, true);
    render(<AdivinaScreen />);
    expect(screen.getByText('Nivel 5 de 25')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '¡Adivina la palabra!' })).toHaveAttribute(
      'aria-valuenow',
      '4',
    );
    const expected = createGame(() => 0, { level: 5 });

    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: expected.round.target }));

    expect(progressSnapshot().adivina).toEqual({ level: 6, completed: false });
    expect(screen.getByText('Nivel 6 de 25')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '¡Adivina la palabra!' })).toHaveAttribute(
      'aria-valuenow',
      '5',
    );
  });

  it('records completion when level 25 is passed', async () => {
    const last = createGame(() => 0, { level: 25 });
    recordAdivina(24, true);
    render(<AdivinaScreen />);
    const bar = screen.getByRole('progressbar', { name: '¡Adivina la palabra!' });
    expect(bar).toHaveAttribute('aria-valuenow', '24');
    expect(bar).toHaveAttribute('aria-valuetext', 'Nivel 25 de 25');
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: last.round.target }));

    expect(progressSnapshot().adivina).toEqual({ level: 25, completed: true });
    expect(bar).toHaveAttribute('aria-valuenow', '25');
    expect(bar).toHaveAttribute('aria-valuetext', 'Nivel 25 de 25');
  });

  it('does not record a wrong answer', async () => {
    render(<AdivinaScreen />);
    const game = createGame(() => 0);
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    const wrong = game.round.options.find((word) => word !== game.round.target) as string;
    await userEvent.click(screen.getByRole('button', { name: wrong }));
    expect(progressSnapshot().adivina).toEqual({ level: 1, completed: false });
    expect(screen.getByRole('progressbar', { name: '¡Adivina la palabra!' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('restores and saves its own speed and difficulty', async () => {
    recordVelocidad('adivina-la-palabra', 1.5);
    recordDificultad('adivina-la-palabra', -5);
    recordVelocidad('frases-por-silaba', 0.75);
    render(<AdivinaScreen />);

    const speed = screen.getByLabelText('Velocidad');
    expect(speed).toHaveValue('1.5');
    expect(screen.getByRole('button', { name: 'Fácil' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(speed, { target: { value: '1.25' } });
    expect(progressSnapshot().ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1.25,
      dificultad: -5,
    });
    expect(progressSnapshot().ajustes['frases-por-silaba'].velocidad).toBe(0.75);

    await userEvent.click(screen.getByRole('button', { name: 'Difícil' }));
    expect(progressSnapshot().ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1.25,
      dificultad: 5,
    });
  });
});
