import Link from 'next/link';
import { PlayIcon } from '@/components/icons';
import type { GameMeta } from '@/lib/application/games';
import { GamePreview } from './game-previews';

export const GameCard = ({ game }: { readonly game: GameMeta }) => (
  <Link
    href={`/juegos/${game.slug}`}
    data-game={game.slug}
    className="group flex flex-col gap-3 overflow-hidden rounded-4xl bg-(--game) p-6 text-ink shadow-lg transition-all hover:-translate-y-1 hover:shadow-2xl"
  >
    <GamePreview slug={game.slug} />
    <h2 className="text-2xl leading-tight font-black">{game.name}</h2>
    <p className="text-base leading-snug">{game.tagline}</p>
    <span className="mt-auto inline-flex items-center gap-2 self-start rounded-full bg-ink px-6 py-3 text-base font-bold text-surface transition-transform group-hover:scale-105">
      <PlayIcon className="h-4 w-4" />
      Jugar
    </span>
  </Link>
);
