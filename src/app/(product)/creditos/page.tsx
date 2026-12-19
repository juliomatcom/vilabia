import type { Metadata } from 'next';
import { SITE_URL, pageSeo } from '@/app/seo';
import Image from 'next/image';
import Link from 'next/link';
import { CodeIcon, HeartIcon, StethoscopeIcon } from '@/components/icons';
import { Mark } from '@/components/wordmark';

export const metadata: Metadata = pageSeo({
  title: 'Créditos: quién hace Vilabia',
  description:
    'Vilabia nace de la unión de una logopeda y un programador: Cristina Vega, logopeda en Gijón, y Julio César Martín, desarrollador.',
  path: '/creditos',
});

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'Créditos: quién hace Vilabia',
  url: `${SITE_URL}/creditos`,
  inLanguage: 'es-ES',
  mainEntity: [
    {
      '@type': 'Person',
      name: 'Cristina Vega',
      jobTitle: 'Logopeda',
      url: 'https://www.tulogopeda.org/quienes-somos-41',
      workLocation: { '@type': 'Place', name: 'Gijón, Asturias' },
    },
    {
      '@type': 'Person',
      name: 'Julio César Martín',
      jobTitle: 'Desarrollador de software',
      sameAs: ['https://github.com/juliomatcom', 'https://x.com/depre_cuba'],
    },
  ],
};

const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' } as const;

const LINK_CLASS =
  'inline-flex items-center gap-1.5 rounded-full bg-panel px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-brand hover:text-white';

const ROLE_CLASS =
  'inline-flex items-center gap-2 self-start rounded-full bg-hero px-3.5 py-1.5 text-xs font-bold tracking-wider text-ink uppercase';

const CONTRIBUTIONS: readonly { readonly who: string; readonly what: string }[] = [
  {
    who: 'Cristina',
    what: 'Decide qué se enseña y cómo: las frases de los juegos y la guía de las formas de la boca nacen de su práctica clínica.',
  },
  {
    who: 'César',
    what: 'Lo convierte en producto: del texto al avatar que articula, los juegos y la web, abiertos y gratis en el navegador.',
  },
];

export default function Creditos() {
  return (
    <div className="flex flex-1 flex-col gap-8 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <section className="relative isolate overflow-hidden rounded-3xl bg-hero p-8 sm:p-12">
        <Mark className="pointer-events-none absolute -top-6 -right-6 -z-10 h-56 w-56 opacity-20 sm:h-72 sm:w-72" />
        <div className="flex flex-col gap-4">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-surface px-3.5 py-1.5 text-xs font-bold tracking-wider text-brand-deep uppercase shadow-sm">
            <HeartIcon className="h-4 w-4" />
            Créditos
          </span>
          <h1 className="text-3xl font-bold text-ink sm:text-4xl lg:text-5xl">
            Dos oficios, un mismo objetivo
          </h1>
          <p className="text-base text-ink/80 sm:text-lg">
            Vilabia existe porque una logopeda sabe cómo se aprende a leer los labios y un
            programador supo convertirlo en juego.
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-6">
        <article className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-md ring-1 ring-edge/60 transition-shadow hover:shadow-xl md:flex-row">
          <div className="relative aspect-[4/3] w-full shrink-0 bg-stage md:aspect-auto md:min-h-80 md:w-80 lg:w-96">
            <Image
              src="/cristina-vega.jpg"
              alt="Cristina Vega, logopeda, sentada en su consulta"
              fill
              unoptimized
              sizes="(min-width: 1024px) 24rem, (min-width: 768px) 20rem, 100vw"
              className="object-cover object-[50%_25%]"
            />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-4 p-6 sm:p-10">
            <span className={ROLE_CLASS}>
              <StethoscopeIcon className="h-4 w-4" />
              Logopeda
            </span>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl lg:text-4xl">Cristina Vega</h2>
            <p className="text-sm text-ink-soft sm:text-base">
              Logopeda diplomada por la Universidad Pontificia de Salamanca. Atiende en Gijón, en
              equipo con otra logopeda, con tratamientos multidisciplinares junto a foniatras,
              otorrinos, psicólogos y pediatras. Pone el criterio clínico de Vilabia.
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              <a
                href="https://www.tulogopeda.org/quienes-somos-41"
                {...EXTERNAL}
                className={LINK_CLASS}
              >
                tulogopeda.org
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </article>

        <article className="flex flex-col overflow-hidden rounded-3xl bg-surface shadow-md ring-1 ring-edge/60 transition-shadow hover:shadow-xl md:flex-row">
          <div className="relative aspect-[4/3] w-full shrink-0 bg-stage md:aspect-auto md:min-h-80 md:w-80 lg:w-96">
            <Image
              src="/julio-martin.jpg"
              alt="Julio César Martín, programador"
              fill
              unoptimized
              sizes="(min-width: 1024px) 24rem, (min-width: 768px) 20rem, 100vw"
              className="object-cover object-[62%_52%]"
            />
          </div>
          <div className="flex flex-1 flex-col justify-center gap-4 p-6 sm:p-10">
            <span className={ROLE_CLASS}>
              <CodeIcon className="h-4 w-4" />
              Programador
            </span>
            <h2 className="text-2xl font-bold text-ink sm:text-3xl lg:text-4xl">
              Julio César Martín
            </h2>
            <p className="text-sm text-ink-soft sm:text-base">
              Desarrollador de software. Diseña y programa Vilabia: el motor que convierte texto en
              movimientos de boca, el avatar, los juegos y esta web.
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              <a href="https://github.com/juliomatcom" {...EXTERNAL} className={LINK_CLASS}>
                GitHub
                <span aria-hidden="true">↗</span>
              </a>
              <a href="https://x.com/depre_cuba" {...EXTERNAL} className={LINK_CLASS}>
                X<span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </article>
      </div>

      <section className="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-edge/60 sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Qué aporta cada una</h2>
        <dl className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {CONTRIBUTIONS.map(({ who, what }) => (
            <div key={who} className="flex flex-col gap-1 rounded-2xl bg-panel p-5">
              <dt className="text-sm font-bold tracking-wide text-brand-deep uppercase">{who}</dt>
              <dd className="text-sm text-ink-soft sm:text-base">{what}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-edge/60 sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Frases nuevas con IA</h2>
        <p className="text-sm text-ink-soft sm:text-base">
          Las frases nuevas de los juegos las crea Tiny Aya (Cohere Labs, CC BY-NC 4.0), un modelo
          que se ejecuta en tu navegador y que solo puede usarse sin fines comerciales. La primera
          vez que se usa, se descarga desde Hugging Face y queda guardado en la caché del navegador.
        </p>
      </section>

      <section className="flex flex-col items-start gap-4 rounded-3xl bg-hero p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <p className="text-sm text-ink/90 sm:text-base">
          Vilabia es de uso libre. El código, los textos y las listas de palabras y frases se
          comparten bajo licencia CC BY 4.0: reutilízalos citando a Vilabia.
        </p>
        <Link
          href="/juegos"
          className="rounded-full bg-brand px-6 py-3 text-sm font-bold tracking-wide whitespace-nowrap text-white uppercase shadow-md transition-colors hover:bg-brand-deep"
        >
          Practicar ahora
        </Link>
      </section>
    </div>
  );
}
