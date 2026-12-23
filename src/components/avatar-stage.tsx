import type { MouthShape } from '@/lib/domain/mouth';
import { Face, PORTRAIT } from './face';

const GAME_AIR_OPACITY = 0.35;

/** Width of the stage and its controls; the height follows, so it is capped by the viewport too. */
export const STAGE_WIDTH = 'mx-auto w-full max-w-[min(34rem,58vh)]';

export const AvatarStage = ({
  shape,
  speaking,
  label,
}: {
  readonly shape: MouthShape;
  readonly speaking: boolean;
  readonly label?: string;
}) => (
  <div className="aspect-[4/5] w-full overflow-hidden rounded-4xl border border-edge bg-[radial-gradient(125%_125%_at_50%_16%,var(--color-stage),var(--color-stage-edge))] shadow-md">
    <Face
      shape={shape}
      airOpacity={GAME_AIR_OPACITY}
      alive
      speaking={speaking}
      label={label}
      crop={PORTRAIT}
      className="h-full w-full"
    />
  </div>
);
