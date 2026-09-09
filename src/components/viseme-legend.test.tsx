import { render, screen } from '@testing-library/react';
import { VISEMES } from '@/lib/viseme';
import { VisemeLegend } from './viseme-legend';

describe('VisemeLegend', () => {
  it('renders one row per viseme in the inventory', () => {
    render(<VisemeLegend />);
    VISEMES.forEach((viseme) => {
      expect(screen.getByRole('rowheader', { name: viseme })).toBeInTheDocument();
    });
  });

  it('shows the letters and a sound for a shared shape', () => {
    render(<VisemeLegend />);
    const row = screen.getByRole('rowheader', { name: 'BILABIAL' }).closest('tr');
    expect(row).toHaveTextContent('p');
    expect(row).toHaveTextContent('/b/');
  });
});
