import { render } from '@testing-library/react';
import { SHAPES } from '@/lib/domain/mouth';
import { CLOSE_UP, Face } from './face';

const svgOf = (container: HTMLElement): SVGSVGElement | null => container.querySelector('svg');

describe('Face', () => {
  it('keeps the full viewBox by default', () => {
    const { container } = render(<Face shape={SHAPES.a} />);

    expect(svgOf(container)).toHaveAttribute('viewBox', '0 0 400 440');
  });

  it('crops to CLOSE_UP when given', () => {
    const { container } = render(<Face shape={SHAPES.a} crop={CLOSE_UP} />);

    expect(svgOf(container)).toHaveAttribute('viewBox', '60 108 280 280');
  });
});
