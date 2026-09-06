import { GearIcon } from './icons';

export const SettingsPill = () => (
  <button
    type="button"
    className="flex items-center gap-2 self-end rounded-full bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-sm"
  >
    <GearIcon />
    Ajustes
  </button>
);
