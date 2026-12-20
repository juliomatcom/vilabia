import type { ChatMessage } from '@/lib/application/games/conversacion';

export type TinyAyaRequest =
  | {
      readonly type: 'load';
    }
  | {
      readonly type: 'generate';
      readonly prompt: string;
    }
  | {
      readonly type: 'chat';
      readonly messages: readonly ChatMessage[];
      readonly maxNewTokens: number;
    };

export type TinyAyaResponse =
  | { readonly type: 'progress'; readonly percent: number }
  | { readonly type: 'loaded'; readonly seconds: number }
  | { readonly type: 'result'; readonly raw: string; readonly seconds: number }
  | { readonly type: 'error'; readonly message: string };
