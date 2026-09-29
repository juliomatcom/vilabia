import {
  VISEME_DISPLAY_ORDER,
  VISEME_NAME_ES,
  VISEME_LETTERS,
  VISEME_MOUTH,
  VISEME_EXAMPLE,
  soundsFor,
} from '@/lib/viseme';
import { shapeOfViseme } from '@/lib/mouth';
import { ParametricMouth } from './parametric-mouth';

const HEAD = 'px-3 py-2 font-semibold';
const CELL = 'px-3 py-3 align-top';

/**
 * The fourteen mouth shapes, with their letters, sounds and description.
 * One source, rendered on `/debug` (inside a `<details>`) and on `/formas-de-la-boca`.
 * Styling rides `currentColor` so it sits on either surface.
 */
export const VisemeLegend = ({ className }: { readonly className?: string }) => (
  <div className={`overflow-x-auto ${className ?? ''}`}>
    <table className="w-full min-w-140 border-collapse text-left text-sm">
      <thead className="border-b border-current/15 text-xs uppercase tracking-wide opacity-60">
        <tr>
          <th scope="col" className={HEAD} />
          <th scope="col" className={HEAD}>
            Forma
          </th>
          <th scope="col" className={HEAD}>
            Letras
          </th>
          <th scope="col" className={HEAD}>
            Sonidos
          </th>
          <th scope="col" className={HEAD}>
            Ejemplo
          </th>
          <th scope="col" className={HEAD}>
            Qué hace la boca
          </th>
        </tr>
      </thead>
      <tbody>
        {VISEME_DISPLAY_ORDER.map((viseme) => {
          const sounds = soundsFor(viseme);
          return (
            <tr key={viseme} className="border-b border-current/10">
              <td className={CELL}>
                <span className="flex h-14 w-20 items-center justify-center rounded-lg bg-current/5">
                  <ParametricMouth
                    shape={shapeOfViseme(viseme)}
                    viewBox="30 25 140 90"
                    className="h-12 w-16"
                  />
                </span>
              </td>
              <th scope="row" className={`${CELL} font-semibold whitespace-nowrap`}>
                {VISEME_NAME_ES[viseme]}
              </th>
              <td className={CELL}>
                <span className="flex flex-wrap gap-1">
                  {VISEME_LETTERS[viseme].length === 0
                    ? '—'
                    : VISEME_LETTERS[viseme].map((letter) => (
                        <span
                          key={letter}
                          className="rounded bg-current/10 px-1.5 py-0.5 font-mono text-xs"
                        >
                          {letter}
                        </span>
                      ))}
                </span>
              </td>
              <td className={`${CELL} font-mono text-xs italic opacity-80`}>
                {sounds.length === 0 ? '—' : sounds.join(' ')}
              </td>
              <td className={`${CELL} whitespace-nowrap`}>{VISEME_EXAMPLE[viseme] || '—'}</td>
              <td className={`${CELL} opacity-75`}>{VISEME_MOUTH[viseme]}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
