import { render, screen } from '@testing-library/react';
import Creditos from './page';

describe('Creditos', () => {
  it('credits both creators with their roles', () => {
    render(<Creditos />);
    expect(screen.getByRole('heading', { name: 'Cristina Vega', level: 2 })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Julio César Martín', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Logopeda')).toBeInTheDocument();
    expect(screen.getByText('Programador')).toBeInTheDocument();
  });

  it('links to their public profiles', () => {
    render(<Creditos />);
    expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute(
      'href',
      'https://github.com/juliomatcom',
    );
    expect(screen.getByRole('link', { name: /tulogopeda\.org/i })).toHaveAttribute(
      'href',
      'https://www.tulogopeda.org/quienes-somos-41',
    );
  });
});
