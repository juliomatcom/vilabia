import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  progressSnapshot,
  recordDificultad,
  recordVelocidad,
  resetProgress,
} from '@/components/progress';
import { syllableKey } from '@/lib/application/progress';
import { SYLLABLE_GROUPS } from '@/lib/domain/phrases';
import { PorSilabaScreen } from './screen';

describe('Frases por sílaba screen', () => {
  beforeEach(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('plays the first group and praises the right sentence', async () => {
    render(<PorSilabaScreen />);
    const group = SYLLABLE_GROUPS[0]!;
    const target = group.sentences[0] ?? '';
    const bar = screen.getByRole('progressbar', { name: 'Frases por sílaba' });
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveAttribute('aria-valuemax', String(group.sentences.length));
    expect(bar).toHaveAttribute(
      'aria-valuetext',
      `Sonido 1 de 21 · Frase 1 de ${group.sentences.length}`,
    );
    expect(screen.getByRole('button', { name: target })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    await userEvent.click(screen.getByRole('button', { name: target }));
    expect(screen.getByRole('status')).toHaveTextContent('¡Muy bien!');
    expect(bar).toHaveAttribute('aria-valuenow', '1');
  });

  it('does not raise the bar on a wrong answer', async () => {
    render(<PorSilabaScreen />);
    const group = SYLLABLE_GROUPS[0]!;
    const target = group.sentences[0] ?? '';
    await userEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    const wrong = group.sentences.find(
      (sentence) => sentence !== target && screen.queryByRole('button', { name: sentence }),
    ) as string;
    await userEvent.click(screen.getByRole('button', { name: wrong }));
    expect(screen.getByRole('progressbar', { name: 'Frases por sílaba' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('opens any sound group from the picker', async () => {
    render(<PorSilabaScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Sonido ma · mu · me · mi · mo' }));
    expect(screen.getByRole('button', { name: 'Sonido ma · mu · me · mi · mo' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByRole('button', { name: SYLLABLE_GROUPS[4]?.sentences[0] ?? '' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Sonido 5 de 21/)).toBeInTheDocument();
  });

  it('saves the opened sound by its syllables and resumes there', async () => {
    const { unmount } = render(<PorSilabaScreen />);
    const group = SYLLABLE_GROUPS[4]!;
    await userEvent.click(screen.getByRole('button', { name: 'Sonido ma · mu · me · mi · mo' }));
    expect(progressSnapshot().silabas.current).toBe(syllableKey(group));
    unmount();

    render(<PorSilabaScreen />);
    expect(screen.getByText(/Sonido 5 de 21/)).toBeInTheDocument();
  });

  it('marks a sound completed and opens the next one by its syllables', async () => {
    jest.useFakeTimers();
    const group = SYLLABLE_GROUPS[3]!;
    render(<PorSilabaScreen />);
    const bar = screen.getByRole('progressbar', { name: 'Frases por sílaba' });
    fireEvent.click(screen.getByRole('button', { name: `Sonido ${group.syllables.join(' · ')}` }));

    for (const [index, sentence] of group.sentences.entries()) {
      fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
      fireEvent.click(screen.getByRole('button', { name: sentence }));
      if (index < group.sentences.length - 1) {
        act(() => jest.advanceTimersByTime(1600));
      }
    }
    expect(bar).toHaveAttribute('aria-valuenow', String(group.sentences.length));
    act(() => jest.advanceTimersByTime(1600));

    expect(progressSnapshot().silabas.completed).toContain(syllableKey(group));
    expect(progressSnapshot().silabas.current).toBe(syllableKey(SYLLABLE_GROUPS[4]!));
    expect(screen.getByText(/Sonido 5 de 21/)).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuenow', '0');
  });

  it('restores and saves its own speed and difficulty', async () => {
    recordVelocidad('frases-por-silaba', 1.5);
    recordDificultad('frases-por-silaba', 5);
    render(<PorSilabaScreen />);

    const speed = screen.getByLabelText('Velocidad');
    expect(speed).toHaveValue('1.5');
    expect(screen.getByRole('button', { name: 'Difícil' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.change(speed, { target: { value: '0.75' } });
    expect(progressSnapshot().ajustes['frases-por-silaba']).toEqual({
      velocidad: 0.75,
      dificultad: 5,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Fácil' }));
    expect(progressSnapshot().ajustes['frases-por-silaba'].dificultad).toBe(-5);
    expect(progressSnapshot().ajustes['adivina-la-palabra'].dificultad).toBe(0);
  });
});
