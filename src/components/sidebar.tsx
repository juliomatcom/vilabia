'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChartIcon, GamepadIcon, HomeIcon, UserIcon, type IconProps } from './icons';
import { Wordmark } from './wordmark';

const NAV_ITEMS: readonly {
  readonly href: string;
  readonly label: string;
  readonly Icon: (props: IconProps) => React.JSX.Element;
}[] = [
  { href: '/', label: 'INICIO', Icon: HomeIcon },
  { href: '/juegos', label: 'JUEGOS', Icon: GamepadIcon },
  { href: '/progreso', label: 'PROGRESO', Icon: ChartIcon },
  { href: '/perfil', label: 'MI PERFIL', Icon: UserIcon },
];

export const Sidebar = () => {
  const pathname = usePathname();

  return (
    <nav className="flex w-64 shrink-0 flex-col gap-6 rounded-3xl bg-surface p-5">
      <Wordmark />
      <ul className="flex flex-col gap-1.5">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                  active ? 'bg-brand text-white' : 'text-ink hover:bg-canvas'
                }`}
              >
                <Icon />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
