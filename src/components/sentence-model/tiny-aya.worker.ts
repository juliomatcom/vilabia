import { pipeline } from '@huggingface/transformers';
import type { TinyAyaRequest, TinyAyaResponse } from './tiny-aya-protocol';

const MODEL = 'onnx-community/tiny-aya-water-ONNX';
const REVISION = 'e1109b664b476b709d13bf40dc105efb147caa09';
const DTYPE = 'q4f16';
const DEVICE = 'webgpu';

type Message = { readonly role: string; readonly content: string };

type Generator = (
  messages: readonly Message[],
  options: Record<string, unknown>,
) => Promise<readonly { readonly generated_text: readonly Message[] }[]>;

type WorkerScope = {
  onmessage: ((event: MessageEvent<TinyAyaRequest>) => void) | null;
  postMessage: (message: TinyAyaResponse) => void;
};

const scope = self as unknown as WorkerScope;
let generator: Generator | undefined;

const post = (message: TinyAyaResponse) => scope.postMessage(message);

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const load = async () => {
  const started = performance.now();
  const loaded = await pipeline('text-generation', MODEL, {
    revision: REVISION,
    dtype: DTYPE,
    device: DEVICE,
    progress_callback: (info) => {
      if (info.status === 'progress_total' && typeof info.progress === 'number') {
        post({
          type: 'progress',
          percent: Math.min(100, Math.max(0, Math.round(info.progress))),
        });
      }
    },
  });
  generator = loaded as unknown as Generator;
  post({ type: 'loaded', seconds: (performance.now() - started) / 1000 });
};

const ensureLoaded = async () => {
  if (generator === undefined) {
    await load();
  } else {
    post({ type: 'loaded', seconds: 0 });
  }
};

const generate = async (messages: readonly Message[], maxNewTokens: number) => {
  await ensureLoaded();
  if (generator === undefined) throw new Error('No se pudo cargar el modelo.');
  const started = performance.now();
  const output = await generator(messages, {
    max_new_tokens: maxNewTokens,
    do_sample: true,
    temperature: 0.7,
    top_p: 0.9,
    // The model's generation_config stops at 3 (<EOS_TOKEN>), but its chat turns end with 6 (<|END_OF_TURN_TOKEN|>).
    eos_token_id: [3, 6],
  });
  const raw = output[0]?.generated_text.at(-1)?.content ?? '';
  post({ type: 'result', raw, seconds: (performance.now() - started) / 1000 });
};

scope.onmessage = async (event) => {
  try {
    if (event.data.type === 'load') {
      await ensureLoaded();
    } else if (event.data.type === 'generate') {
      await generate([{ role: 'user', content: event.data.prompt }], 256);
    } else {
      await generate(event.data.messages, event.data.maxNewTokens);
    }
  } catch (error) {
    post({ type: 'error', message: messageOf(error) });
  }
};
