import { render, screen } from '@testing-library/react';
import Contribuir from './page';

describe('Contribuir', () => {
  it('renders the headline and the four ways to help', () => {
    render(<Contribuir />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(4);
  });

  it('points code and feedback to the GitHub repo', () => {
    render(<Contribuir />);
    expect(screen.getByRole('link', { name: /ver el código/i })).toHaveAttribute(
      'href',
      'https://github.com/juliomatcom/vilabia.com',
    );
    expect(screen.getByRole('link', { name: /escribir un mensaje/i })).toHaveAttribute(
      'href',
      'https://github.com/juliomatcom/vilabia.com/issues/new',
    );
  });
});
