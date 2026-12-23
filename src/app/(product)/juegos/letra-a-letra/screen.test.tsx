import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { progressSnapshot, resetProgress } from '@/components/progress';
import { LetraALetraScreen } from './screen';

const field = () => screen.getByRole('textbox', { name: 'Escribe la palabra' });
const button = (name: string) => screen.getByRole('button', { name });

const watch = async () => {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  render(<LetraALetraScreen />);
  await user.click(button('Reproducir'));
  return user;
};

describe('Letra a letra', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    act(() => resetProgress());
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows no word and takes no answer before the word is watched', () => {
    render(<LetraALetraScreen />);
    expect(field()).toBeDisabled();
    expect(button('Pista')).toBeDisabled();
    expect(screen.queryByText('Cuba')).not.toBeInTheDocument();
  });

  it('uncovers one letter per hint', async () => {
    const user = await watch();
    await user.click(button('Pista'));
    expect(screen.getByRole('status', { name: 'Pista: C _ _ _' })).toBeInTheDocument();
    await user.click(button('Pista'));
    expect(screen.getByRole('status', { name: 'Pista: C u _ _' })).toBeInTheDocument();
  });

  it('stays on a wrong word, then records a right one and moves on with an empty field', async () => {
    const user = await watch();
    await user.type(field(), 'Roma{Enter}');
    expect(screen.getByText('No es esa. Mírala otra vez.')).toBeInTheDocument();

    await user.clear(field());
    await user.type(field(), 'cuba{Enter}');
    expect(screen.getByText('¡Muy bien! Era «Cuba».')).toBeInTheDocument();
    expect(progressSnapshot().palabras.temas.paises).toEqual({ level: 2, completed: false });

    act(() => jest.advanceTimersByTime(2000));
    expect(field()).toHaveValue('');
    expect(screen.getByText('Palabra 2 de 14 · Países')).toBeInTheDocument();
  });

  it('opens another theme at its first word', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<LetraALetraScreen />);
    await user.click(button('Meses'));
    expect(screen.getByText('Palabra 1 de 12 · Meses')).toBeInTheDocument();
  });
});
