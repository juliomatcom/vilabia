import { render, screen } from '@testing-library/react';
import Home from './page';

describe('Home', () => {
  it('renders the marketing headline', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { name: /leer los labios/i, level: 1 })).toBeInTheDocument();
  });

  it('links to the game', () => {
    render(<Home />);
    expect(screen.getByRole('link', { name: /empezar a practicar/i })).toHaveAttribute(
      'href',
      '/juegos',
    );
  });
});
