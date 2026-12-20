import type { Articulation } from '@/components/articulation';
import { CLOSE_UP, Face } from '@/components/face';
import { RefreshIcon } from '@/components/icons';
import { Player } from '@/components/player';
import type { Kind } from '@/lib/application/games/conversacion';
import { ThinkingDots } from './thinking';

const GAME_AIR_OPACITY = 0.35;

export const AvatarPanel = ({
  articulation,
  latestKind,
  velocidad,
  onVelocidadChange,
  thinking,
  onRepeat,
  muted,
  onMutedChange,
}: {
  readonly articulation: Articulation;
  readonly latestKind: Kind | undefined;
  readonly velocidad: number;
  readonly onVelocidadChange: (value: number) => void;
  readonly thinking: boolean;
  readonly onRepeat: () => void;
  readonly muted: boolean;
  readonly onMutedChange: (value: boolean) => void;
}) => {
  const toggle = () => {
    if (articulation.playing) articulation.pause();
    else onRepeat();
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 lg:mx-0">
      <div className="relative w-full">
        <Player
          playing={articulation.playing}
          onToggle={toggle}
          idleIcon={<RefreshIcon className="h-8 w-8 text-brand" />}
          idleLabel="Repetir"
          silenced={articulation.silenced}
          silencedLabel="Ahora mismo no hay voz"
          muted={muted}
          onMuteToggle={articulation.voice.supported ? () => onMutedChange(!muted) : undefined}
        >
          <div className="aspect-square w-full overflow-hidden rounded-4xl border border-edge bg-[radial-gradient(125%_125%_at_50%_16%,var(--color-stage),var(--color-stage-edge))] shadow-md">
            <Face
              shape={articulation.shape}
              airOpacity={GAME_AIR_OPACITY}
              alive
              speaking={articulation.playing}
              label={articulation.label}
              crop={CLOSE_UP}
              className="h-full w-full"
            />
          </div>
        </Player>
        {thinking && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 bottom-4 flex h-16 items-center rounded-full bg-surface px-5 text-2xl text-brand shadow-lg ring-2 ring-brand"
          >
            <ThinkingDots />
          </span>
        )}
        {!thinking && latestKind === 'question' && (
          <span
            role="img"
            aria-label="Es una pregunta"
            className="pointer-events-none absolute right-4 bottom-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface text-3xl font-black text-brand shadow-lg ring-2 ring-brand"
          >
            ?
          </span>
        )}
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="flex justify-between text-xs font-bold tracking-wide text-ink-soft">
          <span>VELOCIDAD:</span>
          <span className="tabular-nums text-brand">x{velocidad.toFixed(2)}</span>
        </span>
        <input
          aria-label="Velocidad"
          type="range"
          min={0.5}
          max={2}
          step={0.05}
          value={velocidad}
          onChange={(event) => onVelocidadChange(Number(event.target.value))}
          className="accent-brand"
        />
      </label>
    </div>
  );
};
