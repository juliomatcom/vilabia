'use client';

import { MoonIcon, SunIcon } from './icons';
import { useTheme } from './theme';

const useToggle = () => {
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return {
    dark,
    toggle,
    label: dark ? 'Modo claro' : 'Modo oscuro',
    Icon: dark ? SunIcon : MoonIcon,
  };
};

export const FloatingThemeToggle = () => {
  const { dark, toggle, label, Icon } = useToggle();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={label}
      title={label}
      className="fixed right-4 bottom-4 z-40 hidden h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-surface text-ink shadow-lg ring-1 ring-edge transition-colors hover:bg-panel md:flex"
    >
      <Icon />
    </button>
  );
};

export const ThemeNavItem = ({ className }: { className: string }) => {
  const { dark, toggle, label, Icon } = useToggle();
  return (
    <button type="button" onClick={toggle} aria-pressed={dark} className={`${className} w-full`}>
      <Icon />
      {label.toUpperCase()}
    </button>
  );
};
