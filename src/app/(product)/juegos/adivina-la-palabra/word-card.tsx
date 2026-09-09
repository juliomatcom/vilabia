'use client';

import { CheckIcon } from '@/components/icons';

export type CardState = 'idle' | 'correct' | 'wrong';

const IDLE_TILES = ['bg-tile', 'bg-card-2', 'bg-card-3', 'bg-card-4'] as const;

export const WordCard = ({
  word,
  state,
  tint,
  locked,
  disabled,
  onSelect,
}: {
  readonly word: string;
  readonly state: CardState;
  readonly tint: number;
  readonly locked: boolean;
  readonly disabled: boolean;
  readonly onSelect: () => void;
}) => {
  const card =
    state === 'correct'
      ? 'border-correct-edge bg-correct'
      : state === 'wrong'
        ? 'border-wrong-edge bg-wrong'
        : 'border-transparent bg-surface';
  const tile =
    state === 'correct'
      ? 'bg-correct'
      : state === 'wrong'
        ? 'bg-wrong'
        : IDLE_TILES[tint % IDLE_TILES.length];
  const ink =
    state === 'correct' ? 'text-correct-ink' : state === 'wrong' ? 'text-wrong-ink' : 'text-ink';

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={`relative w-full rounded-3xl border-2 p-3 text-left shadow-md transition enabled:cursor-pointer enabled:hover:shadow-lg ${
        locked ? 'cursor-not-allowed opacity-55' : ''
      } ${card}`}
    >
      {state === 'correct' && (
        <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-correct-edge text-white">
          <CheckIcon className="h-4 w-4" />
        </span>
      )}
      <span
        className={`flex h-28 items-center justify-center rounded-2xl text-lg font-extrabold tracking-wide uppercase ${tile} ${ink}`}
      >
        {word}
      </span>
    </button>
  );
};
