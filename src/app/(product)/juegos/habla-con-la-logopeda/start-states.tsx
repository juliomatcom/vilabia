import Link from 'next/link';

const CARD =
  'mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-4xl bg-surface px-6 py-10 text-center text-ink shadow-md ring-1 ring-edge';

const PRIMARY =
  'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-brand px-6 py-3 text-base font-bold text-white shadow-md hover:bg-brand-deep focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface';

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

export const StartState = ({
  cached,
  onStart,
}: {
  readonly cached: boolean;
  readonly onStart: () => void;
}) => (
  <section className={CARD}>
    <p className="text-base text-ink-soft">
      Lee los labios de la logopeda y contéstale por escrito.
    </p>
    <button type="button" onClick={onStart} className={PRIMARY}>
      {cached ? 'Empezar' : 'Descargar y empezar'}
    </button>
    {!cached && (
      <p className="text-sm text-ink-soft">
        La primera vez se descargan 2,3 GB. Después ya no hace falta.
      </p>
    )}
  </section>
);

export const LoadingState = ({ progress }: { readonly progress: number }) => (
  <section className={CARD}>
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
  </section>
);

export const LoadFailureState = ({ onRetry }: { readonly onRetry: () => void }) => (
  <section className={CARD}>
    <p role="alert" className="text-base font-semibold text-ink">
      No se ha podido preparar a la logopeda.
    </p>
    <button type="button" onClick={onRetry} className={PRIMARY}>
      Reintentar
    </button>
  </section>
);
