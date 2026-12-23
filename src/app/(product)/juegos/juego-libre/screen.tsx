'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useArticulation } from '@/components/articulation';
import { AvatarStage, STAGE_WIDTH } from '@/components/avatar-stage';
import { Player } from '@/components/player';
import { recordVelocidad, useProgress } from '@/components/progress';
import { useMuted } from '@/components/voice';
import { toUtterance, type Utterance } from '@/lib/application/games/libre/utterance';
import { SMILE_SHAPE } from '@/lib/domain/mouth';
import { ALPHABET } from '@/lib/domain/viseme';
import { GameColumns } from '../shared/game-columns';
import { GameHeading } from '../shared/game-heading';
import { soundTile } from '../shared/mouth-tile';
import { PictureBoard } from '../shared/picture-board';
import { LINKED_WORDS } from '../shared/round-player';
import { SettingsPanel } from '../shared/settings-panel';

const EMPTY: Utterance = { kind: 'empty' };
const TILES = ALPHABET.map(({ letter, sounds }) => ({
  id: letter,
  label: letter,
  name: `Letra ${letter}`,
  ...soundTile(sounds[0] ?? 'REST'),
}));

const pickedLetter = (utterance: Utterance): string | undefined =>
  utterance.kind === 'mute'
    ? 'H'
    : utterance.kind === 'clip' && !utterance.voiced
      ? utterance.text.toLocaleUpperCase('es')
      : undefined;

export const JuegoLibreScreen = () => {
  const progress = useProgress();
  const velocidad = progress.ajustes['juego-libre'].velocidad;
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [utterance, setUtterance] = useState<Utterance>(EMPTY);
  const [muted, setMuted] = useMuted();
  const clip = utterance.kind === 'clip' ? utterance : undefined;
  const articulation = useArticulation(clip?.text ?? '', {
    speed: velocidad,
    interWordMs: LINKED_WORDS,
    holdMs: clip?.holdMs,
    sounds: clip?.sounds,
    idleShape: SMILE_SHAPE,
    voice: { enabled: clip?.voiced === true && !muted },
  });
  const [tracked, setTracked] = useState<Utterance>(utterance);
  if (tracked !== utterance) {
    setTracked(utterance);
    articulation.reset();
  }
  const [armed, setArmed] = useState<Utterance | undefined>(undefined);
  const pending = clip !== undefined && armed !== utterance;
  const playRef = useRef(articulation.play);
  useEffect(() => {
    playRef.current = articulation.play;
  });
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      setArmed(utterance);
      playRef.current();
    }, 0);
    return () => clearTimeout(timer);
  }, [pending, utterance]);

  const say = (text: string) => setUtterance(toUtterance(text));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    say(draft);
    setDraft('');
  };

  const toggle = () => {
    if (clip === undefined) {
      if (draft.trim().length === 0) {
        inputRef.current?.focus();
        return;
      }
      say(draft);
      setDraft('');
      return;
    }
    if (articulation.playing) {
      articulation.pause();
      return;
    }
    articulation.play();
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      <GameHeading title="Juego libre" />

      <GameColumns
        board={
          <PictureBoard
            title="Elige una letra"
            label="Alfabeto"
            role="group"
            caption="Mismo color, boca parecida."
            density="sounds"
            tiles={TILES}
            current={pickedLetter(utterance)}
            onSelect={say}
          />
        }
        settings={
          <SettingsPanel
            genero="mujer"
            velocidad={velocidad}
            onVelocidadChange={(value) => recordVelocidad('juego-libre', value)}
          />
        }
      >
        <div className="flex w-full flex-col items-center">
          <div className={STAGE_WIDTH}>
            <Player
              playing={articulation.playing}
              onToggle={toggle}
              silenced={articulation.silenced}
              silencedLabel="Ahora mismo no hay voz"
              muted={muted}
              onMuteToggle={articulation.voice.supported ? () => setMuted(!muted) : undefined}
            >
              <AvatarStage
                shape={articulation.shape}
                speaking={articulation.playing}
                label={articulation.label}
              />
            </Player>
          </div>

          <form onSubmit={submit} className="mt-6 flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Escribe una palabra o una frase"
              aria-label="Escribe una palabra o una frase"
              maxLength={80}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-full border border-edge bg-surface px-5 py-3 text-base text-ink shadow-sm focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-brand px-6 py-3 text-base font-semibold tracking-wide text-white uppercase shadow-md hover:bg-brand-deep"
            >
              Decir
            </button>
          </form>

          {utterance.kind === 'mute' && (
            <p role="status" className="mt-4 text-center text-base font-semibold text-ink-soft">
              La H es muda: la boca no se mueve.
            </p>
          )}
        </div>
      </GameColumns>
    </div>
  );
};
