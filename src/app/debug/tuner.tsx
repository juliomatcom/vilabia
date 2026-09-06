'use client';

import { memo, useState } from 'react';
import { SHAPE_KEYS, toCsv, type MouthShape } from '@/lib/mouth';
import { VISEMES, type Viseme } from '@/lib/viseme';
import { ParametricMouth } from '@/components/parametric-mouth';
import { CopyButton } from './copy-button';
import { SHAPES_PROMPT } from './prompts';

const LABELS: Readonly<Record<(typeof SHAPE_KEYS)[number], string>> = {
  open: 'apertura',
  width: 'anchura',
  round: 'redondeo',
  upperTeeth: 'dientes arriba',
  lowerTeeth: 'dientes abajo',
  tongue: 'lengua',
  lipTuck: 'labio metido',
  lipThickness: 'grosor del labio',
  press: 'presión de los labios',
};

const TunerPanel = ({
  shapes,
  onChange,
  onReset,
}: {
  shapes: Readonly<Record<Viseme, MouthShape>>;
  onChange: (viseme: Viseme, shape: MouthShape) => void;
  onReset: () => void;
}) => {
  const [selected, setSelected] = useState<Viseme>('BILABIAL');
  const shape = shapes[selected];

  return (
    <section className="flex flex-col gap-4 rounded border border-current/15 p-4">
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold">Ajuste de formas</h2>
          <p className="text-sm opacity-70">
            Elige un visema, mueve los parámetros y mira cómo queda. Los cambios se aplican también
            a la reproducción de arriba, así que se pueden probar dentro de una palabra. El botón
            copia la tabla entera, con los valores de este momento, lista para pegar en{' '}
            <code>src/lib/mouth/shape.ts</code>.
          </p>
        </div>
        <CopyButton
          label="Copiar tabla de formas"
          title="Copiar la tabla CSV para pegar en src/lib/mouth/shape.ts"
          text={() => `${SHAPES_PROMPT}\n\n${toCsv(shapes)}`}
        />
      </header>

      <div className="flex flex-wrap gap-1">
        {VISEMES.map((viseme) => (
          <button
            key={viseme}
            type="button"
            onClick={() => setSelected(viseme)}
            className={`rounded border px-2 py-1 font-mono text-xs ${
              viseme === selected
                ? 'border-current/40 bg-current/20 font-semibold'
                : 'border-current/20 hover:bg-current/10'
            }`}
          >
            {viseme}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 sm:grid-cols-[14rem_minmax(0,1fr)]">
        <ParametricMouth shape={shape} className="w-full" />

        <div className="flex flex-col gap-2">
          {SHAPE_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-3 text-xs">
              <span className="w-32 shrink-0">{LABELS[key]}</span>
              <input
                aria-label={LABELS[key]}
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={shape[key]}
                onChange={(event) =>
                  onChange(selected, { ...shape, [key]: Number(event.target.value) })
                }
                className="flex-1"
              />
              <span className="w-10 text-right font-mono opacity-70">{shape[key].toFixed(2)}</span>
            </label>
          ))}
          <button
            type="button"
            onClick={onReset}
            className="self-start rounded border border-current/20 px-2 py-1 text-xs hover:bg-current/10"
          >
            volver a los valores del código
          </button>
        </div>
      </div>
    </section>
  );
};

export const Tuner = memo(TunerPanel);
