'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useArticulation } from '@/components/articulation';
import { ChatIcon, RefreshIcon, SendIcon } from '@/components/icons';
import { useMuted } from '@/components/voice';
import {
  EASY_OPENING,
  MAX_ANSWER,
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
  simplifyLatest,
  smallerTextSize,
} from '@/lib/application/games/conversacion/session';
import { SMILE_SHAPE } from '@/lib/domain/mouth';
import type { ConversationModel, GeneratedLine } from '@/components/sentence-model/conversation';
import { LINKED_WORDS } from '../shared/round-player';
import { AvatarPanel } from './avatar-panel';
import { LearnerBubble, TherapistBubble } from './bubble';
import { ThinkingBubble } from './thinking';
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
  const lineId = `${chatId}:${turns.length - 1}:${latest?.line}`;
  const finished = isFinished(turns);
  const failure = conversation.failure;
  const thinking = conversation.generating;
  const opening = turns.length === 1 && latest?.answer === undefined;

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
    if (container === null) return;
    container.scrollTop = opening ? 0 : container.scrollHeight;
  }, [lineId, revealed, fontSize, opening, thinking]);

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
    const { purpose, line, reserve } = generated;
    if (purpose === 'next') setTurns((current) => appendLine(current, generated));
    else if (!reserve) setTurns((current) => simplifyLatest(current, line));
    else articulation.reset();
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

  const askEasier = () => {
    if (thinking || failure !== undefined || latest === undefined || latest.answer !== undefined) {
      return;
    }
    if (opening) {
      setTurns(simplifyLatest(turns, EASY_OPENING));
      setPlayKey((key) => key + 1);
      return;
    }
    void conversation.easierLine(turns).then(handleGenerated);
  };

  const canAskEasier = (index: number): boolean =>
    index === turns.length - 1 &&
    turns[index]?.answer === undefined &&
    !(index === 0 && turns[index]?.earlier !== undefined);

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

  const smallDisabled = fontSize === TEXT_SIZES[0];
  const largeDisabled = fontSize === TEXT_SIZES[TEXT_SIZES.length - 1];

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:items-start">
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

      <section className="flex h-[max(36rem,72vh)] min-w-0 flex-col overflow-hidden rounded-4xl border-2 border-brand bg-panel shadow-xl">
        <div className="flex items-center justify-end gap-2 border-b border-edge bg-brand/20 px-4 py-3">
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

        <div
          ref={conversationRef}
          role="log"
          aria-live="polite"
          aria-label="Conversación"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
        >
          <ol className="flex flex-col gap-3">
            {turns.map((turn, index) => (
              <li key={index} className="flex flex-col gap-2">
                <TherapistBubble
                  line={turn.line}
                  visible={finished || revealed.includes(index) || turn.hinted}
                  fontSize={fontSize}
                  onHint={() => reveal(index)}
                  onEasier={canAskEasier(index) ? askEasier : undefined}
                  disabled={finished || thinking}
                />
                {turn.answer !== undefined && (
                  <LearnerBubble text={turn.answer} fontSize={fontSize} />
                )}
              </li>
            ))}
          </ol>
          {thinking && <ThinkingBubble fontSize={fontSize} />}
          {opening && (
            <TopicSuggestions
              fontSize={fontSize}
              disabled={failure !== undefined}
              onPick={submitAnswer}
            />
          )}
        </div>

        {finished ? (
          <div className="flex flex-col items-center gap-3 border-t border-edge bg-surface p-5 text-center">
            <p className="text-lg font-bold text-ink">
              Entendiste {understood(turns)} de {turns.length - 1} sin pista
            </p>
            <button
              type="button"
              onClick={newChat}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand px-6 py-2.5 font-bold text-white shadow-md hover:bg-brand-deep focus-visible:ring-2 focus-visible:ring-brand"
            >
              <ChatIcon className="h-[1.2em] w-[1.2em] shrink-0" />
              Hablar de otra cosa
            </button>
          </div>
        ) : (
          <>
            {failure !== undefined && (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 border-l-8 border-warn-edge bg-warn px-4 py-3 text-sm text-warn-ink"
              >
                <p className="font-semibold">La logopeda no ha podido responder.</p>
                <button
                  type="button"
                  onClick={retry}
                  disabled={thinking}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-2 font-bold text-white shadow-sm hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshIcon className="h-[1.2em] w-[1.2em] shrink-0" />
                  Reintentar
                </button>
              </div>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitAnswer(draft);
              }}
              className="flex flex-col items-stretch gap-2 border-t border-edge p-3 sm:flex-row sm:items-center"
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
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 font-semibold text-surface shadow-md hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50"
              >
                <SendIcon className="h-[1.2em] w-[1.2em] shrink-0" />
                Enviar
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
};
