export const MIN_DEVICE_MEMORY_GB = 8;
export const MIN_STORAGE_BYTES = 5 * 1024 ** 3;

export type QualifyFacts = {
  readonly adapter: boolean;
  readonly shaderF16: boolean;
  readonly phoneOrTablet: boolean;
  readonly saveData: boolean;
  readonly deviceMemoryGb?: number;
  readonly storageFreeBytes?: number;
  readonly modelCached: boolean;
  readonly secureContext?: boolean;
  readonly webgpuApi?: boolean;
  readonly adapterInfo?: string;
  readonly adapterError?: string;
};

const adapterBlocker = (facts: QualifyFacts): string => {
  if (facts.secureContext === false)
    return 'insecure page: WebGPU needs https:// or http://localhost';
  if (facts.webgpuApi === false) return 'this browser has no WebGPU API (navigator.gpu is missing)';
  if (facts.adapterError !== undefined) return `requestAdapter() threw: ${facts.adapterError}`;
  return 'WebGPU exists but found no GPU adapter: missing or blocked GPU driver, common in virtual machines without Vulkan; see chrome://gpu';
};

export const blockers = (facts: QualifyFacts): readonly string[] => [
  ...(facts.adapter ? [] : [adapterBlocker(facts)]),
  ...(facts.adapter && !facts.shaderF16 ? ['the GPU adapter lacks the shader-f16 feature'] : []),
  ...(facts.phoneOrTablet ? ['phones and tablets are excluded'] : []),
  ...(facts.saveData ? ['the browser data saver is on'] : []),
  ...(facts.deviceMemoryGb !== undefined && facts.deviceMemoryGb < MIN_DEVICE_MEMORY_GB
    ? [`device memory is ${facts.deviceMemoryGb} GB, needs ${MIN_DEVICE_MEMORY_GB} GB`]
    : []),
  ...(!facts.modelCached && (facts.storageFreeBytes ?? 0) < MIN_STORAGE_BYTES
    ? [
        `browser storage has ${((facts.storageFreeBytes ?? 0) / 1024 ** 3).toFixed(1)} GB free, needs ${MIN_STORAGE_BYTES / 1024 ** 3} GB`,
      ]
    : []),
];

export const qualifies = (facts: QualifyFacts): boolean => blockers(facts).length === 0;
