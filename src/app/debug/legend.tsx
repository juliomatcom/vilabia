import { VISEMES, type Viseme } from '@/lib/viseme';
import { Mouth } from './mouth';

const NOTES: Readonly<Record<Viseme, { readonly letters: string; readonly mouth: string }>> = {
  REST: { letters: 'silence', mouth: 'Closed, neutral. Before and after the word.' },
  BILABIAL: { letters: 'p, b, m', mouth: 'Lips meet and close.' },
  LABIODENTAL: { letters: 'f', mouth: 'Lower lip touches the upper teeth.' },
  INTERDENTAL: { letters: 'z, ce, ci', mouth: 'Tongue tip between the teeth. Visible.' },
  DENTAL: { letters: 't, d, n, l, r, rr', mouth: 'Tongue behind the teeth, mouth barely open.' },
  SIBILANT: { letters: 's', mouth: 'Teeth close together, narrow slit.' },
  POSTALVEOLAR: { letters: 'ch', mouth: 'Lips pushed forward and rounded.' },
  PALATAL: { letters: 'y, ll, ñ', mouth: 'Tongue body up, lips neutral.' },
  VELAR: { letters: 'c, qu, g, j', mouth: 'Back of the tongue. Almost nothing shows.' },
  A: { letters: 'a', mouth: 'Open, jaw down.' },
  E: { letters: 'e', mouth: 'Half open, corners spread.' },
  I: { letters: 'i', mouth: 'Narrow, corners wide.' },
  O: { letters: 'o', mouth: 'Half open, rounded.' },
  U: { letters: 'u', mouth: 'Small and rounded.' },
};

export const Legend = () => (
  <details className="rounded border border-current/20 p-3">
    <summary className="cursor-pointer text-sm font-medium">
      The fourteen mouth shapes, and which letters produce them
    </summary>
    <table className="mt-3 w-full text-left text-xs">
      <thead className="opacity-60">
        <tr>
          <th className="py-1 pr-3 font-medium" />
          <th className="py-1 pr-3 font-medium">Shape</th>
          <th className="py-1 pr-3 font-medium">Letters</th>
          <th className="py-1 font-medium">What the mouth does</th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {VISEMES.map((viseme) => (
          <tr key={viseme} className="border-t border-current/10">
            <td className="w-14 py-1 pr-3">
              <Mouth viseme={viseme} decorative />
            </td>
            <td className="py-1 pr-3">{viseme}</td>
            <td className="py-1 pr-3 opacity-70">{NOTES[viseme].letters}</td>
            <td className="py-1 font-sans opacity-70">{NOTES[viseme].mouth}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </details>
);
