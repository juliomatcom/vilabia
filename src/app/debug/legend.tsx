import { memo } from 'react';
import { PHONEMES } from '@/lib/g2p';
import { VISEMES, VISEME_OF, type Viseme } from '@/lib/viseme';
import { SHAPES } from '@/lib/mouth';
import { ParametricMouth } from '@/components/parametric-mouth';
import { Rich } from './rich-text';

const LETTERS: Readonly<Record<Viseme, string>> = {
  REST: '—',
  BILABIAL: '⟨p⟩ ⟨b⟩ ⟨m⟩',
  LABIODENTAL: '⟨f⟩',
  INTERDENTAL: '⟨z⟩ ⟨ce⟩ ⟨ci⟩',
  DENTAL: '⟨t⟩ ⟨d⟩ ⟨n⟩ ⟨l⟩ ⟨r⟩ ⟨rr⟩',
  SIBILANT: '⟨s⟩',
  POSTALVEOLAR: '⟨ch⟩',
  PALATAL: '⟨y⟩ ⟨ll⟩ ⟨ñ⟩',
  VELAR: '⟨c⟩ ⟨qu⟩ ⟨g⟩ ⟨j⟩',
  A: '⟨a⟩',
  E: '⟨e⟩',
  I: '⟨i⟩',
  O: '⟨o⟩',
  U: '⟨u⟩',
};

const MOUTH: Readonly<Record<Viseme, string>> = {
  REST: 'Cerrada, en reposo. Antes y después de la palabra.',
  BILABIAL: 'Los labios se juntan y cierran.',
  LABIODENTAL: 'El labio inferior toca los dientes de arriba.',
  INTERDENTAL: 'La punta de la lengua entre los dientes. Se ve.',
  DENTAL: 'La lengua detrás de los dientes, boca apenas abierta.',
  SIBILANT: 'Dientes casi juntos, ranura estrecha.',
  POSTALVEOLAR: 'Labios hacia delante y redondeados.',
  PALATAL: 'Dorso de la lengua arriba, labios neutros.',
  VELAR: 'Parte posterior de la lengua. Casi no se aprecia.',
  A: 'Abierta, mandíbula baja, labios sin redondear.',
  E: 'Medio abierta, comisuras estiradas.',
  I: 'Estrecha, comisuras muy estiradas.',
  O: 'Medio abierta, labios redondeados y hacia delante.',
  U: 'Abertura pequeña, labios muy redondeados y adelantados.',
};

const soundsFor = (viseme: Viseme): readonly string[] =>
  PHONEMES.filter((phoneme) => VISEME_OF[phoneme] === viseme).map((phoneme) => `/${phoneme}/`);

const LegendPanel = () => (
  <details className="rounded border border-current/20 p-3">
    <summary className="cursor-pointer text-sm font-medium">
      Las catorce formas de la boca, con sus letras y sus sonidos
    </summary>
    <table className="mt-3 w-full text-left text-xs">
      <thead className="opacity-60">
        <tr>
          <th className="py-1 pr-3 font-medium" />
          <th className="py-1 pr-3 font-medium">Forma</th>
          <th className="py-1 pr-3 font-medium">Letras</th>
          <th className="py-1 pr-3 font-medium">Sonidos</th>
          <th className="py-1 font-medium">Qué hace la boca</th>
        </tr>
      </thead>
      <tbody>
        {VISEMES.map((viseme) => (
          <tr key={viseme} className="border-t border-current/10 align-top">
            <td className="w-20 py-1 pr-3">
              <div className="h-10 overflow-hidden">
                <ParametricMouth shape={SHAPES[viseme]} className="-mt-2 h-14 w-20" />
              </div>
            </td>
            <td className="py-1 pr-3 font-mono">{viseme}</td>
            <td className="py-1 pr-3">
              <Rich text={LETTERS[viseme]} />
            </td>
            <td className="py-1 pr-3 font-mono italic opacity-80">
              {soundsFor(viseme).join(' ') || '—'}
            </td>
            <td className="py-1 opacity-70">{MOUTH[viseme]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </details>
);

export const Legend = memo(LegendPanel);
