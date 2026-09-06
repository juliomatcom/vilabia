import type { Metadata } from 'next';
import { ChatDotsIcon, ChildFaceIcon, ClockIcon, EarIcon, RocketIcon } from './hero-icons';
import { MicIcon } from '@/components/icons';
import { WelcomePlayer } from './welcome-player';

export const metadata: Metadata = {
  title: 'Logopedia online: aprende a leer los labios jugando',
  description:
    'Ejercicios gratuitos para entrenar la lectura labial con un avatar animado. Útil para logopedas, terapia con un logopeda infantil, y para personas con pérdida auditiva o hipoacusia.',
  alternates: { canonical: '/' },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Vilabia',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  description:
    'Ejercicios de logopedia online: entrena la lectura labial con un avatar animado. Apoyo para logopedas infantiles y de adultos, y para personas con pérdida auditiva o hipoacusia.',
  inLanguage: 'es-ES',
};

const BENEFITS: readonly {
  readonly title: string;
  readonly body: string;
  readonly icons: readonly [typeof ClockIcon, typeof ClockIcon];
}[] = [
  {
    title: 'Ejercicios a demanda',
    body: 'Entrena cuando quieras con rondas cortas y efectivas, sin cita previa.',
    icons: [ClockIcon, MicIcon],
  },
  {
    title: 'Divertido para niños',
    body: 'Dificultad progresiva y amena, con un avatar amigable y sin atascos.',
    icons: [ChildFaceIcon, RocketIcon],
  },
  {
    title: 'Apoyo para hipoacusia',
    body: 'Mejora tu lectura labial con subtítulos en pantalla y un avatar claro.',
    icons: [EarIcon, ChatDotsIcon],
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col gap-8 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-ink text-3xl font-bold lg:text-4xl">
          Logopedia online: aprende a leer los labios jugando
        </h1>
        <p className="text-ink-soft text-base">
          Ejercicios gratuitos para entrenar la lectura labial con un avatar animado. Útil para
          logopedas y personas con pérdida auditiva.
        </p>
      </div>

      <WelcomePlayer />

      <section className="grid gap-6 sm:grid-cols-3">
        {BENEFITS.map(({ title, body, icons: [First, Second] }) => (
          <div key={title} className="bg-surface flex flex-col gap-3 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <First className="text-ink h-7 w-7" />
              <Second className="text-ink h-6 w-6" />
            </div>
            <h2 className="text-ink text-sm font-bold tracking-wide uppercase">{title}</h2>
            <p className="text-ink-soft text-sm">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
