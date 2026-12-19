export type TinyAyaRequest = {
  readonly type: 'generate';
  readonly prompt: string;
};

export type TinyAyaResponse =
  | { readonly type: 'progress'; readonly percent: number }
  | { readonly type: 'loaded'; readonly seconds: number }
  | { readonly type: 'result'; readonly raw: string; readonly seconds: number }
  | { readonly type: 'error'; readonly message: string };
