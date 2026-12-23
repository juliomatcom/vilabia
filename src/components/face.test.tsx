import { render } from '@testing-library/react';
import { SHAPES } from '@/lib/domain/mouth';
import { PORTRAIT, Face } from './face';

const svgOf = (container: HTMLElement): SVGSVGElement | null => container.querySelector('svg');

describe('Face', () => {
  it('keeps the full viewBox by default', () => {
    const { container } = render(<Face shape={SHAPES.a} />);

    expect(svgOf(container)).toHaveAttribute('viewBox', '0 0 400 440');
  });

  it('crops to PORTRAIT when given', () => {
    const { container } = render(<Face shape={SHAPES.a} crop={PORTRAIT} />);

    expect(svgOf(container)).toHaveAttribute('viewBox', '48 8 304 380');
  });
});
