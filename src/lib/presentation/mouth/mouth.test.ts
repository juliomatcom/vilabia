import { PHONEMES } from '@/lib/domain/g2p';
import { SHAPES, SHAPE_KEYS } from '@/lib/domain/mouth';
import { toCsv, toGeometry } from './index';

describe('toCsv', () => {
  it('writes one row per sound with a header', () => {
    const rows = toCsv(SHAPES).split('\n');
    expect(rows[0]).toBe(['sound', ...SHAPE_KEYS].join(','));
    expect(rows).toHaveLength(PHONEMES.length + 2);
    expect(rows[1]?.startsWith('REST,')).toBe(true);
  });
});

describe('toGeometry', () => {
  it('draws a seam for closed lips and none once they part', () => {
    expect(toGeometry(SHAPES.m).seam).toBeDefined();
    expect(toGeometry(SHAPES.a).seam).toBeUndefined();
  });

  it('draws teeth, tongue and cheeks only where the shape asks for them', () => {
    expect(toGeometry(SHAPES.s).upperTeeth).toBeDefined();
    expect(toGeometry(SHAPES.s).lowerTeeth).toBeDefined();
    expect(toGeometry(SHAPES.o).upperTeeth).toBeUndefined();
    expect(toGeometry(SHAPES.θ).tongueOut).toBeDefined();
    expect(toGeometry(SHAPES.l).tongueUp).toBeDefined();
    expect(toGeometry(SHAPES.k).tongueBack).toBeDefined();
    expect(toGeometry(SHAPES.p).cheeks).toBeDefined();
    expect(toGeometry(SHAPES.m).cheeks).toBeUndefined();
  });

  it('marks the chart annotations only where the chart has them', () => {
    expect(toGeometry(SHAPES.p).creases).toBeDefined();
    expect(toGeometry(SHAPES.a).creases).toBeUndefined();
    ['m', 'n', 'ɲ'].forEach((sound) =>
      expect(toGeometry(SHAPES[sound as 'm']).nasal).toBeDefined(),
    );
    expect(toGeometry(SHAPES.t).nasal).toBeUndefined();
    ['f', 's', 'r'].forEach((sound) =>
      expect(toGeometry(SHAPES[sound as 'f']).airflow).toBeDefined(),
    );
    expect(toGeometry(SHAPES.r).trill).toBeGreaterThan(0);
    expect(toGeometry(SHAPES.ɾ).trill).toBe(0);
  });

  it('grows the tongue smoothly instead of popping it in', () => {
    const small = toGeometry({ ...SHAPES.θ, tongueOut: 0.2 }).tongueOut!;
    const large = toGeometry(SHAPES.θ).tongueOut!;
    expect(small.ry).toBeLessThan(large.ry);
    expect(small.rx).toBeLessThan(large.rx);
  });
});
