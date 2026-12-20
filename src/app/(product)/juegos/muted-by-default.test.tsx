import { render, screen } from '@testing-library/react';
import { resetProgress } from '@/components/progress';
import { GAMES } from '@/lib/application/games';
import { GAME_SCREENS } from './[slug]/screens';

describe('sound in the games', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [],
        addEventListener: jest.fn(),
        cancel: jest.fn(),
        speak: jest.fn(),
      },
    });
  });

  beforeEach(() => resetProgress());

  it.each(GAMES.map(({ slug }) => slug).filter((slug) => slug !== 'habla-con-la-logopeda'))(
    '%s opens with sound off',
    (slug) => {
      const Screen = GAME_SCREENS[slug]!;
      render(<Screen />);
      expect(screen.getByRole('button', { name: 'Activar sonido' })).toBeInTheDocument();
    },
  );
});
