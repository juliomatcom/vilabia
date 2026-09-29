import { PHONEMES, toPhonemes } from '@/lib/g2p';
import { toTimeline } from '@/lib/timing';
import { VISEMES, toVisemes } from '@/lib/viseme';
import {
  REST_SHAPE,
  SHAPES,
  SHAPE_KEYS,
  SHAPE_RANGE,
  blend,
  exaggerate,
  shapeAt,
  soundAt,
  soundsOf,
  toCsv,
  toGeometry,
} from './index';

const timeline = toTimeline(toVisemes(toPhonemes('pala')));

describe('the shape table', () => {
  it('has a shape for silence and for every phoneme', () => {
    expect(Object.keys(SHAPES).sort()).toEqual(['REST', ...PHONEMES].sort());
  });

  it('keeps every parameter inside its range', () => {
    Object.values(SHAPES).forEach((shape) =>
      SHAPE_KEYS.forEach((key) => {
        expect(shape[key]).toBeGreaterThanOrEqual(SHAPE_RANGE[key][0]);
        expect(shape[key]).toBeLessThanOrEqual(SHAPE_RANGE[key][1]);
      }),
    );
  });

  it('closes the lips for every bilabial and opens them widest for /a/', () => {
    ['p', 'b', 'm'].forEach((sound) => expect(SHAPES[sound as 'p'].open).toBe(0));
    PHONEMES.forEach((sound) => expect(SHAPES.a.open).toBeGreaterThanOrEqual(SHAPES[sound].open));
  });

  it('tells /p/ /b/ /m/ apart: /p/ puffs the cheeks, /b/ has the fullest lips', () => {
    expect(SHAPES.p.puff).toBeGreaterThan(0.5);
    expect(SHAPES.b.puff + SHAPES.m.puff).toBe(0);
    expect(SHAPES.b.upperLip).toBeGreaterThan(SHAPES.m.upperLip);
    expect(SHAPES.p.press).toBeGreaterThan(SHAPES.b.press);
  });

  it('keeps the rounded vowels narrow and the spread ones wide', () => {
    expect(SHAPES.u.width).toBeLessThan(SHAPES.o.width);
    expect(SHAPES.o.width).toBeLessThan(SHAPES.a.width);
    expect(SHAPES.a.width).toBeLessThan(SHAPES.e.width);
    expect(SHAPES.a.width).toBeLessThan(SHAPES.i.width);
  });

  it('tucks the lower lip only for /f/', () => {
    PHONEMES.filter((sound) => sound !== 'f').forEach((sound) =>
      expect(SHAPES[sound].lipTuck).toBe(0),
    );
    expect(SHAPES.f.upperTeeth).toBe(1);
  });

  it('shows the tongue between the teeth only for /θ/, and raised for /l/', () => {
    PHONEMES.filter((sound) => sound !== 'θ').forEach((sound) =>
      expect(SHAPES[sound].tongueOut).toBe(0),
    );
    expect(SHAPES.l.tongueUp).toBe(1);
  });

  it('shows both rows of teeth for /s/ and none for the rounded vowels', () => {
    expect(SHAPES.s.upperTeeth).toBe(1);
    expect(SHAPES.s.lowerTeeth).toBe(1);
    expect(SHAPES.o.upperTeeth + SHAPES.u.upperTeeth).toBe(0);
  });
});

describe('sounds and visemes', () => {
  it('groups every sound under exactly one viseme', () => {
    const grouped = VISEMES.flatMap((viseme) => soundsOf(viseme));
    expect([...grouped].sort()).toEqual(['REST', ...PHONEMES].sort());
  });
});

describe('shapeAt', () => {
  const [rest, bilabial, vowel] = timeline;

  it('rests before the word starts', () => {
    expect(shapeAt(timeline, 0)).toEqual(REST_SHAPE);
  });

  it('holds each sound whole in the middle of its block', () => {
    expect(shapeAt(timeline, (bilabial!.startMs + bilabial!.endMs) / 2)).toEqual(SHAPES.p);
    expect(shapeAt(timeline, (vowel!.startMs + vowel!.endMs) / 2).open).toBeCloseTo(SHAPES.a.open);
  });

  it('is half way between two sounds on their boundary', () => {
    const half = blend(REST_SHAPE, SHAPES.p, 0.5);
    const at = shapeAt(timeline, rest!.endMs);
    SHAPE_KEYS.forEach((key) => expect(at[key]).toBeCloseTo(half[key]));
  });

  it('uses the table it is given', () => {
    const shapes = { ...SHAPES, p: { ...SHAPES.p, width: 0.9 } };
    expect(shapeAt(timeline, (bilabial!.startMs + bilabial!.endMs) / 2, { shapes }).width).toBe(
      0.9,
    );
  });

  it('names the sound being held', () => {
    expect(soundAt(timeline, (bilabial!.startMs + bilabial!.endMs) / 2)).toBe('p');
    expect(soundAt(timeline, 0)).toBe('REST');
  });
});

describe('exaggerate', () => {
  it('pushes a shape away from rest and keeps it in range', () => {
    const more = exaggerate(SHAPES.a, 1.5);
    expect(more.open).toBe(1);
    expect(exaggerate(SHAPES.a, 1)).toEqual(SHAPES.a);
    expect(exaggerate(SHAPES.a, 0)).toEqual(REST_SHAPE);
  });
});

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
