import { exaggerate, SHAPES } from '@/lib/domain/mouth';
import { MouthDrawing } from './mouth-tile';

const DIFFICULTIES = [
  { value: -5, label: 'Fácil', color: '#8fd9a0', opening: 1.3 },
  { value: 0, label: 'Media', color: '#ffd97a', opening: 0.75 },
  { value: 5, label: 'Difícil', color: '#ffb59c', opening: 0.3 },
] as const;

const DifficultyTiles = ({
  value,
  onChange,
}: {
  readonly value: number;
  readonly onChange: (value: number) => void;
}) => (
  <div role="group" aria-label="Dificultad" className="flex flex-col gap-2">
    <span className="text-xs font-bold tracking-wide">DIFICULTAD:</span>
    <div className="grid grid-cols-3 gap-2">
      {DIFFICULTIES.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={option.value === value}
          style={{ backgroundColor: option.color }}
          className={`flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-sm font-bold text-[#0e2a36] shadow-sm transition motion-safe:hover:-translate-y-0.5 ${
            option.value === value ? 'ring-4 ring-ink motion-safe:-rotate-2' : ''
          }`}
        >
          <MouthDrawing shape={exaggerate(SHAPES.a, option.opening)} />
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

export const SettingsPanel = ({
  genero,
  velocidad,
  onVelocidadChange,
  dificultad,
  onDificultadChange,
}: {
  readonly genero: string;
  readonly velocidad: number;
  readonly onVelocidadChange: (value: number) => void;
  readonly dificultad?: number;
  readonly onDificultadChange?: (value: number) => void;
}) => (
  <aside className="w-full shrink-0 overflow-hidden rounded-2xl border border-edge bg-panel shadow-lg lg:mt-6 lg:w-56">
    <header className="bg-edge px-5 py-3 text-sm font-bold tracking-wide text-ink">
      CUSTOMIZAR MODELO
    </header>
    <div className="flex flex-col gap-4 p-5 text-sm text-ink">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-bold tracking-wide">GÉNERO</span>
        <select
          value={genero}
          disabled
          className="rounded-lg border border-edge bg-surface px-3 py-2 uppercase opacity-60"
        >
          <option value="mujer">Mujer</option>
        </select>
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex justify-between text-xs font-bold tracking-wide">
          <span>VELOCIDAD:</span>
          <span className="tabular-nums text-brand">x{velocidad.toFixed(2)}</span>
        </span>
        <input
          aria-label="Velocidad"
          type="range"
          min={0.5}
          max={2}
          step={0.05}
          value={velocidad}
          onChange={(event) => onVelocidadChange(Number(event.target.value))}
          className="accent-brand"
        />
        <span className="text-xs text-ink-soft">x0.5 (Lenta) -- x1.0 -- x2.0 (Rápida)</span>
      </label>

      {dificultad !== undefined && onDificultadChange !== undefined && (
        <DifficultyTiles value={dificultad} onChange={onDificultadChange} />
      )}
    </div>
  </aside>
);
