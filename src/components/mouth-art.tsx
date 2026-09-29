'use client';

import { useId } from 'react';
import { toGeometry, type MouthShape } from '@/lib/mouth';

const OUTLINE = '#7a4038';
const TONGUE = '#c9706d';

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

      <path d={geometry.inner} fill="#3b1416" />

      <g clipPath={`url(#${clipId})`}>
        {geometry.tongueBack && (
          <>
            <ellipse {...geometry.tongueBack} fill={TONGUE} />
            <path
              d={`M ${geometry.tongueBack.cx} ${geometry.tongueBack.cy - geometry.tongueBack.ry * 0.85} L ${geometry.tongueBack.cx} ${geometry.tongueBack.cy - geometry.tongueBack.ry * 0.3}`}
              stroke="#a3524f"
              strokeWidth={1.4}
              strokeLinecap="round"
            />
          </>
        )}
        {geometry.tongueLow && <ellipse {...geometry.tongueLow} fill={TONGUE} />}
        {geometry.tongueUp && <path d={geometry.tongueUp} fill={TONGUE} />}
        {geometry.upperTeeth && (
          <>
            <rect {...geometry.upperTeeth} fill="#f7f6f3" />
            <path d={geometry.upperTeeth.gaps} stroke="#cfc8bd" strokeWidth={0.8} />
          </>
        )}
        {geometry.lowerTeeth && (
          <>
            <rect {...geometry.lowerTeeth} fill="#eceae4" />
            <path d={geometry.lowerTeeth.gaps} stroke="#cfc8bd" strokeWidth={0.8} />
          </>
        )}
        {geometry.tongueOut && (
          <ellipse {...geometry.tongueOut} fill={TONGUE} stroke="#a96a63" strokeWidth={1} />
        )}
      </g>

      <path
        d={geometry.lowerLip}
        fill="#c08a7a"
        stroke={OUTLINE}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d={geometry.upperLip}
        fill="#ad7768"
        stroke={OUTLINE}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      {geometry.seam && (
        <path
          d={geometry.seam}
          fill="none"
          stroke={OUTLINE}
          strokeWidth={geometry.seamWeight}
          strokeLinecap="round"
          opacity={geometry.seamOpacity}
        />
      )}
      {geometry.cheeks && (
        <path
          d={geometry.cheeks}
          fill="none"
          stroke={OUTLINE}
          strokeWidth={1.4}
          strokeLinecap="round"
          opacity={geometry.cheekOpacity}
        />
      )}
    </g>
  );
};
