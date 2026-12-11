import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sidebar } from './sidebar';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));

describe('Sidebar', () => {
  it('links the active items', () => {
    render(<Sidebar />);
    expect(screen.getByRole('link', { name: /inicio/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /juegos/i })).toHaveAttribute('href', '/juegos');
  });

  it('renders progreso as disabled, not a link', () => {
    render(<Sidebar />);
    expect(screen.queryByRole('link', { name: /progreso/i })).not.toBeInTheDocument();
    expect(screen.getByText('PROGRESO')).toHaveAttribute('aria-disabled', 'true');
  });

  it('links créditos and has no profile or login entry', () => {
    render(<Sidebar />);
    expect(screen.getByRole('link', { name: /créditos/i })).toHaveAttribute('href', '/creditos');
    expect(screen.queryByText(/perfil|login|sesión/i)).not.toBeInTheDocument();
  });

  it('links contribuir', () => {
    render(<Sidebar />);
    expect(screen.getByRole('link', { name: /contribuir/i })).toHaveAttribute(
      'href',
      '/contribuir',
    );
  });

  it('toggles the collapsed mobile menu', async () => {
    const user = userEvent.setup();
    render(<Sidebar />);
    const toggle = screen.getByRole('button', { name: /abrir menú/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: /cerrar menú/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});
