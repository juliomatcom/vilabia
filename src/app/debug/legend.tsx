import { memo } from 'react';
import { VisemeLegend } from '@/components/viseme-legend';

const LegendPanel = () => (
  <details className="rounded border border-current/20 p-3">
    <summary className="cursor-pointer text-sm font-medium">
      Las catorce formas de la boca, con sus letras y sus sonidos
    </summary>
    <VisemeLegend className="mt-3" />
  </details>
);

export const Legend = memo(LegendPanel);
