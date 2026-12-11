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

export const SettingsPill = () => {
  const { dark, toggle, label, Icon } = useToggle();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      className="hidden cursor-pointer items-center gap-2 self-end rounded-full bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-panel md:flex"
    >
      <Icon />
      {label}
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
