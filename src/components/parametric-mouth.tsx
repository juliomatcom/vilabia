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
          d={geometry.upperLip}
          fill="none"
          stroke="#b96b6e"
          strokeWidth={2 + geometry.protrusion * 5}
          opacity={0.25}
        />
      )}

      <path d={geometry.inner} fill="#3b1416" />

      <g clipPath={`url(#${clipId})`}>
        {geometry.upperTeeth && <rect {...geometry.upperTeeth} rx={2} fill="#f7f6f3" />}
        {geometry.lowerTeeth && <rect {...geometry.lowerTeeth} rx={2} fill="#eceae4" />}
        {geometry.tongueInside && <ellipse {...geometry.tongueInside} fill="#c96f72" />}
      </g>

      <path d={geometry.lowerLip} fill="#c9797c" />
      <path d={geometry.upperLip} fill="#b96b6e" />
      {geometry.seam && (
        <path
          d={geometry.seam}
          fill="none"
          stroke="#7d3f42"
          strokeWidth={geometry.seamWeight}
          strokeLinecap="round"
          opacity={geometry.seamOpacity}
        />
      )}

      {geometry.tuckedTeeth && <rect {...geometry.tuckedTeeth} rx={1} fill="#f7f6f3" />}
      {geometry.tongueOut && (
        <ellipse {...geometry.tongueOut} fill="#d98c8c" stroke="#b96b6e" strokeWidth={1.5} />
      )}
    </svg>
  );
};
