import Link from 'next/link';
import { DownloadIcon, PlayIcon, RefreshIcon } from '@/components/icons';
import type { ConversationModel } from '@/components/sentence-model/conversation';
import { WarmUp } from './warm-up';

const CARD =
  'mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-4xl bg-surface px-6 py-10 text-center text-ink shadow-md ring-1 ring-edge';

const PRIMARY =
  'inline-flex gap-2 min-h-12 cursor-pointer items-center justify-center rounded-full bg-ink px-8 py-3 text-lg font-bold text-surface shadow-md hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

export const CheckingState = () => (
  <div className="flex flex-1 items-center justify-center py-16">
    <p role="status" className="text-base font-medium text-ink-soft">
      Comprobando tu equipo…
    </p>
  </div>
);

export const IncompatibleState = () => (
  <section className={CARD}>
    <h2 className="text-xl font-black text-ink">Este juego necesita un ordenador más potente</h2>
    <p className="text-base text-ink-soft">
      La logopeda usa inteligencia artificial dentro de tu navegador y este equipo no puede
      ejecutarla. Prueba en un ordenador con tarjeta gráfica reciente, con Chrome o Edge
      actualizado.
    </p>
    <Link href="/juegos" className={PRIMARY}>
      Ver otros juegos
    </Link>
  </section>
);

const STEPS = [
  'Mira sus labios: te habla sin voz.',
  'Contéstale por escrito.',
  '¿No la entiendes? Pídele que lo diga más fácil.',
];

const LoadingBar = ({ progress }: { readonly progress: number }) => (
  <div className="flex w-full flex-col gap-2">
    <p role="status" className="text-base font-semibold text-ink">
      Preparando a la logopeda: {progress} %
    </p>
    <div
      role="progressbar"
      aria-label="Preparando a la logopeda"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      className="h-3 w-full overflow-hidden rounded-full bg-edge"
    >
      <span
        aria-hidden="true"
        className="block h-full rounded-full bg-brand transition-[width]"
        style={{ width: `${progress}%` }}
      />
    </div>
  </div>
);

const isLoading = ({ ready, failure, loading, cached }: ConversationModel): boolean =>
  !ready && failure === undefined && (loading || cached);

const StartAction = ({
  conversation,
  onStart,
}: {
  readonly conversation: ConversationModel;
  readonly onStart: () => void;
}) => {
  if (conversation.ready) {
    return (
      <button type="button" onClick={onStart} className={PRIMARY}>
        <PlayIcon className="h-[1.2em] w-[1.2em] shrink-0" />
        Empezar
      </button>
    );
  }
  if (conversation.failure?.phase === 'load') {
    return (
      <>
        <p role="alert" className="text-base font-semibold text-ink">
          No se ha podido preparar a la logopeda.
        </p>
        <button type="button" onClick={() => void conversation.retry()} className={PRIMARY}>
          <RefreshIcon className="h-[1.2em] w-[1.2em] shrink-0" />
          Reintentar
        </button>
      </>
    );
  }
  if (isLoading(conversation)) {
    return <LoadingBar progress={conversation.progress} />;
  }
  return (
    <>
      <button type="button" onClick={() => void conversation.start()} className={PRIMARY}>
        <DownloadIcon className="h-[1.2em] w-[1.2em] shrink-0" />
        Descargar
      </button>
      <p className="text-sm text-ink-soft">
        La primera vez se descargan 2,3 GB. Después ya no hace falta.
      </p>
    </>
  );
};

export const StartState = ({
  conversation,
  onStart,
}: {
  readonly conversation: ConversationModel;
  readonly onStart: () => void;
}) => (
  <section className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-4xl bg-surface text-ink shadow-lg ring-1 ring-edge md:grid-cols-2">
    <WarmUp active={isLoading(conversation)} />
    <div className="flex flex-col justify-center gap-6 p-6 md:p-8">
      <h2 className="text-2xl leading-tight font-black">¿Charlamos un rato?</h2>
      <ol className="flex flex-col gap-4">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-center gap-4 text-lg leading-snug font-medium">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tile font-black"
            >
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <div className="flex min-h-24 flex-col items-start justify-center gap-3">
        <StartAction conversation={conversation} onStart={onStart} />
      </div>
    </div>
  </section>
);
