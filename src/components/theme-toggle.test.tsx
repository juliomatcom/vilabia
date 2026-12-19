import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FloatingThemeToggle } from './theme-toggle';
import { THEME_KEY } from './theme';

describe('FloatingThemeToggle', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
  });

  it('switches to dark, stores the choice, and back', async () => {
    const user = userEvent.setup();
    render(<FloatingThemeToggle />);
    await user.click(screen.getByRole('button', { name: /modo oscuro/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    await user.click(screen.getByRole('button', { name: /modo claro/i }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
  });
});
