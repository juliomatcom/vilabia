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
  {
    slug: 'letra-a-letra',
    name: 'Letra a letra',
    tagline: 'Lee una palabra en sus labios y escríbela entera. Cada pista descubre una letra.',
    seo: {
      title: 'Letra a letra — Lee los labios y escribe la palabra',
      description:
        'Ejercicio de lectura labial por temas: países, capitales, comida, animales, colores, familia, profesiones y más. Lee la palabra en los labios, escríbela y pide pistas letra a letra.',
    },
  },
  {
    slug: 'frases-por-silaba',
    name: 'Frases por sílaba',
    tagline:
      'Frases cortas para practicar una sílaba: ba, pa, ma… El avatar dice una y tú eliges cuál ha sido.',
    seo: {
      title: 'Frases por sílaba — Lectura labial de frases cortas',
      description:
        'Ejercicio de lectura labial con frases cortas agrupadas por sílabas (ba, ma, pa, ta…), preparadas por logopedas. El avatar articula una frase y eliges cuál ha dicho.',
    },
  },
  {
    slug: 'que-frase-dijo',
    name: '¿Qué frase dijo?',
    tagline: 'Elige un tema. El avatar dice una frase y tú la encuentras entre cuatro.',
    seo: {
      title: '¿Qué frase dijo? — Ejercicio de lectura labial de frases',
      description:
        'Practica la lectura labial con frases de cada día: elige un tema, mira cómo el avatar articula una frase y encuéntrala entre cuatro. Ejercicio de logopedia online gratis.',
    },
  },
  {
    slug: 'ordena-la-frase',
    name: 'Ordena la frase',
    tagline: 'El avatar dice una frase y tú colocas sus palabras en el orden en que las dijo.',
    seo: {
      title: 'Ordena la frase — Lectura labial y memoria',
      description:
        'Ejercicio de lectura labial y memoria: mira cómo el avatar articula una frase y ordena sus palabras desordenadas. Logopedia online para niños y adultos.',
    },
  },
  {
    slug: 'construye-la-frase',
    name: 'Construye la frase',
    tagline:
      'Como Ordena la frase, pero con palabras de más: elige solo las que dijo el avatar y ponlas en orden.',
    seo: {
      title: 'Construye la frase — Lectura labial con palabras de más',
      description:
        'Ejercicio de lectura labial: el avatar articula una frase de un tema cotidiano y la construyes eligiendo sus palabras entre otras que sobran. Logopedia online gratis.',
    },
  },
  {
    slug: 'juego-libre',
    name: 'Juego libre',
    tagline: 'Escribe lo que quieras o pulsa una letra y mira cómo se mueve la boca.',
    seo: {
      title: 'Juego libre — Escribe y mira cómo se mueve la boca',
      description:
        'Juego libre de lectura labial: escribe una palabra o una frase, o pulsa una letra, y mira cómo el avatar articula cada sonido. Práctica de logopedia online gratis.',
    },
  },
  {
    slug: 'habla-con-la-logopeda',
    name: 'Habla con la logopeda',
    tagline: 'Charla con la logopeda: lee sus labios y contéstale por escrito.',
    seo: {
      title: 'Habla con la logopeda — Conversación para leer los labios',
      description:
        'Practica la lectura labial conversando: elige un tema, lee los labios de la logopeda y contéstale por escrito. Con pistas y letra ampliable. Gratis y sin registro.',
    },
  },
];

export const gameBySlug = (slug: string): GameMeta | undefined =>
  GAMES.find((game) => game.slug === slug);
