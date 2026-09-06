export type GameMeta = {
  readonly slug: string;
  readonly name: string;
  readonly tagline: string;
  readonly seo: {
    readonly title: string;
    readonly description: string;
  };
};

export const GAMES: readonly GameMeta[] = [
  {
    slug: 'adivina-la-palabra',
    name: '¡Adivina la palabra!',
    tagline: 'El avatar articula una palabra y tú eliges cuál es entre cuatro tarjetas.',
    seo: {
      title: '¡Adivina la palabra! — Ejercicio de lectura labial',
      description:
        'Juega a ¡Adivina la palabra!: un ejercicio de logopedia online para practicar lectura labial. Elige la palabra que articula el avatar entre cuatro tarjetas, con dificultad progresiva.',
    },
  },
];

export const gameBySlug = (slug: string): GameMeta | undefined =>
  GAMES.find((game) => game.slug === slug);
