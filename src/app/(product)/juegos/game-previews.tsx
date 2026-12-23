import type { ReactNode } from 'react';
import { CheckIcon } from '@/components/icons';
import { ParametricMouth } from '@/components/parametric-mouth';
import { SHAPES, SMILE_SHAPE, type MouthShape } from '@/lib/domain/mouth';

const PAPER = 'bg-surface text-ink shadow-md';

const Lips = ({ shape, className }: { readonly shape: MouthShape; readonly className: string }) => (
  <ParametricMouth shape={shape} viewBox="42 32 116 76" className={className} />
);

const Tick = () => (
  <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-correct-edge text-white shadow-sm">
    <CheckIcon className="h-3.5 w-3.5" />
  </span>
);

const FannedCards = () => (
  <div className="flex items-center justify-center">
    {(
      [
        ['PALA', '-rotate-12 translate-y-3'],
        ['MALA', 'z-10 -translate-y-2 scale-115'],
        ['BALA', 'rotate-12 translate-y-3'],
      ] as const
    ).map(([word, pose], index) => (
      <span
        key={word}
        className={`relative -mx-0.5 flex h-30 w-22 flex-col items-center justify-center gap-2 rounded-2xl text-lg font-black ${PAPER} ${pose}`}
      >
        <span className="text-3xl leading-none opacity-30">?</span>
        {word}
        {index === 1 && <Tick />}
      </span>
    ))}
  </div>
);

const HiddenWord = () => (
  <div className="flex flex-col items-center gap-3">
    <Lips shape={SHAPES.o} className="h-24 w-32" />
    <div className="flex gap-1.5">
      {['R', 'O', '', ''].map((letter, index) => (
        <span
          key={index}
          className={`flex h-12 w-11 items-center justify-center rounded-xl text-xl font-black ${PAPER}`}
        >
          {letter}
        </span>
      ))}
    </div>
  </div>
);

const SyllableBubbles = () => (
  <div className="relative h-40 w-64">
    {(
      [
        ['ba', 'top-6 left-0 h-28 w-28 text-5xl'],
        ['be', 'top-0 left-28 h-20 w-20 text-3xl'],
        ['bi', 'top-18 left-32 h-16 w-16 text-2xl'],
        ['bo', 'top-8 right-0 h-18 w-18 text-2xl'],
        ['bu', 'right-3 bottom-0 h-12 w-12 text-lg'],
      ] as const
    ).map(([syllable, place]) => (
      <span
        key={syllable}
        className={`absolute flex items-center justify-center rounded-full font-black ${PAPER} ${place}`}
      >
        {syllable}
      </span>
    ))}
  </div>
);

const TalkingMouth = () => (
  <div className="flex items-center gap-3">
    <Lips shape={SHAPES.e} className="h-24 w-28 shrink-0" />
    <div className="flex flex-col gap-2">
      {['¿Qué tal estás?', 'Luego te llamo.', 'Hasta mañana.'].map((sentence, index) => (
        <span
          key={sentence}
          className={`relative rounded-2xl rounded-bl-sm px-3 py-2 text-sm font-bold whitespace-nowrap ${PAPER} ${
            index === 0 ? '' : 'opacity-55'
          }`}
        >
          {sentence}
          {index === 0 && <Tick />}
        </span>
      ))}
    </div>
  </div>
);

const NumberedPath = () => (
  <div className="flex items-end justify-center gap-2">
    {['luego', 'te', 'llamo'].map((word, index) => (
      <span
        key={word}
        style={{ marginBottom: `${index * 1.5}rem` }}
        className={`relative flex h-16 items-center rounded-2xl px-4 text-xl font-black ${PAPER}`}
      >
        <span className="absolute -top-3 -left-2 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm text-surface">
          {index + 1}
        </span>
        {word}
      </span>
    ))}
  </div>
);

const BrickWall = () => (
  <div className="flex flex-col items-center gap-1.5">
    <span className="mb-1 flex gap-8">
      {['mesa', 'sopa'].map((word, index) => (
        <span
          key={word}
          className={`rounded-lg border-2 border-dashed border-current px-3 py-1 text-sm font-bold line-through opacity-60 ${
            index === 0 ? '-rotate-12' : 'rotate-12'
          }`}
        >
          {word}
        </span>
      ))}
    </span>
    {[
      ['la', 'cena'],
      ['está', 'lista'],
    ].map((row, index) => (
      <span key={row.join()} className={`flex gap-1.5 ${index === 0 ? '' : 'translate-x-4'}`}>
        {row.map((word) => (
          <span
            key={word}
            className={`flex h-12 min-w-24 items-center justify-center rounded-lg px-4 text-lg font-black ${PAPER}`}
          >
            {word}
          </span>
        ))}
      </span>
    ))}
  </div>
);

const Keyboard = () => (
  <div className="flex flex-col items-center gap-3">
    <Lips shape={SHAPES.a} className="h-24 w-32" />
    <div className="flex gap-1.5">
      {['A', 'B', 'C', 'D', 'E'].map((letter, index) => (
        <span
          key={letter}
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg font-black ${
            index === 0 ? 'translate-y-1 bg-ink text-surface' : PAPER
          }`}
        >
          {letter}
        </span>
      ))}
    </div>
  </div>
);

const ConversationPreview = () => (
  <div className="flex flex-col items-center gap-3">
    <div className="flex items-center gap-3">
      <Lips shape={SHAPES.e} className="h-20 w-24 shrink-0" />
      <span
        className={`relative flex items-center gap-2 rounded-2xl rounded-bl-sm px-3 py-2 text-sm font-bold ${PAPER}`}
      >
        Lee mis labios
        <span className="rounded-full bg-ink px-2 py-0.5 text-xs text-surface">Pista</span>
      </span>
    </div>
    <div className="flex items-center gap-2">
      <span className="rounded-2xl rounded-br-sm bg-brand px-4 py-2 text-sm font-bold text-white shadow-md">
        Comida
      </span>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-base font-black text-ink shadow-md">
        ?
      </span>
    </div>
  </div>
);

const SCENES: Readonly<Record<string, ReactNode>> = {
  'adivina-la-palabra': <FannedCards />,
  'letra-a-letra': <HiddenWord />,
  'frases-por-silaba': <SyllableBubbles />,
  'que-frase-dijo': <TalkingMouth />,
  'ordena-la-frase': <NumberedPath />,
  'construye-la-frase': <BrickWall />,
  'juego-libre': <Keyboard />,
  'habla-con-la-logopeda': <ConversationPreview />,
};

export const hasPreview = (slug: string): boolean => slug in SCENES;

export const GamePreview = ({ slug }: { readonly slug: string }) => (
  <div aria-hidden="true" className="@container flex h-48 items-center justify-center">
    <div className="flex w-68 shrink-0 scale-65 justify-center @min-[14rem]:scale-80 @min-[17rem]:scale-100">
      {SCENES[slug] ?? <Lips shape={SMILE_SHAPE} className="h-28 w-40" />}
    </div>
  </div>
);
