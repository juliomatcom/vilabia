import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  PROGRESS_KEY,
  recordAdivina,
  recordDificultad,
  recordSilabaCompleted,
  recordTema,
  recordVelocidad,
  resetProgress,
} from '@/components/progress';
import { syllableKey } from '@/lib/application/progress';
import { SYLLABLE_GROUPS } from '@/lib/domain/phrases';
import { ProgressCards } from './progress-cards';

const firstGroup = SYLLABLE_GROUPS[0]!;
const secondGroup = SYLLABLE_GROUPS[1]!;

describe('ProgressCards', () => {
  beforeEach(() => {
    resetProgress();
    try {
      localStorage.clear();
    } catch {
      // unavailable
    }
  });

  afterEach(() => resetProgress());

  it('shows a short empty line and one starting card per game with defaults', () => {
    const { container } = render(<ProgressCards />);

    expect(screen.getByRole('heading', { name: 'Progreso' })).toBeInTheDocument();
    expect(screen.getByText('Todavía no has empezado ningún juego.')).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/cromos|llevas/i);
    expect(screen.queryByRole('link', { name: /ir a los juegos/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reiniciar progreso' })).toBeDisabled();

    const cards = [...container.querySelectorAll('[data-game]')];
    expect(cards.map((card) => card.getAttribute('data-game'))).toEqual([
      'adivina-la-palabra',
      'letra-a-letra',
      'frases-por-silaba',
      'que-frase-dijo',
      'ordena-la-frase',
      'construye-la-frase',
      'juego-libre',
    ]);
    cards.forEach((card) => {
      expect(card).toHaveClass('bg-(--game)');
      expect(card).toHaveClass('h-full');
    });

    expect(screen.getByRole('progressbar', { name: '¡Adivina la palabra!' })).toHaveAttribute(
      'aria-valuetext',
      'Nivel 1 de 25',
    );
    expect(screen.getByRole('progressbar', { name: '¡Adivina la palabra!' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(screen.getByText('0 de 21 sonidos')).toBeInTheDocument();
    expect(screen.getAllByText('0 de 11 temas')).toHaveLength(3);
    expect(screen.getAllByText('Dificultad: Media · Velocidad: x1')).toHaveLength(6);
    expect(screen.getByText('0 de 15 temas')).toBeInTheDocument();
    expect(screen.getByText('Velocidad: x1')).toBeInTheDocument();
    expect(screen.getByText('Sin niveles: juega cuando quieras.')).toBeInTheDocument();

    const free = container.querySelector('[data-game="juego-libre"]') as HTMLElement;
    expect(within(free).queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(free).getByRole('link', { name: 'Empezar' })).toHaveAttribute(
      'href',
      '/juegos/juego-libre',
    );
    const adivina = container.querySelector('[data-game="adivina-la-palabra"]') as HTMLElement;
    expect(within(adivina).getByRole('link', { name: 'Empezar' })).toHaveAttribute(
      'href',
      '/juegos/adivina-la-palabra',
    );
  });

  it('shows progress, partial theme level, settings and Continuar on each card', () => {
    act(() => {
      recordAdivina(3, true);
      recordSilabaCompleted(syllableKey(firstGroup));
      recordSilabaCompleted(syllableKey(secondGroup));
      recordTema('que-frase-dijo', 'saludos', 10, true);
      recordTema('que-frase-dijo', 'casa', 3, true);
      recordTema('ordena-la-frase', 'saludos', 1, true);
      recordTema('construye-la-frase', 'frases-largas', 1, true);
      recordVelocidad('adivina-la-palabra', 1.5);
      recordDificultad('adivina-la-palabra', -5);
      recordVelocidad('que-frase-dijo', 1.25);
      recordDificultad('que-frase-dijo', 5);
      recordVelocidad('juego-libre', 2);
    });
    const { container } = render(<ProgressCards />);

    expect(screen.queryByText('Todavía no has empezado ningún juego.')).not.toBeInTheDocument();
    expect(screen.getByText('Dificultad: Fácil · Velocidad: x1.5')).toBeInTheDocument();
    expect(screen.getByText('Dificultad: Difícil · Velocidad: x1.25')).toBeInTheDocument();
    expect(screen.getByText('Velocidad: x2')).toBeInTheDocument();

    const adivinaBar = screen.getByRole('progressbar', { name: '¡Adivina la palabra!' });
    expect(adivinaBar).toHaveAttribute('aria-valuenow', '3');
    expect(adivinaBar).toHaveAttribute('aria-valuemax', '25');
    expect(adivinaBar).toHaveAttribute('aria-valuetext', 'Nivel 4 de 25');

    const silabasBar = screen.getByRole('progressbar', { name: 'Frases por sílaba' });
    expect(silabasBar).toHaveAttribute('aria-valuenow', '2');
    expect(silabasBar).toHaveAttribute('aria-valuemax', '21');
    expect(silabasBar).toHaveAttribute('aria-valuetext', '2 de 21 sonidos');

    const queFraseBar = screen.getByRole('progressbar', { name: '¿Qué frase dijo?' });
    expect(queFraseBar).toHaveAttribute('aria-valuenow', '13');
    expect(queFraseBar).toHaveAttribute('aria-valuemax', '110');
    expect(queFraseBar).toHaveAttribute('aria-valuetext', '1 de 11 temas · En casa: nivel 4 de 10');
    expect(screen.getByText('1 de 11 temas · En casa: nivel 4 de 10')).toBeInTheDocument();

    const ordenaBar = screen.getByRole('progressbar', { name: 'Ordena la frase' });
    expect(ordenaBar).toHaveAttribute('aria-valuenow', '1');
    expect(ordenaBar).toHaveAttribute('aria-valuetext', '0 de 11 temas · Saludos: nivel 2 de 10');

    const construyeBar = screen.getByRole('progressbar', { name: 'Construye la frase' });
    expect(construyeBar).toHaveAttribute(
      'aria-valuetext',
      '0 de 11 temas · Frases largas: nivel 2 de 10',
    );

    const adivina = container.querySelector('[data-game="adivina-la-palabra"]') as HTMLElement;
    expect(within(adivina).getByRole('link', { name: 'Continuar' })).toHaveAttribute(
      'href',
      '/juegos/adivina-la-palabra',
    );
    const free = container.querySelector('[data-game="juego-libre"]') as HTMLElement;
    expect(within(free).getByRole('link', { name: 'Empezar' })).toBeInTheDocument();
    expect(within(free).queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('asks for confirmation on the page, focuses Cancelar and deletes progress and settings', async () => {
    act(() => {
      recordAdivina(1, true);
      recordVelocidad('adivina-la-palabra', 1.5);
      recordDificultad('adivina-la-palabra', 5);
    });
    localStorage.setItem('vilabia.frases.vistas', '["hola"]');
    localStorage.setItem('vilabia.frases.modo', 'ai');
    localStorage.setItem('vilabia-theme', 'dark');
    render(<ProgressCards />);

    await userEvent.click(screen.getByRole('button', { name: 'Reiniciar progreso' }));
    expect(
      screen.getByText('¿Borrar todo tu progreso y tus ajustes? No se puede deshacer.'),
    ).toBeInTheDocument();
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    expect(cancel).toHaveFocus();

    await userEvent.click(cancel);
    expect(
      screen.queryByText('¿Borrar todo tu progreso y tus ajustes? No se puede deshacer.'),
    ).not.toBeInTheDocument();
    expect(localStorage.getItem(PROGRESS_KEY)).not.toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Reiniciar progreso' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }));

    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
    expect(localStorage.getItem('vilabia.frases.vistas')).toBe('["hola"]');
    expect(localStorage.getItem('vilabia.frases.modo')).toBe('ai');
    expect(localStorage.getItem('vilabia-theme')).toBe('dark');
    expect(screen.getByText('Todavía no has empezado ningún juego.')).toBeInTheDocument();
    expect(screen.getAllByText('Dificultad: Media · Velocidad: x1')).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'Reiniciar progreso' })).toBeDisabled();
  });
});
