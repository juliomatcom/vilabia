'use client';

import { CheckIcon } from '@/components/icons';

export type CardState = 'idle' | 'correct' | 'wrong';

export const WordCard = ({
  word,
  state,
  locked,
  disabled,
  onSelect,
}: {
  readonly word: string;
  readonly state: CardState;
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
  const tile = state === 'correct' ? 'bg-correct' : state === 'wrong' ? 'bg-wrong' : 'bg-tile';
  const ink =
    state === 'correct' ? 'text-correct-ink' : state === 'wrong' ? 'text-wrong-ink' : 'text-ink';

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={`relative w-full rounded-3xl border-2 p-3 text-left shadow-md transition duration-200 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:shadow-xl ${
        locked ? 'cursor-not-allowed opacity-55' : ''
      } ${card}`}
    >
      {state === 'correct' && (
        <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-correct-edge text-white">
          <CheckIcon className="h-4 w-4" />
        </span>
      )}
      <span
        className={`flex h-32 items-center justify-center rounded-2xl text-xl font-extrabold tracking-wide uppercase ${tile} ${ink}`}
      >
        {word}
      </span>
    </button>
  );
};
