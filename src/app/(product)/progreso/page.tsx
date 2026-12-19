import type { Metadata } from 'next';
import { pageSeo } from '@/app/seo';
import { ProgressCards } from './progress-cards';

export const metadata: Metadata = {
  ...pageSeo({
    title: 'Progreso',
    description:
      'Tu avance en los juegos de lectura labial de Vilabia: nivel, dificultad y velocidad de cada juego, guardados en tu dispositivo.',
    path: '/progreso',
  }),
  robots: { index: false, follow: true },
};

export default function Progreso() {
  return <ProgressCards />;
}
