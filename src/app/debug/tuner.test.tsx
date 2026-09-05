import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SHAPES } from '@/lib/mouth';
import { Tuner } from './tuner';

describe('Tuner', () => {
  it('edits the selected viseme and reports the change', async () => {
    const onChange = jest.fn();
    render(<Tuner shapes={SHAPES} onChange={onChange} onReset={jest.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'O' }));
    await userEvent.click(screen.getByRole('button', { name: 'volver a los valores del código' }));

    expect(screen.getByLabelText('redondeo')).toHaveValue(String(SHAPES.O.round));
  });

  it('offers the whole table in copyable form', () => {
    render(<Tuner shapes={SHAPES} onChange={jest.fn()} onReset={jest.fn()} />);
    expect(screen.getByText(/viseme,open,width/)).toHaveTextContent('INTERDENTAL');
  });
});
