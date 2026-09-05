'use client';

import type { ReactNode } from 'react';
import { layersAt, type CrossfadeOptions } from '@/lib/render';
import type { TimelineEntry } from '@/lib/timing';
import type { Viseme } from '@/lib/viseme';

export const MouthPlayer = ({
  timeline,
  elapsedMs,
  renderFrame,
  crossfadeMs,
  className,
}: {
  timeline: readonly TimelineEntry[];
  elapsedMs: number;
  renderFrame: (viseme: Viseme) => ReactNode;
  className?: string;
} & CrossfadeOptions) => {
  const layers = layersAt(timeline, elapsedMs, { crossfadeMs });
  const dominant = layers.reduce<Viseme | undefined>(
    (best, layer, index, all) =>
      index === 0 || layer.opacity >= (all[index - 1]?.opacity ?? 0) ? layer.viseme : best,
    undefined,
  );

  return (
    <div
      className={`relative aspect-[120/100] w-full max-w-xs ${className ?? ''}`}
      role="img"
      aria-label={dominant ?? 'REST'}
    >
      {layers.map((layer) => (
        <div
          key={layer.viseme}
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: layer.opacity }}
        >
          {renderFrame(layer.viseme)}
        </div>
      ))}
    </div>
  );
};
