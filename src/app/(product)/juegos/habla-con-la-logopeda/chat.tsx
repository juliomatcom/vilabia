'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useArticulation } from '@/components/articulation';
import { useMuted } from '@/components/voice';
import {
  MAX_ANSWER,
  QUESTIONS,
  planKinds,
  understood,
  type Kind,
} from '@/lib/application/games/conversacion';
import {
  DEFAULT_TEXT_SIZE,
  TEXT_SIZES,
  answerLatest,
  appendLine,
  hintTurn,
  initialTurns,
  isFinished,
  largerTextSize,
  parseTextSize,
  smallerTextSize,
} from '@/lib/application/games/conversacion/session';
import { SMILE_SHAPE } from '@/lib/domain/mouth';
import type { ConversationModel, GeneratedLine } from '@/components/sentence-model/conversation';
import { LINKED_WORDS } from '../shared/round-player';
import { AvatarPanel } from './avatar-panel';
import { LearnerBubble, TherapistBubble } from './bubble';
import { TopicSuggestions } from './topics';

const FONT_KEY = 'vilabia.conversacion.letra';
const noSubscription = () => () => {};
const useHasMounted = (): boolean =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

export const Chat = ({ conversation }: { readonly conversation: ConversationModel }) => {
  const [turns, setTurns] = useState(initialTurns);
  const [plan, setPlan] = useState<readonly Kind[]>(() => planKinds(Math.random));
  const [revealed, setRevealed] = useState<readonly number[]>([]);
  const [draft, setDraft] = useState('');
  const [fontSize, setFontSize] = useState(DEFAULT_TEXT_SIZE);
  const [fontLoaded, setFontLoaded] = useState(false);
  const [velocidad, setVelocidad] = useState(1);
  const [chatId, setChatId] = useState(0);
  const [playKey, setPlayKey] = useState(0);
  const [muted, setMuted] = useMuted();
  const inputRef = useRef<HTMLInputElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const aliveRef = useRef(true);
  const hasMounted = useHasMounted();

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  if (hasMounted && !fontLoaded) {
    setFontLoaded(true);
    try {
      setFontSize(parseTextSize(localStorage.getItem(FONT_KEY)));
    } catch {
      // storage blocked: keep the default size
    }
  }

  const latest = turns.at(-1);
  const lineId = `${chatId}:${turns.length - 1}`;
  const finished = isFinished(turns);
  const failure = conversation.failure;

  const articulation = useArticulation(latest?.line ?? '', {
    speed: velocidad,
    interWordMs: LINKED_WORDS,
    idleShape: SMILE_SHAPE,
    voice: { enabled: !muted },
  });

  const [trackedLine, setTrackedLine] = useState(lineId);
  if (trackedLine !== lineId) {
    setTrackedLine(lineId);
    articulation.reset();
  }

  const playRef = useRef(articulation.play);
  useEffect(() => {
    playRef.current = articulation.play;
  });
  useEffect(() => {
    const timer = setTimeout(() => playRef.current(), 0);
    return () => clearTimeout(timer);
  }, [playKey]);

  useEffect(() => {
    if (finished) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [lineId, finished]);

  useEffect(() => {
    const container = conversationRef.current;
    if (container !== null) container.scrollTop = container.scrollHeight;
  }, [lineId, revealed, fontSize]);

  const changeFontSize = (next: number) => {
    setFontSize(next);
    try {
      localStorage.setItem(FONT_KEY, String(next));
    } catch {
      // storage blocked: the size lasts for this visit only
    }
  };

  const handleGenerated = (generated: GeneratedLine | undefined) => {
    if (!aliveRef.current || generated === undefined) return;
    setTurns((current) => appendLine(current, generated));
    setPlayKey((key) => key + 1);
  };

  const submitAnswer = (raw: string) => {
    const answer = raw.trim();
    if (
      answer.length === 0 ||
      conversation.generating ||
      failure !== undefined ||
      finished ||
      latest === undefined ||
      latest.answer !== undefined
    ) {
      return;
    }
    const nextTurns = answerLatest(turns, answer);
    setTurns(nextTurns);
    setDraft('');
    if (isFinished(nextTurns)) return;
    void conversation.nextLine(nextTurns, plan).then(handleGenerated);
  };

  const reveal = (index: number) => {
    if (finished) return;
    setRevealed((current) => (current.includes(index) ? current : [...current, index]));
    if (index === turns.length - 1 && turns[index]?.answer === undefined) {
      setTurns((current) => hintTurn(current, index));
    }
  };

  const retry = () => {
    if (conversation.generating) return;
    void conversation.retry().then(handleGenerated);
  };

  const repeat = () => {
    if (conversation.generating) return;
    articulation.reset();
    setPlayKey((key) => key + 1);
  };

  const newChat = () => {
    setPlan(planKinds(Math.random));
    setTurns(initialTurns());
    setRevealed([]);
    setDraft('');
    setChatId((id) => id + 1);
    setPlayKey((key) => key + 1);
  };

  const showTopics = turns.length === 1 && turns[0]?.answer === undefined;
  const thinking = conversation.generating;
  const smallDisabled = fontSize === TEXT_SIZES[0];
  const largeDisabled = fontSize === TEXT_SIZES[TEXT_SIZES.length - 1];

  return (
    <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
      <AvatarPanel
        articulation={articulation}
        latestKind={latest?.kind}
        velocidad={velocidad}
        onVelocidadChange={setVelocidad}
        thinking={thinking}
        onRepeat={repeat}
        muted={muted}
        onMutedChange={setMuted}
      />

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Letra más pequeña"
              title="Letra más pequeña"
              onClick={() => changeFontSize(smallerTextSize(fontSize))}
              disabled={smallDisabled}
              className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full bg-surface text-lg font-black text-ink shadow-sm ring-1 ring-edge hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
            >
              A−
            </button>
            <button
              type="button"
              aria-label="Letra más grande"
              title="Letra más grande"
              onClick={() => changeFontSize(largerTextSize(fontSize))}
              disabled={largeDisabled}
              className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full bg-surface text-lg font-black text-ink shadow-sm ring-1 ring-edge hover:bg-panel disabled:cursor-not-allowed disabled:opacity-40"
            >
              A+
            </button>
          </div>
          {thinking && (
            <p role="status" className="text-sm font-medium text-ink-soft">
              La logopeda está pensando…
            </p>
          )}
        </div>

        <div
          ref={conversationRef}
          role="log"
          aria-live="polite"
          aria-label="Conversación"
          className="h-[24rem] overflow-y-auto rounded-4xl border border-edge bg-panel p-4 shadow-inner sm:h-[28rem]"
        >
          <ol className="flex flex-col gap-3">
            {turns.map((turn, index) => (
              <li key={index} className="flex flex-col gap-2">
                <TherapistBubble
                  line={turn.line}
                  visible={finished || revealed.includes(index) || turn.hinted}
                  fontSize={fontSize}
                  onHint={() => reveal(index)}
                  hintDisabled={finished}
                />
                {turn.answer !== undefined && (
                  <LearnerBubble text={turn.answer} fontSize={fontSize} />
                )}
              </li>
            ))}
          </ol>
        </div>

        {finished ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface p-5 text-center shadow-sm ring-1 ring-edge">
            <p className="text-lg font-bold text-ink">
              Entendiste {understood(turns)} de {QUESTIONS} sin pista
            </p>
            <button
              type="button"
              onClick={newChat}
              className="min-h-11 cursor-pointer rounded-full bg-brand px-6 py-2.5 font-bold text-white shadow-md hover:bg-brand-deep focus-visible:ring-2 focus-visible:ring-brand"
            >
              Hablar de otra cosa
            </button>
          </div>
        ) : (
          <>
            {failure !== undefined && (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-2xl border-l-8 border-warn-edge bg-warn px-4 py-3 text-sm text-warn-ink shadow-sm"
              >
                <p className="font-semibold">La logopeda no ha podido responder.</p>
                <button
                  type="button"
                  onClick={retry}
                  disabled={thinking}
                  className="min-h-11 cursor-pointer rounded-full bg-brand px-5 py-2 font-bold text-white shadow-sm hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reintentar
                </button>
              </div>
            )}

            {showTopics && (
              <TopicSuggestions
                fontSize={fontSize}
                disabled={thinking || failure !== undefined}
                onPick={submitAnswer}
              />
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitAnswer(draft);
              }}
              className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center"
            >
              <input
                ref={inputRef}
                aria-label="Escribe tu respuesta"
                placeholder="Escribe tu respuesta"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={MAX_ANSWER}
                autoComplete="off"
                disabled={thinking || failure !== undefined}
                style={{ fontSize }}
                className="min-h-11 min-w-0 flex-1 rounded-full border border-edge bg-surface px-5 py-3 text-ink shadow-sm focus:border-brand focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={thinking || failure !== undefined || draft.trim().length === 0}
                style={{ fontSize }}
                className="min-h-11 cursor-pointer rounded-full bg-ink px-6 py-3 font-semibold text-surface shadow-md hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50"
              >
                Enviar
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
};
