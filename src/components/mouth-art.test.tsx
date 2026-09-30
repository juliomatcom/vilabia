import { render } from '@testing-library/react';
import { SHAPES } from '@/lib/domain/mouth';
import { toGeometry } from '@/lib/presentation/mouth';
import { MouthArt } from './mouth-art';

const opacityOf = (container: HTMLElement, d: string): number =>
  Number(container.querySelector(`path[d="${d}"]`)?.getAttribute('opacity'));

describe('MouthArt', () => {
  const { airflow, nasal, creases } = {
    ...toGeometry(SHAPES.f),
    nasal: toGeometry(SHAPES.m).nasal,
    creases: toGeometry(SHAPES.p).creases,
  };

  it('draws the air marks at full strength by default', () => {
    const { container } = render(
      <svg>
        <MouthArt shape={SHAPES.f} />
      </svg>,
    );
    expect(opacityOf(container, airflow!.d)).toBe(airflow!.opacity);
  });

  it('fades only the air marks, mouth and nose, by airOpacity', () => {
    const faded = (shape: typeof SHAPES.f, d: string) =>
      opacityOf(
        render(
          <svg>
            <MouthArt shape={shape} airOpacity={0.35} />
          </svg>,
        ).container,
        d,
      );
    expect(faded(SHAPES.f, airflow!.d)).toBeCloseTo(airflow!.opacity * 0.35);
    expect(faded(SHAPES.m, nasal!.d)).toBeCloseTo(nasal!.opacity * 0.35);
    expect(faded(SHAPES.p, creases!.d)).toBe(creases!.opacity);
  });
});
