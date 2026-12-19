import {
  blockers,
  MIN_DEVICE_MEMORY_GB,
  MIN_STORAGE_BYTES,
  qualifies,
  type QualifyFacts,
} from './qualify';

const good: QualifyFacts = {
  adapter: true,
  shaderF16: true,
  phoneOrTablet: false,
  saveData: false,
  deviceMemoryGb: undefined,
  storageFreeBytes: MIN_STORAGE_BYTES,
  modelCached: false,
};

describe('qualifies', () => {
  it('accepts a qualified desktop device', () => {
    expect(qualifies(good)).toBe(true);
  });

  it('rejects without WebGPU adapter or shader-f16', () => {
    expect(qualifies({ ...good, adapter: false })).toBe(false);
    expect(qualifies({ ...good, shaderF16: false })).toBe(false);
  });

  it('rejects phones, tablets and saveData', () => {
    expect(qualifies({ ...good, phoneOrTablet: true })).toBe(false);
    expect(qualifies({ ...good, saveData: true })).toBe(false);
  });

  it('accepts absent deviceMemory and requires at least 8 GB when present', () => {
    expect(qualifies({ ...good, deviceMemoryGb: undefined })).toBe(true);
    expect(qualifies({ ...good, deviceMemoryGb: MIN_DEVICE_MEMORY_GB })).toBe(true);
    expect(qualifies({ ...good, deviceMemoryGb: MIN_DEVICE_MEMORY_GB - 1 })).toBe(false);
  });

  it('requires 5 GB free unless the model is already cached', () => {
    expect(qualifies({ ...good, storageFreeBytes: MIN_STORAGE_BYTES - 1 })).toBe(false);
    expect(qualifies({ ...good, storageFreeBytes: undefined })).toBe(false);
    expect(qualifies({ ...good, storageFreeBytes: undefined, modelCached: true })).toBe(true);
    expect(qualifies({ ...good, storageFreeBytes: MIN_STORAGE_BYTES })).toBe(true);
  });
});

describe('blockers', () => {
  const noAdapter: QualifyFacts = { ...good, adapter: false, shaderF16: false };

  it('is empty for a qualified device', () => {
    expect(blockers(good)).toEqual([]);
  });

  it('tells apart an insecure page, a browser without WebGPU and a missing driver', () => {
    expect(blockers({ ...noAdapter, secureContext: false, webgpuApi: false })).toEqual([
      expect.stringContaining('insecure page'),
    ]);
    expect(blockers({ ...noAdapter, secureContext: true, webgpuApi: false })).toEqual([
      expect.stringContaining('no WebGPU API'),
    ]);
    expect(blockers({ ...noAdapter, secureContext: true, webgpuApi: true })).toEqual([
      expect.stringContaining('no GPU adapter'),
    ]);
    expect(blockers({ ...noAdapter, adapterError: 'lost' })).toEqual([
      expect.stringContaining('lost'),
    ]);
  });

  it('lists every reason at once', () => {
    expect(
      blockers({
        ...good,
        shaderF16: false,
        saveData: true,
        deviceMemoryGb: 4,
        storageFreeBytes: 0,
      }),
    ).toHaveLength(4);
  });
});
