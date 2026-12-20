import type { Metadata } from 'next';
import { GAMES } from '@/lib/application/games';
import { pageSeo } from '@/app/seo';
import { GameCard } from './game-card';

export const metadata: Metadata = pageSeo({
  title: 'Juegos de lectura labial',
  description:
    'Siete juegos gratis para practicar la lectura labial: palabras, sílabas, frases y conversaciones de cada día que articula un avatar animado, con dificultad progresiva y sin registro.',
  path: '/juegos',
});

export default function Juegos() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <h1 className="text-center text-2xl font-bold tracking-wide text-ink uppercase">
        Selección de juegos Vilabia
      </h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {GAMES.map((game) => (
          <GameCard key={game.slug} game={game} />
        ))}
      </div>
    </div>
  );
}
