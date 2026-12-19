import { VISEME_COLOR, soundColor } from './mouth-tile';

describe('mouth tile colours', () => {
  it('gives each viseme its own colour', () => {
    const colors = Object.values(VISEME_COLOR);
    expect(new Set(colors).size).toBe(colors.length);
  });

  it('paints sounds that look the same on the lips alike', () => {
    expect(soundColor('p')).toBe(soundColor('m'));
    expect(soundColor('p')).not.toBe(soundColor('t'));
  });
});
