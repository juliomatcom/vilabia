import type { Metadata } from 'next';
import { pageSeo } from '@/app/seo';
import {
  CodeIcon,
  GitHubIcon,
  LightbulbIcon,
  ShareIcon,
  StethoscopeIcon,
  type IconProps,
} from '@/components/icons';

export const metadata: Metadata = pageSeo({
  title: 'Contribuir: ayuda a mejorar Vilabia',
  description:
    'Vilabia es gratuita y abierta. Comparte la web, avisa de errores, propón palabras y frases o colabora con el código.',
  path: '/contribuir',
});

const REPO = 'https://github.com/juliomatcom/vilabia';
const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' } as const;

const BUTTON_CLASS =
  'inline-flex items-center gap-2 self-start rounded-full bg-brand px-5 py-2.5 text-sm font-bold tracking-wide text-white shadow-md transition-colors hover:bg-brand-deep';

type Way = {
  readonly Icon: (props: IconProps) => React.JSX.Element;
  readonly title: string;
  readonly text: string;
  readonly cta?: { readonly label: string; readonly href: string };
};

const WAYS: readonly Way[] = [
  {
    Icon: ShareIcon,
    title: 'Cuéntaselo a alguien',
    text: 'La mejor ayuda es la más sencilla. Si conoces a una persona con pérdida auditiva, a una familia o a un logopeda, enséñale Vilabia. Cuanta más gente la use, más mejora.',
  },
  {
    Icon: LightbulbIcon,
    title: 'Avísanos de un fallo o una idea',
    text: '¿Una palabra mal pronunciada, una frase rara, algo que no funciona o algo que echas en falta? Cuéntanoslo con tus palabras, no hace falta saber de informática.',
    cta: { label: 'Escribir un mensaje', href: `${REPO}/issues/new` },
  },
  {
    Icon: StethoscopeIcon,
    title: 'Eres logopeda o profesional',
    text: 'Tu criterio vale mucho: ayúdanos a revisar las palabras y las frases, y a proponer ejercicios nuevos que de verdad sirvan en consulta.',
    cta: { label: 'Proponer ejercicios', href: `${REPO}/issues/new` },
  },
  {
    Icon: CodeIcon,
    title: 'Programas',
    text: 'El código es abierto y está en GitHub. Puedes mirarlo, copiarlo y proponer mejoras. Todo se comparte con licencia CC BY 4.0.',
    cta: { label: 'Ver el código', href: REPO },
  },
];

const STEPS: readonly string[] = [
  'Pulsa el botón de GitHub.',
  'Crea una cuenta gratuita de GitHub, o entra si ya la tienes. Es solo para escribirnos; Vilabia sigue sin pedirte nada.',
  'Pulsa «New issue», escribe tu mensaje y envíalo.',
];

export default function Contribuir() {
  return (
    <div className="flex flex-1 flex-col gap-8 pb-8">
      <section className="relative isolate overflow-hidden rounded-3xl bg-hero p-8 sm:p-12">
        <GitHubIcon className="pointer-events-none absolute -top-8 -right-8 -z-10 h-56 w-56 text-ink opacity-10 sm:h-72 sm:w-72" />
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl lg:text-5xl">
            Ayúdanos a mejorar Vilabia
          </h1>
          <p className="text-base text-ink/80 sm:text-lg">
            Vilabia es gratuita y se hace entre todos. Puedes ayudar en un minuto, sin ser experto
            en nada. Elige la forma que más te encaje.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {WAYS.map(({ Icon, title, text, cta }) => (
          <article
            key={title}
            className="flex flex-col gap-4 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-edge/60 sm:p-8"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-hero text-ink">
              <Icon className="h-6 w-6" />
            </span>
            <h2 className="text-xl font-bold text-ink sm:text-2xl">{title}</h2>
            <p className="text-sm text-ink-soft sm:text-base">{text}</p>
            {cta ? (
              <a href={cta.href} {...EXTERNAL} className={`${BUTTON_CLASS} mt-auto`}>
                <GitHubIcon className="h-5 w-5" />
                {cta.label}
              </a>
            ) : null}
          </article>
        ))}
      </div>

      <section className="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-edge/60 sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Cómo escribirnos, paso a paso</h2>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-4 rounded-2xl bg-panel p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                {i + 1}
              </span>
              <span className="text-sm text-ink-soft sm:text-base">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-ink-soft">
          ¿Prefieres no usar GitHub? Escríbenos por{' '}
          <a
            href="https://x.com/depre_cuba"
            {...EXTERNAL}
            className="font-semibold text-ink underline decoration-transparent transition-colors hover:decoration-current"
          >
            X
          </a>
          .
        </p>
      </section>
    </div>
  );
}
