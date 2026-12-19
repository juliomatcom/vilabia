import { THEME_CHOICES } from '@/lib/application/games/frases/shared';
import { hasThemeArt, themeTile } from './theme-art';

describe('theme art', () => {
  it('draws every theme, each on its own colour', () => {
    expect(THEME_CHOICES.filter((theme) => !hasThemeArt(theme.id))).toEqual([]);
    expect(new Set(THEME_CHOICES.map((theme) => themeTile(theme.id))).size).toBe(
      THEME_CHOICES.length,
    );
  });
});
