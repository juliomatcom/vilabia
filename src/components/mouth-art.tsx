'use client';

import { useId } from 'react';
import { toGeometry, type MouthShape } from '@/lib/mouth';

export const MouthArt = ({ shape }: { shape: MouthShape }) => {
  const geometry = toGeometry(shape);
  const clipId = useId();

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={geometry.inner} />
        </clipPath>
      </defs>

      {geometry.protrusion > 0.25 && (
        <path
          d={geometry.upperLip}
          fill="none"
          stroke="#ad7768"
          strokeWidth={2 + geometry.protrusion * 5}
          opacity={0.25}
        />
      )}

      <path d={geometry.inner} fill="#3b1416" />

      <g clipPath={`url(#${clipId})`}>
        {geometry.upperTeeth && <rect {...geometry.upperTeeth} rx={2} fill="#f7f6f3" />}
        {geometry.lowerTeeth && <rect {...geometry.lowerTeeth} rx={2} fill="#eceae4" />}
        {geometry.tongueInside && <ellipse {...geometry.tongueInside} fill="#bd7a72" />}
      </g>

      <path d={geometry.lowerLip} fill="#c08a7a" />
      <path d={geometry.upperLip} fill="#ad7768" />
      {geometry.seam && (
        <path
          d={geometry.seam}
          fill="none"
          stroke="#7a4a40"
          strokeWidth={geometry.seamWeight}
          strokeLinecap="round"
          opacity={geometry.seamOpacity}
        />
      )}

      {geometry.tuckedTeeth && <rect {...geometry.tuckedTeeth} rx={1} fill="#f7f6f3" />}
      {geometry.tongueOut && (
        <ellipse {...geometry.tongueOut} fill="#c98079" stroke="#a96a63" strokeWidth={1.5} />
      )}
    </g>
  );
};
