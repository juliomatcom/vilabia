'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { CheckIcon } from '@/components/icons';

export type PictureTile<Id extends string | number> = {
  readonly id: Id;
  readonly label: string;
  readonly name?: string;
  readonly color: string;
  readonly drawing: ReactNode;
};

type Density = 'pictures' | 'compact' | 'sounds';

const STRIP: Readonly<Record<Density, string>> = {
  pictures: 'gap-3 auto-cols-[6.5rem] sm:grid-cols-6 lg:grid-cols-2',
  compact: 'gap-2 auto-cols-[6rem] sm:grid-cols-5 lg:grid-cols-2',
  sounds: 'gap-2 auto-cols-[4.25rem] grid-rows-2 sm:grid-cols-8 sm:grid-rows-none lg:grid-cols-4',
};

const TILE: Readonly<Record<Density, string>> = {
  pictures: 'pt-2.5 pb-2 text-sm leading-tight last:col-span-2 max-sm:last:px-6',
  compact: 'py-1.5 text-xs leading-tight lg:last:odd:col-span-2',
  sounds: 'min-h-16 py-1 text-xl leading-none',
};

export const PictureBoard = <Id extends string | number>({
  title,
  label = title,
  role = 'navigation',
  caption,
  density,
  tiles,
  current,
  onSelect,
}: {
  readonly title: string;
  readonly label?: string;
  readonly role?: 'navigation' | 'group';
  readonly caption?: string;
  readonly density: Density;
  readonly tiles: readonly PictureTile<Id>[];
  readonly current: Id | undefined;
  readonly onSelect: (id: Id) => void;
}) => {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chosen = strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip.current === null || !chosen) return;
    strip.current.scrollLeft =
      chosen.offsetLeft - (strip.current.clientWidth - chosen.offsetWidth) / 2;
  }, [current]);
  return (
    <div role={role} aria-label={label} className="flex min-w-0 flex-col gap-1">
      <span className="text-lg font-black text-ink">{title}</span>
      {caption !== undefined && <span className="text-sm text-ink-soft">{caption}</span>}
      <div
        ref={strip}
        className={`relative -mx-3 grid grid-flow-col overflow-x-auto px-3 py-3 sm:mx-0 sm:grid-flow-row sm:auto-cols-auto sm:overflow-visible sm:px-0 sm:py-2 ${STRIP[density]}`}
      >
        {tiles.map((tile) => {
          const chosen = tile.id === current;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelect(tile.id)}
              aria-pressed={chosen}
              aria-label={tile.name}
              style={{ backgroundColor: tile.color }}
              className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-1 font-bold text-[#0e2a36] shadow-md transition duration-200 motion-safe:hover:-translate-y-1 ${TILE[density]} ${
                chosen ? 'z-10 ring-4 ring-ink motion-safe:-rotate-2' : 'hover:shadow-lg'
              }`}
            >
              {tile.drawing}
              {tile.label}
              {chosen && (
                <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-surface">
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
