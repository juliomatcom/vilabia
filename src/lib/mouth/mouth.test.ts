import { toPhonemes } from '@/lib/g2p';
import { toTimeline } from '@/lib/timing';
import { toVisemes } from '@/lib/viseme';
import {
  REST_SHAPE,
  SHAPES,
  SHAPE_KEYS,
  blend,
  exaggerate,
  shapeAt,
  toCsv,
  toGeometry,
} from './index';

const timeline = toTimeline(toVisemes(toPhonemes('pala')));

describe('the shape table', () => {
  it('keeps every parameter of every viseme between 0 and 1', () => {
    Object.values(SHAPES).forEach((shape) =>
      SHAPE_KEYS.forEach((key) => {
        expect(shape[key]).toBeGreaterThanOrEqual(0);
        expect(shape[key]).toBeLessThanOrEqual(1);
      }),
    );
  });

  it('closes the lips for the bilabials and opens them for /a/', () => {
    expect(SHAPES.BILABIAL.open).toBe(0);
    expect(SHAPES.A.open).toBe(1);
  });

  it('tucks the lip only for the labiodental — a tucked bilabial would read as /f/', () => {
    expect(SHAPES.BILABIAL.lipTuck).toBe(0);
    expect(SHAPES.LABIODENTAL.lipTuck).toBeGreaterThan(0.5);
  });

  it('separates the two protruded shapes by their teeth', () => {
    expect(SHAPES.POSTALVEOLAR.upperTeeth).toBeGreaterThan(0);
    expect(SHAPES.U.upperTeeth).toBe(0);
  });

  it('separates rounding from aperture, so /a/ and /o/ are not the same gesture', () => {
    expect(SHAPES.A.round).toBeLessThan(SHAPES.O.round);
    expect(SHAPES.A.width).toBeGreaterThan(SHAPES.O.width);
  });

  it('shows the tongue only for the interdental and the tongue-behind shapes', () => {
    expect(SHAPES.INTERDENTAL.tongue).toBeGreaterThan(SHAPES.DENTAL.tongue);
    expect(SHAPES.BILABIAL.tongue).toBe(0);
  });
});

describe('blend', () => {
  it('returns the ends untouched', () => {
    expect(blend(SHAPES.A, SHAPES.U, 0)).toEqual(SHAPES.A);
    expect(blend(SHAPES.A, SHAPES.U, 1)).toEqual(SHAPES.U);
  });

  it('lands halfway in the middle', () => {
    expect(blend(SHAPES.REST, SHAPES.A, 0.5).open).toBeCloseTo(0.5);
  });
});

describe('exaggerate', () => {
  it('leaves rest alone and pushes everything else away from it', () => {
    expect(exaggerate(REST_SHAPE, 2)).toEqual(REST_SHAPE);
    expect(exaggerate(SHAPES.O, 1.5).round).toBeGreaterThan(SHAPES.O.round);
  });

  it('never leaves the 0..1 range', () => {
    SHAPE_KEYS.forEach((key) => {
      expect(exaggerate(SHAPES.A, 5)[key]).toBeLessThanOrEqual(1);
      expect(exaggerate(SHAPES.A, 5)[key]).toBeGreaterThanOrEqual(0);
    });
  });
});

describe('shapeAt', () => {
  it('rests before the word starts', () => {
    expect(shapeAt(timeline, 0)).toEqual(SHAPES.REST);
  });

  it('interpolates across a boundary instead of switching', () => {
    const middle = shapeAt(timeline, timeline[2]!.startMs + 20, { crossfadeMs: 80 });
    expect(middle.open).toBeGreaterThan(SHAPES.BILABIAL.open);
    expect(middle.open).toBeLessThan(SHAPES.A.open);
  });

  it('returns rest for an empty timeline', () => {
    expect(shapeAt([], 0)).toEqual(REST_SHAPE);
  });
});

describe('toGeometry', () => {
  it('draws a wider mouth for /i/ than for /u/', () => {
    const wide = toGeometry(SHAPES.I);
    const narrow = toGeometry(SHAPES.U);
    expect(wide.upperLip.length).toBeGreaterThan(0);
    expect(wide.lowerLip.length).toBeGreaterThan(0);
    expect(narrow.protrusion).toBeGreaterThan(wide.protrusion);
  });

  it('puts the tongue outside the mouth only for the interdental', () => {
    expect(toGeometry(SHAPES.INTERDENTAL).tongueOut).toBeDefined();
    expect(toGeometry(SHAPES.DENTAL).tongueOut).toBeUndefined();
    expect(toGeometry(SHAPES.DENTAL).tongueInside).toBeDefined();
  });

  it('thickens the lip band for the protruded shapes, since depth cannot be drawn head-on', () => {
    expect(toGeometry(SHAPES.U).lipBand).toBeGreaterThan(toGeometry(SHAPES.I).lipBand);
    expect(toGeometry(SHAPES.POSTALVEOLAR).lipBand).toBeGreaterThan(
      toGeometry(SHAPES.PALATAL).lipBand,
    );
  });

  it('shows teeth once the jaw is dropped, which the lips cannot cover', () => {
    expect(toGeometry(SHAPES.A).upperTeeth).toBeDefined();
    expect(toGeometry(SHAPES.A).lowerTeeth).toBeDefined();
  });

  it('presses the lips for the bilabials, thinning the band and sharpening the seam', () => {
    expect(toGeometry(SHAPES.BILABIAL).seamWeight).toBeGreaterThan(
      toGeometry(SHAPES.REST).seamWeight,
    );
    expect(toGeometry(SHAPES.BILABIAL).lipBand).toBeLessThan(toGeometry(SHAPES.REST).lipBand);
  });

  it('draws the seam only while the lips are in contact', () => {
    expect(toGeometry(SHAPES.REST).seam).toBeDefined();
    expect(toGeometry(SHAPES.BILABIAL).seamOpacity).toBeGreaterThan(
      toGeometry(SHAPES.REST).seamOpacity,
    );
    expect(toGeometry(SHAPES.A).seam).toBeUndefined();
    expect(toGeometry(SHAPES.A).seamOpacity).toBe(0);
  });

  it('reports jaw opening so a face can react to it', () => {
    expect(toGeometry(SHAPES.A).jaw).toBe(1);
    expect(toGeometry(SHAPES.REST).jaw).toBe(0);
  });
});

describe('toCsv', () => {
  it('exports one row per viseme with every parameter', () => {
    const rows = toCsv(SHAPES).split('\n');
    expect(rows).toHaveLength(15);
    expect(rows[0]).toBe(['viseme', ...SHAPE_KEYS].join(','));
    expect(rows[1]).toMatch(/^REST(,\d\.\d\d){9}$/);
  });
});

describe('shapeAt with an override table', () => {
  it('uses the table it is given instead of the shipped one', () => {
    const table = { ...SHAPES, REST: { ...SHAPES.REST, open: 0.5 } };
    expect(shapeAt(timeline, 0, { shapes: table }).open).toBe(0.5);
  });
});
