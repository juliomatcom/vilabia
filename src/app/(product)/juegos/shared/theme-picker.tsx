'use client';

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_THEME,
  THEME_CHOICES,
  type GameThemeId,
} from '@/lib/application/games/frases/shared';
import type { TematicSlug } from '@/lib/application/progress';
import { PictureBoard } from './picture-board';
import { ThemeDrawing, themeTile } from './theme-art';

type Chosen = {
  readonly shared: GameThemeId;
  readonly byGame: Readonly<Partial<Record<TematicSlug, GameThemeId>>>;
};

const NOTHING_CHOSEN: Chosen = { shared: DEFAULT_THEME, byGame: {} };

let chosen: Chosen = NOTHING_CHOSEN;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const choose = (next: Chosen): void => {
  chosen = next;
  listeners.forEach((listener) => listener());
};

/** Makes every game open on this theme, whatever each one had picked. */
export const chooseGameTheme = (theme: GameThemeId): void => choose({ shared: theme, byGame: {} });

/**
 * A game opens on what was picked in it, then on the theme its saved progress stopped at, then on
 * whatever theme another game was using.
 */
export const useGameTheme = (
  game: TematicSlug,
  saved: string | null,
): readonly [GameThemeId, (theme: GameThemeId) => void] => {
  const { shared, byGame } = useSyncExternalStore(
    subscribe,
    () => chosen,
    () => NOTHING_CHOSEN,
  );
  const resumed = THEME_CHOICES.find(({ id }) => id === saved)?.id;
  return [
    byGame[game] ?? resumed ?? shared,
    (theme) => choose({ shared: theme, byGame: { ...chosen.byGame, [game]: theme } }),
  ];
};

const TILES = THEME_CHOICES.map(({ id, label }) => ({
  id,
  label,
  color: themeTile(id),
  drawing: <ThemeDrawing theme={id} className="h-12 w-12" />,
}));

export const ThemePicker = ({
  current,
  onSelect,
}: {
  readonly current: GameThemeId;
  readonly onSelect: (theme: GameThemeId) => void;
}) => (
  <PictureBoard
    title="Elige un tema"
    density="pictures"
    tiles={TILES}
    current={current}
    onSelect={onSelect}
  />
);
