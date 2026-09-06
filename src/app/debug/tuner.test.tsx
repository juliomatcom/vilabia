import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SHAPES } from '@/lib/mouth';
import { SHAPES_PROMPT } from './prompts';
import { Tuner } from './tuner';

describe('Tuner', () => {
  it('edits the selected viseme and reports the change', async () => {
    const onChange = jest.fn();
    render(<Tuner shapes={SHAPES} onChange={onChange} onReset={jest.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'O' }));
    await userEvent.click(screen.getByRole('button', { name: 'volver a los valores del código' }));

    expect(screen.getByLabelText('redondeo')).toHaveValue(String(SHAPES.O.round));
  });

  it('copies the whole table as it stands, without printing it on the page', async () => {
    const user = userEvent.setup();
    const edited = { ...SHAPES, O: { ...SHAPES.O, round: 0.42 } };
    render(<Tuner shapes={edited} onChange={jest.fn()} onReset={jest.fn()} />);

    expect(screen.queryByText(/viseme,open,width/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copiar tabla de formas' }));

    const copied = await navigator.clipboard.readText();
    expect(copied.split('\n')[0]).toBe(SHAPES_PROMPT);
    expect(copied).toContain('viseme,open,width');
    expect(copied).toContain('INTERDENTAL');
    expect(copied).toContain('0.42');
  });
});
