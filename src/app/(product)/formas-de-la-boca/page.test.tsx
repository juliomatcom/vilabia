import { render, screen } from '@testing-library/react';
import FormasDeLaBoca from './page';

describe('Formas de la boca', () => {
  it('renders the heading', () => {
    render(<FormasDeLaBoca />);
    expect(
      screen.getByRole('heading', { name: /las catorce formas de la boca/i, level: 1 }),
    ).toBeInTheDocument();
  });

  it('teaches the bilabial homophenes and links to the game', () => {
    render(<FormasDeLaBoca />);
    expect(screen.getByRole('rowheader', { name: 'BILABIAL' })).toBeInTheDocument();
    expect(screen.getByText(/«pala», «bala» y «mala»/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /practicar con el juego/i })).toHaveAttribute(
      'href',
      '/juegos',
    );
  });

  it('emits LearningResource structured data', () => {
    const { container } = render(<FormasDeLaBoca />);
    const ld = container.querySelector('script[type="application/ld+json"]');
    expect(ld?.textContent).toContain('LearningResource');
  });
});
