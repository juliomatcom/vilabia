import type { QualifyFacts } from '@/lib/application/games/frases/qualify';

const MODEL_ID = 'tiny-aya-water-ONNX';
// Largest file: small ones may be cached after an abandoned download.
const WEIGHTS_FILE = 'model_q4f16.onnx_data';
const MODEL_CACHE = 'transformers-cache';

type Adapter = {
  readonly info?: { readonly vendor?: string; readonly architecture?: string };
  readonly features: { has: (feature: string) => boolean };
};

type Gpu = {
  readonly requestAdapter: () => Promise<Adapter | null>;
};

type Connection = {
  readonly saveData?: boolean;
};

type NavigatorWithApis = Navigator & {
  readonly gpu?: Gpu;
  readonly connection?: Connection;
  readonly deviceMemory?: number;
  readonly userAgentData?: { readonly mobile?: boolean };
  readonly storage?: { readonly estimate?: () => Promise<{ quota?: number; usage?: number }> };
};

const isPhoneOrTablet = (navigator: NavigatorWithApis): boolean => {
  if (navigator.userAgentData?.mobile === true) return true;
  const agent = navigator.userAgent ?? '';
  if (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|PlayBook/i.test(
      agent,
    )
  ) {
    return true;
  }
  return /Macintosh/i.test(agent) && (navigator.maxTouchPoints ?? 0) > 1;
};

const modelCached = async (): Promise<boolean> => {
  if (typeof caches === 'undefined') return false;
  try {
    // Transformers.js caches model files under env.cacheKey, default "transformers-cache".
    const cache = await caches.open(MODEL_CACHE);
    const keys = await cache.keys();
    return keys.some(({ url }) => url.includes(MODEL_ID) && url.endsWith(WEIGHTS_FILE));
  } catch {
    return false;
  }
};

export const readBrowserFacts = async (): Promise<QualifyFacts> => {
  const navigator = window.navigator as NavigatorWithApis;
  let adapter: Adapter | null = null;
  let adapterError: string | undefined;
  if (navigator.gpu !== undefined) {
    try {
      adapter = await navigator.gpu.requestAdapter();
    } catch (error) {
      adapterError = error instanceof Error ? error.message : String(error);
    }
  }
  const deviceMemory = navigator.deviceMemory;
  let storageFreeBytes: number | undefined;
  try {
    const estimate = await navigator.storage?.estimate?.();
    if (typeof estimate?.quota === 'number' && typeof estimate.usage === 'number') {
      storageFreeBytes = estimate.quota - estimate.usage;
    }
  } catch {
    storageFreeBytes = undefined;
  }
  return {
    adapter: adapter !== null,
    shaderF16: adapter?.features.has('shader-f16') ?? false,
    phoneOrTablet: isPhoneOrTablet(navigator),
    saveData: navigator.connection?.saveData === true,
    deviceMemoryGb: typeof deviceMemory === 'number' ? deviceMemory : undefined,
    storageFreeBytes,
    modelCached: await modelCached(),
    secureContext: window.isSecureContext,
    webgpuApi: navigator.gpu !== undefined,
    adapterInfo:
      [adapter?.info?.vendor, adapter?.info?.architecture].filter(Boolean).join(' ') || undefined,
    adapterError,
  };
};
