import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Debugger } from './debugger';

describe('Debugger', () => {
  it('shows the phonemes and the viseme timeline for the default word', () => {
    render(<Debugger />);
    expect(screen.getByText('/ˈpa.la/')).toBeInTheDocument();
    expect(screen.getAllByText('BILABIAL').length).toBeGreaterThan(0);
    expect(screen.getAllByText('REST').length).toBeGreaterThan(0);
  });

  it('follows the seseo toggle', async () => {
    render(<Debugger />);
    await userEvent.clear(screen.getByLabelText('Text'));
    await userEvent.type(screen.getByLabelText('Text'), 'caza');
    expect(screen.getByText('/ˈka.θa/')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('seseo'));
    expect(screen.getByText('/ˈka.sa/')).toBeInTheDocument();
  });

  it('rests the mouth before playback starts', () => {
    render(<Debugger />);
    expect(screen.getByRole('img')).toHaveAccessibleName('REST');
  });
});
