import { act, render, screen } from '@testing-library/react';
import { LevelBar } from './level-bar';

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

describe('LevelBar', () => {
  it('exposes the visible text and current value as an accessible progressbar', () => {
    render(<LevelBar label="Nivel 7 de 25" value={6} max={25} name="¡Adivina la palabra!" />);

    expect(screen.getByText('Nivel 7 de 25')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: '¡Adivina la palabra!' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '25');
    expect(bar).toHaveAttribute('aria-valuenow', '6');
    expect(bar).toHaveAttribute('aria-valuetext', 'Nivel 7 de 25');
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('24%');
  });

  it('renders an empty bar at zero and clamps values to its range', () => {
    const { rerender } = render(
      <LevelBar label="0 de 21 sonidos" value={0} max={21} name="Frases por sílaba" />,
    );
    let bar = screen.getByRole('progressbar', { name: 'Frases por sílaba' });
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('0%');

    rerender(<LevelBar label="21 de 21 sonidos" value={30} max={21} name="Frases por sílaba" />);
    bar = screen.getByRole('progressbar', { name: 'Frases por sílaba' });
    expect(bar).toHaveAttribute('aria-valuenow', '21');
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('100%');
  });

  it('enables the smooth width transition only after the initial paint', async () => {
    const { rerender } = render(<LevelBar label="0 de 10" value={0} max={10} name="Juego" />);
    const fill = () =>
      screen.getByRole('progressbar', { name: 'Juego' }).firstElementChild as HTMLElement;
    expect(fill().className).not.toContain('motion-safe:transition-[width]');

    await settle();
    expect(fill().className).toContain('motion-safe:transition-[width]');
    expect(fill().className).toContain('motion-safe:duration-500');

    rerender(<LevelBar label="3 de 10" value={3} max={10} name="Juego" />);
    expect(fill().style.width).toBe('30%');
  });
});
