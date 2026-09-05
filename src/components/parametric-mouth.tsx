'use client';

import { useId } from 'react';
import { toGeometry, type MouthShape } from '@/lib/mouth';

export const ParametricMouth = ({
  shape,
  label,
  className,
}: {
  shape: MouthShape;
  label?: string;
  className?: string;
}) => {
  const geometry = toGeometry(shape);
  const clipId = useId();

  return (
    <svg
      viewBox={geometry.viewBox}
      className={className ?? 'h-full w-full'}
      {...(label === undefined ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={geometry.inner} />
        </clipPath>
      </defs>

      {geometry.protrusion > 0.25 && (
        <path
          d={geometry.lips}
          fill="none"
          stroke="#c98b8b"
          strokeWidth={3 + geometry.protrusion * 7}
          opacity={0.3}
        />
      )}

      <path d={geometry.lips} fill="#c2787a" />
      <path d={geometry.inner} fill="#40191b" />

      <g clipPath={`url(#${clipId})`}>
        {geometry.upperTeeth && <rect {...geometry.upperTeeth} rx={2} fill="#f6f5f2" />}
        {geometry.lowerTeeth && <rect {...geometry.lowerTeeth} rx={2} fill="#eceae4" />}
        {geometry.tongueInside && <ellipse {...geometry.tongueInside} fill="#c96f72" />}
      </g>

      {geometry.tuckedTeeth && <rect {...geometry.tuckedTeeth} rx={1} fill="#f6f5f2" />}
      {geometry.tongueOut && (
        <ellipse {...geometry.tongueOut} fill="#d98c8c" stroke="#b96b6e" strokeWidth={1.5} />
      )}
    </svg>
  );
};
