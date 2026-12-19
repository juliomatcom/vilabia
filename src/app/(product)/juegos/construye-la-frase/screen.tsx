'use client';

import {
  construyeGeneratedRounds,
  construyeRounds,
} from '@/lib/application/games/frases/construye';
import type { GameThemeId } from '@/lib/application/games/frases/shared';
import { PHRASE_CREDITS } from '@/lib/domain/phrases';
import { WordOrderGame } from '../shared/word-order-game';

const buildGeneratedRounds = (
  theme: GameThemeId,
  sentences: readonly string[],
  generated: readonly string[],
) => construyeGeneratedRounds(theme, sentences, generated);

export const ConstruyeScreen = () => (
  <WordOrderGame
    buildRounds={construyeRounds}
    buildGeneratedRounds={buildGeneratedRounds}
    game="construye-la-frase"
    title="Construye la frase"
    instruction="Mira la boca de la logopeda. Después elige solo las palabras que dijo y ponlas en orden."
    tip="¡Cuidado! Hay palabras de más que la logopeda no dijo."
    credit={PHRASE_CREDITS.ordena}
    finishedMessage="Has terminado esta ronda."
  />
);
