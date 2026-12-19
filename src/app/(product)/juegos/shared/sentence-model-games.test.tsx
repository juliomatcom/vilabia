import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { resetProgress } from '@/components/progress';
import {
  configureSentenceModel,
  resetSentenceModel,
  SENTENCE_MODE_KEY,
} from '@/components/sentence-model/store';
import type {
  TinyAyaRequest,
  TinyAyaResponse,
} from '@/components/sentence-model/tiny-aya-protocol';
import { forgetRecentSentences } from '@/components/recent-sentences';
import { acceptGenerated } from '@/lib/application/games/frases/generate';
import { MIN_STORAGE_BYTES, type QualifyFacts } from '@/lib/application/games/frases/qualify';
import { createQueFrase } from '@/lib/application/games/frases/que-frase';
import { DEFAULT_THEME } from '@/lib/application/games/frases/shared';
import { THEMES } from '@/lib/domain/phrases';
import { OrdenaScreen } from '../ordena-la-frase/screen';
import { QueFraseScreen } from '../que-frase-dijo/screen';
import { chooseGameTheme } from './theme-picker';

const theme = THEMES[0]!;

const GOOD_FACTS: QualifyFacts = {
  adapter: true,
  shaderF16: true,
  phoneOrTablet: false,
  saveData: false,
  deviceMemoryGb: 8,
  storageFreeBytes: MIN_STORAGE_BYTES,
  modelCached: false,
};

const UNSUPPORTED_FACTS: QualifyFacts = { ...GOOD_FACTS, adapter: false };

const RAW = [
  'El dragón verde canta ópera.',
  'Mi robot cocina paella valenciana.',
  'La ballena toca el violín.',
  'Un pingüino conduce un autobús.',
  'El castillo flota entre las nubes.',
  'Los piratas buscan un tesoro dorado.',
  'La bruja prepara pócimas brillantes.',
  'El astronauta saluda desde la luna.',
  'Un tigre toca la batería.',
  'La tortuga corre por el jardín.',
].join('\n');

type FakeWorker = {
  onmessage: ((event: MessageEvent<TinyAyaResponse>) => void) | null;
  onerror: ((event: Event) => void) | null;
  postMessage: jest.Mock<void, [TinyAyaRequest]>;
  terminate: jest.Mock<void, []>;
  posted: TinyAyaRequest[];
  emit: (response: TinyAyaResponse) => void;
  fail: (message: string) => void;
};

const fakeWorker = (): FakeWorker => {
  const posted: TinyAyaRequest[] = [];
  const fake: FakeWorker = {
    onmessage: null,
    onerror: null,
    posted,
    postMessage: jest.fn((message: TinyAyaRequest) => {
      posted.push(message);
    }),
    terminate: jest.fn(),
    emit: (response) => {
      act(() => {
        fake.onmessage?.({ data: response } as MessageEvent<TinyAyaResponse>);
      });
    },
    fail: (message) => {
      act(() => {
        fake.onerror?.({ message, error: new Error(message) } as ErrorEvent);
      });
    },
  };
  return fake;
};

const useFakeModel = ({
  facts = GOOD_FACTS,
  worker,
}: {
  readonly facts?: QualifyFacts;
  readonly worker?: FakeWorker;
} = {}) => {
  resetSentenceModel();
  configureSentenceModel({
    readFacts: async () => facts,
    createWorker: () => (worker ?? fakeWorker()) as unknown as Worker,
  });
};

describe('sentence model in the themed games', () => {
  beforeEach(() => {
    jest.spyOn(console, 'info').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
    resetSentenceModel();
    forgetRecentSentences();
    chooseGameTheme(DEFAULT_THEME);
    try {
      localStorage.clear();
    } catch {
      // storage unavailable
    }
  });

  afterEach(() => {
    resetSentenceModel();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('uses prepared sentences before the model is ready, then generated ones after', async () => {
    const worker = fakeWorker();
    useFakeModel({ worker });
    expect(acceptGenerated(RAW, { seen: theme.sentences })).toHaveLength(10);
    render(<QueFraseScreen />);
    const expected = createQueFrase(() => 0, { theme: DEFAULT_THEME });

    await waitFor(() => expect(worker.posted).toHaveLength(1));
    expect(screen.getByRole('radio', { name: 'Nuevas con IA' })).toBeChecked();
    expect(screen.getByText('Frase preparada')).toBeInTheDocument();
    expect(screen.queryByText('Frase creada con IA')).not.toBeInTheDocument();

    worker.emit({ type: 'progress', percent: 34 });
    expect(
      screen.getByText(
        'Descargando la IA: 34 %. Solo la primera vez (2,3 GB). Mientras tanto, juegas con las frases preparadas.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Descarga de la IA' })).toHaveAttribute(
      'aria-valuenow',
      '34',
    );

    jest.useFakeTimers();
    worker.emit({ type: 'loaded', seconds: 1 });
    expect(
      screen.getByText('La IA está creando frases. Mientras tanto, juegas con las preparadas.'),
    ).toBeInTheDocument();

    worker.emit({ type: 'result', raw: RAW, seconds: 2 });
    expect(
      screen.getByText('La IA está creando frases nuevas para ti. Puede equivocarse.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Frase preparada')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    fireEvent.click(screen.getByRole('button', { name: expected.round.target }));
    act(() => jest.advanceTimersByTime(1600));

    expect(screen.getByText('Frase creada con IA')).toBeInTheDocument();
    expect(screen.queryByText('Frase preparada')).not.toBeInTheDocument();
    screen.getAllByRole('button').forEach((button) => {
      expect(button).not.toHaveTextContent('Frase creada con IA');
      expect(button).not.toHaveTextContent('Frase preparada');
    });
  });

  it('terminates the worker and deals no generated sentence after choosing Preparadas', async () => {
    const worker = fakeWorker();
    useFakeModel({ worker });
    render(<QueFraseScreen />);

    await waitFor(() => expect(worker.posted).toHaveLength(1));
    fireEvent.click(screen.getByRole('radio', { name: 'Preparadas' }));
    expect(worker.terminate).toHaveBeenCalled();
    expect(screen.getByText('Estás jugando con las frases preparadas.')).toBeInTheDocument();

    worker.emit({ type: 'result', raw: RAW, seconds: 1 });
    expect(screen.getByText('Frase preparada')).toBeInTheDocument();
    expect(screen.queryByText('Frase creada con IA')).not.toBeInTheDocument();
    expect(localStorage.getItem(SENTENCE_MODE_KEY)).toBe('prepared');
  });

  it('reports a worker failure, falls back to prepared and logs the real cause', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const worker = fakeWorker();
    useFakeModel({ worker });
    render(<QueFraseScreen />);

    await waitFor(() => expect(worker.posted).toHaveLength(1));
    worker.emit({ type: 'error', message: 'la GPU se ha perdido' });

    expect(
      screen.getByText('No se han podido crear frases nuevas. Seguimos con las que ya tenemos.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.getByText('Frase preparada')).toBeInTheDocument();
    expect(worker.terminate).toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(
      '[vilabia:ai]',
      expect.stringContaining('failed while'),
      'la GPU se ha perdido',
    );
  });

  it('keeps the session in play when the model fails halfway', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const worker = fakeWorker();
    useFakeModel({ worker });
    render(<QueFraseScreen />);
    const expected = createQueFrase(() => 0, { theme: DEFAULT_THEME });
    await waitFor(() => expect(worker.posted).toHaveLength(1));

    jest.useFakeTimers();
    worker.emit({ type: 'result', raw: RAW, seconds: 2 });
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir' }));
    fireEvent.click(screen.getByRole('button', { name: expected.round.target }));
    act(() => jest.advanceTimersByTime(1600));
    expect(screen.getByText('Frase 2 de 10')).toBeInTheDocument();

    worker.emit({ type: 'error', message: 'la GPU se ha perdido' });
    expect(screen.getByText('Frase 2 de 10')).toBeInTheDocument();
    expect(screen.getByText('Frase creada con IA')).toBeInTheDocument();
  });

  it('does not announce a download when the model is already on the device', async () => {
    const worker = fakeWorker();
    useFakeModel({ worker, facts: { ...GOOD_FACTS, modelCached: true } });
    render(<QueFraseScreen />);
    await waitFor(() => expect(worker.posted).toHaveLength(1));

    worker.emit({ type: 'progress', percent: 34 });
    expect(
      screen.getByText('Preparando la IA: 34 %. Mientras tanto, juegas con las frases preparadas.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Descargando/)).not.toBeInTheDocument();
  });

  it('disables Nuevas con IA and explains why when the device does not qualify', async () => {
    useFakeModel({ facts: UNSUPPORTED_FACTS });
    render(<QueFraseScreen />);

    await waitFor(() =>
      expect(
        screen.getByText(
          'Este equipo no puede crear frases nuevas. Estás jugando con las preparadas.',
        ),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole('radio', { name: 'Nuevas con IA' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Preparadas' })).toBeChecked();
    expect(screen.getByText('Frase preparada')).toBeInTheDocument();
  });

  it('keeps the chosen mode when switching game', async () => {
    const worker = fakeWorker();
    useFakeModel({ worker });
    const first = render(<QueFraseScreen />);
    await waitFor(() => expect(worker.posted).toHaveLength(1));
    fireEvent.click(screen.getByRole('radio', { name: 'Preparadas' }));
    first.unmount();

    render(<OrdenaScreen />);
    expect(screen.getByRole('radio', { name: 'Preparadas' })).toBeChecked();
    expect(screen.getByText('Estás jugando con las frases preparadas.')).toBeInTheDocument();
  });

  it('hides the selector and tag on Frases largas', async () => {
    useFakeModel({ facts: UNSUPPORTED_FACTS });
    render(<QueFraseScreen />);
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: 'Preparadas' })).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Frases largas' }));

    expect(screen.queryByRole('radiogroup', { name: 'Frases' })).not.toBeInTheDocument();
    expect(screen.queryByText('Frase preparada')).not.toBeInTheDocument();
    expect(screen.queryByText('Frase creada con IA')).not.toBeInTheDocument();
  });
});
