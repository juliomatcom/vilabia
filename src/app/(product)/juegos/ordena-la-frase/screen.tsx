'use client';

import { ordenaGeneratedRounds, ordenaRounds } from '@/lib/application/games/frases/ordena';
import type { GameThemeId } from '@/lib/application/games/frases/shared';
import { PHRASE_CREDITS } from '@/lib/domain/phrases';
import { WordOrderGame } from '../shared/word-order-game';

const buildGeneratedRounds = (_theme: GameThemeId, sentences: readonly string[]) =>
  ordenaGeneratedRounds(sentences);

export const OrdenaScreen = () => (
  <WordOrderGame
    buildRounds={ordenaRounds}
    buildGeneratedRounds={buildGeneratedRounds}
    game="ordena-la-frase"
    title="Ordena la frase"
    instruction="Mira la boca de la logopeda. Después toca las palabras en el orden en que las dijo."
    tip="Puedes volver a ver a la logopeda todas las veces que quieras: toca su cara."
    credit={PHRASE_CREDITS.ordena}
    finishedMessage="Has terminado esta ronda."
  />
);
