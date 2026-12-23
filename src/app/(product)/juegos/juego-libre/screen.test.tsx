import { act, fireEvent, render, screen } from '@testing-library/react';
import { progressSnapshot, resetProgress } from '@/components/progress';
import { forgetVoices, setMuted } from '@/components/voice';
import { ALPHABET } from '@/lib/domain/viseme';
import { JuegoLibreScreen } from './screen';

const VOICES = [
  { name: 'Mónica', lang: 'es-ES', localService: true },
] as unknown as SpeechSynthesisVoice[];
const speak = jest.fn();
const cancel = jest.fn();
const synth = {
  getVoices: () => VOICES,
  addEventListener: jest.fn(),
  cancel,
  speak,
};

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  volume = 1;
  voice: unknown;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

describe('Juego libre screen', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: FakeUtterance,
    });
  });

  beforeEach(() => {
    jest.useFakeTimers();
    speak.mockClear();
    cancel.mockClear();
    resetProgress();
    localStorage.clear();
    forgetVoices();
    setMuted(false);
  });

  afterEach(() => {
    forgetVoices();
    jest.useRealTimers();
  });

  it('shows the free-play controls without difficulty or progression chrome', () => {
    render(<JuegoLibreScreen />);
    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });

    expect(screen.getByRole('heading', { name: 'Juego libre' })).toBeInTheDocument();
    expect(input).toHaveAttribute('maxLength', '80');
    expect(input).toHaveAttribute('placeholder', 'Escribe una palabra o una frase');
    expect(screen.getByRole('button', { name: 'Decir' })).toBeInTheDocument();
    expect(screen.getByLabelText('Velocidad')).toBeInTheDocument();
    expect(screen.queryByLabelText('Dificultad')).not.toBeInTheDocument();
    ALPHABET.forEach(({ letter }) =>
      expect(screen.getByRole('button', { name: `Letra ${letter}` })).toBeInTheDocument(),
    );
  });

  it('leaves the mouth still and explains the silent H', () => {
    render(<JuegoLibreScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Letra H' }));

    expect(screen.getByRole('status')).toHaveTextContent('La H es muda: la boca no se mueve.');
    act(() => jest.advanceTimersByTime(3000));
    expect(speak).not.toHaveBeenCalled();
  });

  it('never calls the speaker for a letter, but does for a word', () => {
    render(<JuegoLibreScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Letra A' }));
    act(() => jest.advanceTimersByTime(3000));
    expect(speak).not.toHaveBeenCalled();

    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Decir' }));
    act(() => jest.advanceTimersByTime(500));

    expect(speak).toHaveBeenCalled();
  });

  it('empties the field once the text is sent', () => {
    render(<JuegoLibreScreen />);
    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Decir' }));
    act(() => jest.advanceTimersByTime(500));

    expect(input).toHaveValue('');
    expect(speak).toHaveBeenCalled();
  });

  it('focuses the text field when play is pressed with no text yet', () => {
    render(<JuegoLibreScreen />);
    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));

    expect(input).toHaveFocus();
    act(() => jest.advanceTimersByTime(300));
    expect(speak).not.toHaveBeenCalled();
  });

  it('plays the typed draft when play is pressed before anything was said', () => {
    render(<JuegoLibreScreen />);
    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    act(() => jest.advanceTimersByTime(500));

    expect(speak).toHaveBeenCalled();
  });

  it('speaks a submitted sentence subject to the mute button', () => {
    render(<JuegoLibreScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Silenciar' }));
    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Decir' }));
    act(() => jest.advanceTimersByTime(500));

    expect(speak).not.toHaveBeenCalled();
  });

  it('stores no progress while playing freely', () => {
    resetProgress();
    render(<JuegoLibreScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Letra A' }));
    const input = screen.getByRole('textbox', { name: 'Escribe una palabra o una frase' });
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Decir' }));
    act(() => jest.advanceTimersByTime(500));

    expect(localStorage.getItem('vilabia.progreso')).toBeNull();
  });

  it('saves and restores only its own speed', () => {
    const { unmount } = render(<JuegoLibreScreen />);
    const speed = screen.getByLabelText('Velocidad');
    expect(speed).toHaveValue('1');

    fireEvent.change(speed, { target: { value: '1.5' } });
    expect(progressSnapshot().ajustes['juego-libre']).toEqual({ velocidad: 1.5 });
    expect(progressSnapshot().ajustes['adivina-la-palabra'].velocidad).toBe(1);
    expect(screen.queryByLabelText('Dificultad')).not.toBeInTheDocument();
    unmount();

    render(<JuegoLibreScreen />);
    expect(screen.getByLabelText('Velocidad')).toHaveValue('1.5');
  });
});
