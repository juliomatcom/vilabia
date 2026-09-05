'use client';

import type { MouthShape } from '@/lib/mouth';
import { MouthArt } from './mouth-art';

export const ParametricMouth = ({
  shape,
  label,
  className,
}: {
  shape: MouthShape;
  label?: string;
  className?: string;
}) => (
  <svg
    viewBox="0 0 200 140"
    className={className ?? 'h-full w-full'}
    {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
  >
    <MouthArt shape={shape} />
  </svg>
);
