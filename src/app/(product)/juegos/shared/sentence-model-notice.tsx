'use client';

import { SparklesIcon, WarningIcon } from '@/components/icons';
import type { RoundSource } from '@/lib/application/games/frases/deal';
import type { SentenceMode, SentenceModelView } from '@/components/sentence-model/store';

const STATUS_TEXT: Readonly<Record<Exclude<SentenceModelView['status'], 'downloading'>, string>> = {
  checking: 'Comprobando si tu equipo puede crear frases nuevas…',
  unsupported: 'Este equipo no puede crear frases nuevas. Estás jugando con las preparadas.',
  generating: 'La IA está creando frases. Mientras tanto, juegas con las preparadas.',
  ready: 'La IA está creando frases nuevas para ti. Puede equivocarse.',
  prepared: 'Estás jugando con las frases preparadas.',
  failed: 'No se han podido crear frases nuevas. Seguimos con las que ya tenemos.',
};

const MODES: readonly { readonly mode: SentenceMode; readonly label: string }[] = [
  { mode: 'prepared', label: 'Preparadas' },
  { mode: 'ai', label: 'Nuevas con IA' },
];

const ModeSelector = ({ view }: { readonly view: SentenceModelView }) => (
  <div role="radiogroup" aria-label="Frases" className="flex flex-wrap gap-2">
    {MODES.map(({ mode, label }) => {
      const disabled = mode === 'ai' && view.availability === 'unsupported';
      return (
        <label
          key={mode}
          className={`inline-flex min-h-11 items-center justify-center rounded-full border border-edge px-4 py-2 text-sm font-bold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
            view.mode === mode ? 'bg-brand text-white' : 'bg-surface text-ink'
          } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
        >
          <input
            type="radio"
            name="frases-modo"
            value={mode}
            checked={view.mode === mode}
            disabled={disabled}
            onChange={() => view.chooseMode(mode)}
            className="sr-only"
          />
          {label}
        </label>
      );
    })}
  </div>
);

const DownloadProgress = ({ view }: { readonly view: SentenceModelView }) => (
  <>
    <p>
      {view.cached
        ? `Preparando la IA: ${view.progress} %.`
        : `Descargando la IA: ${view.progress} %. Solo la primera vez (2,3 GB).`}{' '}
      Mientras tanto, juegas con las frases preparadas.
    </p>
    <div
      role="progressbar"
      aria-label={view.cached ? 'Preparación de la IA' : 'Descarga de la IA'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={view.progress}
      className="h-2 w-full overflow-hidden rounded-full bg-edge"
    >
      <span
        aria-hidden="true"
        className="block h-full rounded-full bg-brand transition-[width]"
        style={{ width: `${view.progress}%` }}
      />
    </div>
  </>
);

export const SentenceModelNotice = ({
  view,
  source,
}: {
  readonly view: SentenceModelView;
  readonly source: RoundSource;
}) => {
  const warning = view.status === 'unsupported' || view.status === 'failed';
  const Icon = warning ? WarningIcon : SparklesIcon;
  return (
    <section
      aria-label="Frases con IA"
      className={`flex flex-col gap-4 rounded-2xl border-l-8 px-5 py-4 shadow-sm sm:flex-row sm:items-center ${
        warning ? 'border-warn-edge bg-warn text-warn-ink' : 'border-brand bg-surface text-ink'
      }`}
    >
      <div className="flex flex-1 items-start gap-3">
        <Icon className="mt-0.5 h-6 w-6 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
          <p className="text-base font-bold">
            {source === 'ai' ? 'Frase creada con IA' : 'Frase preparada'}
          </p>
          <div role="status" className="flex flex-col items-start gap-2">
            {view.status === 'downloading' ? (
              <DownloadProgress view={view} />
            ) : (
              <p>{STATUS_TEXT[view.status]}</p>
            )}
          </div>
          {view.status === 'failed' && (
            <button
              type="button"
              onClick={view.retry}
              className="mt-1 min-h-11 cursor-pointer self-start rounded-full bg-brand px-5 py-2 text-sm font-bold text-white shadow-md hover:bg-brand-deep"
            >
              Reintentar
            </button>
          )}
        </div>
      </div>
      <ModeSelector view={view} />
    </section>
  );
};
