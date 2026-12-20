import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetProgress } from '@/components/progress';
import { readBrowserFacts } from '@/components/sentence-model/device';
import { resetSentenceModel } from '@/components/sentence-model/store';
import { createTinyAyaWorker } from '@/components/sentence-model/tiny-aya-worker-factory';
import type {
  TinyAyaRequest,
  TinyAyaResponse,
} from '@/components/sentence-model/tiny-aya-protocol';
import { forgetVoices, setMuted } from '@/components/voice';
import { MIN_STORAGE_BYTES, type QualifyFacts } from '@/lib/application/games/frases/qualify';
import { HablaConLaLogopedaScreen } from './screen';

jest.mock('@/components/sentence-model/device', () => ({ readBrowserFacts: jest.fn() }));
jest.mock('@/components/sentence-model/tiny-aya-worker-factory', () => ({
  createTinyAyaWorker: jest.fn(),
}));

const readFacts = readBrowserFacts as jest.MockedFunction<typeof readBrowserFacts>;
const createWorker = createTinyAyaWorker as jest.MockedFunction<typeof createTinyAyaWorker>;

const SUPPORTED: QualifyFacts = {
  adapter: true,
  shaderF16: true,
  phoneOrTablet: false,
  saveData: false,
  deviceMemoryGb: 8,
  storageFreeBytes: MIN_STORAGE_BYTES,
  modelCached: false,
  secureContext: true,
  webgpuApi: true,
};

const UNSUPPORTED: QualifyFacts = { ...SUPPORTED, adapter: false, shaderF16: false };

type FakeWorker = {
  onmessage: ((event: MessageEvent<TinyAyaResponse>) => void) | null;
  onerror: ((event: Event) => void) | null;
  postMessage: jest.Mock<void, [TinyAyaRequest]>;
  terminate: jest.Mock<void, []>;
  posted: TinyAyaRequest[];
  emit: (response: TinyAyaResponse) => void;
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
  };
  return fake;
};

const settle = async () => {
  await act(async () => {
    for (let index = 0; index < 8; index += 1) await Promise.resolve();
  });
};

const renderScreen = async ({
  facts = SUPPORTED,
  worker = fakeWorker(),
}: {
  readonly facts?: QualifyFacts;
  readonly worker?: FakeWorker;
} = {}) => {
  readFacts.mockResolvedValue(facts);
  createWorker.mockReturnValue(worker as unknown as Worker);
  const rendered = render(<HablaConLaLogopedaScreen />);
  await settle();
  return { ...rendered, worker };
};

const openChat = async (worker: FakeWorker, { cached = false } = {}) => {
  if (!cached) fireEvent.click(screen.getByRole('button', { name: 'Descargar' }));
  await settle();
  expect(worker.posted[0]).toEqual({ type: 'load' });
  worker.emit({ type: 'loaded', seconds: 1 });
  await settle();
  fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  await settle();
};

const answer = async (text: string) => {
  fireEvent.change(screen.getByLabelText('Escribe tu respuesta'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  await settle();
};

const VOICES = [
  { name: 'Mónica', lang: 'es-ES', localService: true },
] as unknown as SpeechSynthesisVoice[];

class FakeUtterance {
  text: string;
  lang = '';
  rate = 1;
  volume = 1;
  voice: unknown;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

describe('Habla con la logopeda screen', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => VOICES,
        addEventListener: jest.fn(),
        cancel: jest.fn(),
        speak: jest.fn(),
      },
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: FakeUtterance,
    });
  });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Math, 'random').mockReturnValue(0);
    resetProgress();
    resetSentenceModel();
    forgetVoices();
    setMuted(false);
    readFacts.mockReset();
    createWorker.mockReset();
    try {
      localStorage.clear();
    } catch {
      // storage unavailable
    }
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('opens disabled with a plain message on an incompatible device', async () => {
    const { worker } = await renderScreen({ facts: UNSUPPORTED });

    expect(
      screen.getByRole('heading', { name: 'Este juego necesita un ordenador más potente' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'La logopeda usa inteligencia artificial dentro de tu navegador y este equipo no puede ejecutarla. Prueba en un ordenador con tarjeta gráfica reciente, con Chrome o Edge actualizado.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver otros juegos' })).toHaveAttribute(
      'href',
      '/juegos',
    );
    expect(screen.queryByText(/WebGPU|shader|GPU/i)).not.toBeInTheDocument();
    expect(createWorker).not.toHaveBeenCalled();
    expect(worker.posted).toHaveLength(0);
  });

  it('shows the start screen and downloads nothing before the click', async () => {
    const { worker } = await renderScreen();

    expect(screen.getByText('Contéstale por escrito.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar' })).toBeInTheDocument();
    expect(
      screen.getByText('La primera vez se descargan 2,3 GB. Después ya no hace falta.'),
    ).toBeInTheDocument();
    expect(createWorker).not.toHaveBeenCalled();
    expect(worker.posted).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Descargar' }));
    await settle();
    expect(worker.posted).toEqual([{ type: 'load' }]);
    expect(screen.getByRole('status')).toHaveTextContent('Preparando a la logopeda: 0 %');
    const bar = screen.getByRole('progressbar', { name: 'Preparando a la logopeda' });
    expect(bar).toHaveAttribute('aria-valuenow', '0');

    worker.emit({ type: 'progress', percent: 34 });
    expect(screen.getByRole('status')).toHaveTextContent('Preparando a la logopeda: 34 %');
    expect(bar).toHaveAttribute('aria-valuenow', '34');

    worker.emit({ type: 'loaded', seconds: 1 });
    await settle();
    expect(screen.queryByRole('log')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    await settle();
    expect(screen.getByRole('log', { name: 'Conversación' })).toBeInTheDocument();
    expect(screen.getByText('Lee mis labios')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Cómo funciona' })).toBeInTheDocument();
    expect(screen.queryByText('Hola, ¿de qué quieres hablar?')).not.toBeInTheDocument();
  });

  it('loads by itself on entry when cached and offers Empezar once ready', async () => {
    const { worker } = await renderScreen({ facts: { ...SUPPORTED, modelCached: true } });
    expect(worker.posted).toEqual([{ type: 'load' }]);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByText('Hola')).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(2800));
    expect(screen.getByText('Mamá')).toBeInTheDocument();
    worker.emit({ type: 'loaded', seconds: 1 });
    await settle();
    expect(screen.getByRole('button', { name: 'Empezar' })).toBeInTheDocument();
    expect(screen.queryByText('Estoy diciendo')).not.toBeInTheDocument();
    expect(screen.queryByText(/2,3 GB/)).not.toBeInTheDocument();
  });

  it('offers Reintentar when loading fails and opens the chat after retrying', async () => {
    const first = fakeWorker();
    const second = fakeWorker();
    createWorker
      .mockReturnValueOnce(first as unknown as Worker)
      .mockReturnValueOnce(second as unknown as Worker);
    readFacts.mockResolvedValue(SUPPORTED);
    render(<HablaConLaLogopedaScreen />);
    await settle();

    fireEvent.click(screen.getByRole('button', { name: 'Descargar' }));
    await settle();
    expect(first.posted).toEqual([{ type: 'load' }]);

    first.emit({ type: 'error', message: 'fallo de carga' });
    await settle();
    expect(screen.getByText('No se ha podido preparar a la logopeda.')).toBeInTheDocument();
    expect(first.terminate).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await settle();
    expect(createWorker).toHaveBeenCalledTimes(2);
    expect(second.posted).toEqual([{ type: 'load' }]);

    second.emit({ type: 'loaded', seconds: 1 });
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));
    expect(screen.getByRole('log', { name: 'Conversación' })).toBeInTheDocument();
  });

  it('turns sound off on entry, shows topics and hints, and lowers the next word limit', async () => {
    setMuted(false);
    const { worker } = await renderScreen({ facts: { ...SUPPORTED, modelCached: true } });
    await openChat(worker, { cached: true });

    expect(screen.getByRole('button', { name: 'Activar sonido' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Es una pregunta' })).toBeInTheDocument();
    expect(screen.getByText('Elige un tema o escribe el tuyo')).toBeInTheDocument();
    const topics = within(screen.getByRole('group', { name: 'Temas sugeridos' }))
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(topics).toEqual(['Comida', 'Familia', 'Animales', 'Vacaciones', 'Música', 'Películas']);
    expect(screen.queryByText('Hola, ¿de qué quieres hablar?')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pista' }));
    expect(screen.getByText('Hola, ¿de qué quieres hablar?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pista' })).not.toBeInTheDocument();

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Temas sugeridos' })).getByRole('button', {
        name: 'Comida',
      }),
    );
    await settle();
    expect(screen.queryByRole('group', { name: 'Temas sugeridos' })).not.toBeInTheDocument();
    expect(screen.getByText('Comida')).toBeInTheDocument();
    expect(worker.posted).toHaveLength(2);
    const request = worker.posted[1]!;
    expect(request.type).toBe('chat');
    if (request.type === 'chat') {
      expect(request.maxNewTokens).toBe(48);
      expect(request.messages[0]?.content).toContain('Tema elegido por la persona: Comida.');
      expect(request.messages[0]?.content).toContain('de 3 a 5 palabras');
      expect(request.messages[1]).toEqual({ role: 'user', content: 'Comida' });
    }
    expect(screen.getByText('La logopeda está pensando…')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Es una pregunta' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Escribe tu respuesta')).toBeDisabled();
  });

  it('hides each line, shows ? only on questions, replays and pauses from the avatar', async () => {
    const { worker } = await renderScreen();
    await openChat(worker);

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Temas sugeridos' })).getByRole('button', {
        name: 'Comida',
      }),
    );
    await settle();
    worker.emit({ type: 'result', raw: '¿Cuál es tu comida favorita?', seconds: 1 });
    await settle();

    expect(screen.queryByText('¿Cuál es tu comida favorita?')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Es una pregunta' })).toBeInTheDocument();
    const input = screen.getByLabelText('Escribe tu respuesta');
    expect(input).toBeEnabled();
    expect(input).toHaveFocus();

    const firstHints = screen.getAllByRole('button', { name: 'Pista' });
    fireEvent.click(firstHints[firstHints.length - 1]!);
    expect(screen.getByText('¿Cuál es tu comida favorita?')).toBeInTheDocument();

    await answer('La tortilla');
    worker.emit({ type: 'result', raw: 'Esa comida está muy rica.', seconds: 1 });
    await settle();

    expect(screen.queryByRole('img', { name: 'Es una pregunta' })).not.toBeInTheDocument();
    expect(screen.queryByText('Esa comida está muy rica.')).not.toBeInTheDocument();
    const commentHints = screen.getAllByRole('button', { name: 'Pista' });
    fireEvent.click(commentHints[commentHints.length - 1]!);
    expect(screen.getByText('Esa comida está muy rica.')).toBeInTheDocument();

    const playing = screen.queryByRole('button', { name: 'Pausar' });
    if (playing !== null) fireEvent.click(playing);
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Repetir' }));
    act(() => jest.advanceTimersByTime(1));
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeInTheDocument();
  });

  it('says the latest line again in easier words without counting it as a hint', async () => {
    const { worker } = await renderScreen();
    await openChat(worker);
    fireEvent.click(screen.getByRole('button', { name: 'Más fácil' }));
    await settle();
    expect(worker.posted).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Más fácil' })).not.toBeInTheDocument();

    await answer('Cine');
    worker.emit({ type: 'result', raw: '¿Cuál es tu película favorita?', seconds: 1 });
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Más fácil' }));
    await settle();
    expect(screen.getByText('La logopeda está pensando…')).toBeInTheDocument();
    worker.emit({ type: 'result', raw: '¿Qué película te gusta?', seconds: 1 });
    await settle();
    expect(screen.queryByText('¿Qué película te gusta?')).not.toBeInTheDocument();

    const hints = screen.getAllByRole('button', { name: 'Pista' });
    expect(hints).toHaveLength(2);
    fireEvent.click(hints[1]!);
    expect(screen.getByText('¿Qué película te gusta?')).toBeInTheDocument();
  });

  it('keeps conversation on a model failure and retries the same turn', async () => {
    const { worker } = await renderScreen();
    await openChat(worker);

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Temas sugeridos' })).getByRole('button', {
        name: 'Comida',
      }),
    );
    await settle();
    worker.emit({ type: 'error', message: 'la GPU se ha perdido' });
    await settle();

    expect(screen.getByText('La logopeda no ha podido responder.')).toBeInTheDocument();
    expect(screen.getByText('Comida')).toBeInTheDocument();
    expect(screen.getByLabelText('Escribe tu respuesta')).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await settle();
    expect(worker.posted).toHaveLength(3);
    expect(worker.posted[2]).toEqual(worker.posted[1]);
    expect(screen.getByText('La logopeda está pensando…')).toBeInTheDocument();

    worker.emit({ type: 'result', raw: '¿Cuál es tu comida favorita?', seconds: 1 });
    await settle();
    expect(screen.queryByText('La logopeda no ha podido responder.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Escribe tu respuesta')).toBeEnabled();
  });

  it('scales text with A−/A+, persists it and stops at each end', async () => {
    const { worker } = await renderScreen();
    await openChat(worker);

    const input = screen.getByLabelText('Escribe tu respuesta');
    const bubble = screen.getByText('Lee mis labios').parentElement!.parentElement!;
    const topic = within(screen.getByRole('group', { name: 'Temas sugeridos' })).getByRole(
      'button',
      { name: 'Comida' },
    );
    const smaller = screen.getByRole('button', { name: 'Letra más pequeña' });
    const larger = screen.getByRole('button', { name: 'Letra más grande' });

    expect(input).toHaveStyle({ fontSize: '20px' });
    expect(bubble).toHaveStyle({ fontSize: '20px' });
    expect(topic).toHaveStyle({ fontSize: '20px' });
    expect(smaller).toBeEnabled();

    fireEvent.click(larger);
    expect(input).toHaveStyle({ fontSize: '24px' });
    expect(bubble).toHaveStyle({ fontSize: '24px' });
    expect(topic).toHaveStyle({ fontSize: '24px' });
    expect(localStorage.getItem('vilabia.conversacion.letra')).toBe('24');

    fireEvent.click(larger);
    fireEvent.click(larger);
    expect(input).toHaveStyle({ fontSize: '34px' });
    expect(larger).toBeDisabled();

    fireEvent.click(smaller);
    fireEvent.click(smaller);
    fireEvent.click(smaller);
    fireEvent.click(smaller);
    expect(input).toHaveStyle({ fontSize: '18px' });
    expect(smaller).toBeDisabled();
  });

  it('restores the saved text size after mounting', async () => {
    localStorage.setItem('vilabia.conversacion.letra', '28');
    const { worker } = await renderScreen();
    await openChat(worker);
    expect(screen.getByLabelText('Escribe tu respuesta')).toHaveStyle({ fontSize: '28px' });
  });

  it('reaches the summary after six answers, shows every line and starts another chat without reloading', async () => {
    const { worker } = await renderScreen();
    await openChat(worker);

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Temas sugeridos' })).getByRole('button', {
        name: 'Comida',
      }),
    );
    await settle();

    const replies = [
      '¿Cuál es tu comida favorita?',
      'Esa comida está muy rica.',
      'Me gusta mucho cocinar.',
      '¿Cocinas tú en casa?',
      'Qué bien lo pasas.',
      '¿Cuál es tu plato favorito?',
    ];
    const answers = ['La tortilla', 'Sí', 'Me encanta', 'Sí', 'Mucho', 'La paella'];

    for (let index = 0; index < replies.length; index += 1) {
      worker.emit({ type: 'result', raw: replies[index]!, seconds: 1 });
      await settle();
      await answer(answers[index]!);
    }

    expect(screen.getByText('Entendiste 6 de 6 sin pista')).toBeInTheDocument();
    replies.forEach((line) => expect(screen.getByText(line)).toBeInTheDocument());
    expect(screen.getByText('Hola, ¿de qué quieres hablar?')).toBeInTheDocument();
    expect(worker.posted).toHaveLength(7);

    fireEvent.click(screen.getByRole('button', { name: 'Hablar de otra cosa' }));
    await settle();
    expect(worker.posted).toHaveLength(7);
    expect(screen.getByText('Lee mis labios')).toBeInTheDocument();
    expect(screen.queryByText('Hola, ¿de qué quieres hablar?')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Temas sugeridos' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Es una pregunta' })).toBeInTheDocument();
  });

  it('terminates its worker on unmount', async () => {
    const { worker, unmount } = await renderScreen();
    await openChat(worker);
    unmount();
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('lets space and Enter work in the answer field without playing the animation', async () => {
    jest.useRealTimers();
    const { worker } = await renderScreen();
    await openChat(worker);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeInTheDocument();

    const input = screen.getByLabelText('Escribe tu respuesta');
    const user = userEvent.setup();
    await user.click(input);
    await user.type(input, 'Mi comida favorita');
    expect(input).toHaveValue('Mi comida favorita');
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeInTheDocument();

    await user.type(input, '{Enter}');
    await settle();
    expect(input).toHaveValue('');
    expect(screen.getByText('Mi comida favorita')).toBeInTheDocument();
    expect(worker.posted).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Repetir' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pausar' })).not.toBeInTheDocument();
  });
});
