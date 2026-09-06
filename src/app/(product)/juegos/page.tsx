import type { Metadata } from 'next';
import { AdivinaScreen } from './adivina-screen';

export const metadata: Metadata = {
  title: '¡Adivina la palabra! — Ejercicio de lectura labial',
  description:
    'Juega a ¡Adivina la palabra!: un ejercicio de logopedia online para practicar lectura labial. Elige la palabra que articula el avatar entre cuatro tarjetas, con dificultad progresiva.',
  alternates: { canonical: '/juegos' },
};

export default function Juegos() {
  return <AdivinaScreen />;
}
