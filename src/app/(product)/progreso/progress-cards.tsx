'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LevelBar, type LevelBarProps } from '@/components/level-bar';
import { resetProgress, useProgress } from '@/components/progress';
import { ScreenTitle } from '@/components/screen-title';
import { GAMES } from '@/lib/application/games';
import { MAX_LEVEL } from '@/lib/application/games/adivina/level';
import { LARGAS_THEME, ROUNDS_PER_SESSION } from '@/lib/application/games/frases/shared';
import { SYLLABLE_GROUPS, THEMES } from '@/lib/domain/phrases';
import { TOPICS } from '@/lib/domain/words/topics';
import {
  PALABRAS_TOTAL,
  PROGRESS_GAMES,
  TEMATIC_GAMES,
  TEMATIC_THEMES,
  THEMED_LEVEL_TOTAL,
  adivinaPassed,
  getLastThemeInProgress,
  getThemeProgress,
  hasProgress,
  isThemeStarted,
  getPalabraProgress,
  palabrasPassed,
  themedLevelsPassed,
  type ProgressData,
  type TematicSlug,
} from '@/lib/application/progress';

const DIFFICULTY_LABELS: Readonly<Record<number, string>> = {
  [-5]: 'Fácil',
  0: 'Media',
  5: 'Difícil',
};

const THEME_LABELS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(THEMES.map((theme) => [theme.id, theme.label])),
  [LARGAS_THEME]: 'Frases largas',
};

const formatSpeed = (speed: number): string => `x${Number(speed.toFixed(2))}`;

const isTematic = (slug: string): slug is TematicSlug =>
  (TEMATIC_GAMES as readonly string[]).includes(slug);

const progressFor = (data: ProgressData, slug: string): Omit<LevelBarProps, 'name'> | undefined => {
  if (slug === 'adivina-la-palabra') {
    return {
      label: `Nivel ${data.adivina.level} de ${MAX_LEVEL}`,
      value: adivinaPassed(data.adivina),
      max: MAX_LEVEL,
    };
  }
  if (slug === 'letra-a-letra') {
    const completed = TOPICS.filter(({ id }) => getPalabraProgress(data, id).completed).length;
    return {
      label: `${completed} de ${TOPICS.length} temas`,
      value: palabrasPassed(data),
      max: PALABRAS_TOTAL,
    };
  }
  if (slug === 'frases-por-silaba') {
    const completed = data.silabas.completed.length;
    return {
      label: `${completed} de ${SYLLABLE_GROUPS.length} sonidos`,
      value: completed,
      max: SYLLABLE_GROUPS.length,
    };
  }
  if (!isTematic(slug)) return undefined;
  const completed = TEMATIC_THEMES.filter(
    (theme) => getThemeProgress(data, slug, theme).completed,
  ).length;
  const last = getLastThemeInProgress(data, slug);
  const label = last
    ? `${completed} de ${TEMATIC_THEMES.length} temas · ${THEME_LABELS[last.theme] ?? last.theme}: nivel ${last.progress.level} de ${ROUNDS_PER_SESSION}`
    : `${completed} de ${TEMATIC_THEMES.length} temas`;
  return {
    label,
    value: themedLevelsPassed(data, slug),
    max: THEMED_LEVEL_TOTAL,
  };
};

const startedFor = (data: ProgressData, slug: string): boolean => {
  if (slug === 'adivina-la-palabra') return data.adivina.level > 1 || data.adivina.completed;
  if (slug === 'letra-a-letra') return data.palabras.ultimo !== null;
  if (slug === 'frases-por-silaba') {
    return data.silabas.completed.length > 0 || data.silabas.current !== null;
  }
  if (!isTematic(slug)) return false;
  return TEMATIC_THEMES.some((theme) => isThemeStarted(getThemeProgress(data, slug, theme)));
};

const settingsFor = (data: ProgressData, slug: string): string => {
  if (slug === 'juego-libre') {
    return `Velocidad: ${formatSpeed(data.ajustes['juego-libre'].velocidad)}`;
  }
  if (
    slug === 'adivina-la-palabra' ||
    slug === 'letra-a-letra' ||
    slug === 'frases-por-silaba' ||
    isTematic(slug)
  ) {
    const settings = data.ajustes[slug];
    return `Dificultad: ${DIFFICULTY_LABELS[settings.dificultad] ?? 'Media'} · Velocidad: ${formatSpeed(settings.velocidad)}`;
  }
  return '';
};

const ResetControl = ({ enabled }: { readonly enabled: boolean }) => {
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  if (!enabled) {
    return (
      <div className="flex justify-center">
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full px-4 py-2 text-xs font-semibold text-ink-soft/50"
        >
          Reiniciar progreso
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-ink-soft underline decoration-ink-soft/40 underline-offset-4 hover:text-ink"
        >
          Reiniciar progreso
        </button>
      ) : (
        <div
          role="alertdialog"
          aria-labelledby="reset-progress-question"
          className="flex max-w-md flex-col items-center gap-4 rounded-3xl bg-surface p-5 text-center shadow-md ring-1 ring-edge"
        >
          <p id="reset-progress-question" className="text-base font-semibold text-ink">
            ¿Borrar todo tu progreso y tus ajustes? No se puede deshacer.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              ref={cancelRef}
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-11 cursor-pointer rounded-full bg-surface px-5 py-2 text-sm font-bold text-ink shadow-sm ring-1 ring-edge focus-visible:ring-2 focus-visible:ring-brand"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                resetProgress();
                setConfirming(false);
              }}
              className="min-h-11 cursor-pointer rounded-full bg-wrong px-5 py-2 text-sm font-bold text-wrong-ink shadow-sm ring-1 ring-wrong-edge hover:bg-wrong-edge/40"
            >
              Sí, borrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const ProgressCards = () => {
  const data = useProgress();
  const hasAny = hasProgress(data);

  return (
    <div className="flex flex-1 flex-col gap-7 pb-6">
      <header className="flex flex-col items-center gap-2 text-center">
        <ScreenTitle>Progreso</ScreenTitle>
      </header>

      {!hasAny && (
        <p className="text-center text-sm font-semibold text-ink-soft">
          Todavía no has empezado ningún juego.
        </p>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">
        {GAMES.filter(({ slug }) => (PROGRESS_GAMES as readonly string[]).includes(slug)).map(
          ({ slug, name }) => {
            const bar = progressFor(data, slug);
            const started = startedFor(data, slug);
            return (
              <section
                key={slug}
                data-game={slug}
                aria-labelledby={`progress-${slug}`}
                className="flex h-full min-w-0 flex-col gap-4 rounded-3xl bg-(--game) p-5 text-ink shadow-lg"
              >
                <h2 id={`progress-${slug}`} className="text-xl leading-tight font-black">
                  {name}
                </h2>
                {bar ? (
                  <LevelBar {...bar} name={name} />
                ) : (
                  <p className="text-sm font-semibold text-ink/80">
                    Sin niveles: juega cuando quieras.
                  </p>
                )}
                <p className="text-sm font-semibold text-ink/80">{settingsFor(data, slug)}</p>
                <Link
                  href={`/juegos/${slug}`}
                  className="mt-auto inline-flex min-h-11 items-center justify-center self-start rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-surface shadow-sm motion-safe:transition-transform motion-safe:hover:-translate-y-0.5"
                >
                  {started ? 'Continuar' : 'Empezar'}
                </Link>
              </section>
            );
          },
        )}
      </div>

      <ResetControl enabled={hasAny} />
    </div>
  );
};
