import { ParametricMouth } from '@/components/parametric-mouth';
import { SHAPES, type MouthShape, type Sound } from '@/lib/domain/mouth';
import { VISEME_OF, type Viseme } from '@/lib/domain/viseme';

// One colour per viseme: tiles that share a colour look alike on the lips.
export const VISEME_COLOR: Readonly<Record<Viseme, string>> = {
  REST: '#d3dbe0',
  BILABIAL: '#f9b4d0',
  LABIODENTAL: '#cdb8f8',
  INTERDENTAL: '#ffb59c',
  DENTAL: '#9ad2f7',
  SIBILANT: '#ffd97a',
  POSTALVEOLAR: '#f0a6f0',
  PALATAL: '#b5e3a1',
  VELAR: '#e3c3a0',
  A: '#ff9f9f',
  E: '#a5e0dc',
  I: '#e6ec8a',
  O: '#ffc46b',
  U: '#b3bdf7',
};

export const soundColor = (sound: Sound): string =>
  VISEME_COLOR[sound === 'REST' ? 'REST' : VISEME_OF[sound]];

export const MouthDrawing = ({ shape }: { readonly shape: MouthShape }) => (
  <ParametricMouth shape={shape} viewBox="36 28 128 100" className="h-9 w-12" />
);

export const soundTile = (sound: Sound) => ({
  color: soundColor(sound),
  drawing: <MouthDrawing shape={SHAPES[sound]} />,
});
