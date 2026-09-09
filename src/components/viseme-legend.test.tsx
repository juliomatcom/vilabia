import { render, screen } from '@testing-library/react';
import { VISEMES, VISEME_NAME_ES } from '@/lib/viseme';
import { VisemeLegend } from './viseme-legend';

describe('VisemeLegend', () => {
  it('renders one row per viseme, named in Spanish', () => {
    render(<VisemeLegend />);
    VISEMES.forEach((viseme) => {
      expect(screen.getByRole('rowheader', { name: VISEME_NAME_ES[viseme] })).toBeInTheDocument();
    });
  });

  it('shows the letters and a sound for a shared shape', () => {
    render(<VisemeLegend />);
    const row = screen.getByRole('rowheader', { name: 'Bilabial' }).closest('tr');
    expect(row).toHaveTextContent('p');
    expect(row).toHaveTextContent('/b/');
  });
});
