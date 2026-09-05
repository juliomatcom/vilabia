import { render, screen } from '@testing-library/react';
import { toPhonemes } from '@/lib/g2p';
import { toTimeline } from '@/lib/timing';
import { toVisemes, type Viseme } from '@/lib/viseme';
import { MouthPlayer } from './mouth-player';

const timeline = toTimeline(toVisemes(toPhonemes('pala')));
const frame = (viseme: Viseme) => <span data-testid={`frame-${viseme}`} />;

const opacities = () =>
  screen.getAllByTestId(/^frame-/).map((node) => Number(node.parentElement?.style.opacity ?? '0'));

describe('MouthPlayer', () => {
  it('paints one frame while a shape is held', () => {
    render(<MouthPlayer timeline={timeline} elapsedMs={20} renderFrame={frame} />);
    expect(screen.getByTestId('frame-REST')).toBeInTheDocument();
    expect(opacities()).toEqual([1]);
  });

  it('paints both frames across a boundary, adding up to one', () => {
    const boundary = timeline[1]!.startMs + 10;
    render(<MouthPlayer timeline={timeline} elapsedMs={boundary} renderFrame={frame} />);
    expect(screen.getByTestId('frame-REST')).toBeInTheDocument();
    expect(screen.getByTestId('frame-BILABIAL')).toBeInTheDocument();
    expect(opacities().reduce((total, value) => total + value, 0)).toBeCloseTo(1);
  });

  it('names the dominant shape for screen readers', () => {
    render(<MouthPlayer timeline={timeline} elapsedMs={20} renderFrame={frame} />);
    expect(screen.getByRole('img')).toHaveAccessibleName('REST');
  });

  it('renders an empty stage for an empty timeline', () => {
    render(<MouthPlayer timeline={[]} elapsedMs={0} renderFrame={frame} />);
    expect(screen.queryAllByTestId(/^frame-/)).toHaveLength(0);
  });
});
