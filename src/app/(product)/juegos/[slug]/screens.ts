import type { ComponentType } from 'react';
import { AdivinaScreen } from '../adivina-la-palabra/screen';

export const GAME_SCREENS: Record<string, ComponentType> = {
  'adivina-la-palabra': AdivinaScreen,
};
