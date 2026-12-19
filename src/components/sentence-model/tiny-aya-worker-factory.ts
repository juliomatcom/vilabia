export const createTinyAyaWorker = (): Worker =>
  new Worker(new URL('./tiny-aya.worker.ts', import.meta.url), { type: 'module' });
