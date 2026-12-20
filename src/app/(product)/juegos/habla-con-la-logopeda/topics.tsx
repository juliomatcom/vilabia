import { TOPICS } from '@/lib/application/games/conversacion/session';

export const TopicSuggestions = ({
  fontSize,
  disabled,
  onPick,
}: {
  readonly fontSize: number;
  readonly disabled: boolean;
  readonly onPick: (topic: string) => void;
}) => (
  <div className="flex flex-col gap-2">
    <p style={{ fontSize }} className="font-semibold text-ink-soft">
      Elige un tema o escribe el tuyo
    </p>
    <div role="group" aria-label="Temas sugeridos" className="flex flex-wrap gap-2">
      {TOPICS.map((topic) => (
        <button
          key={topic}
          type="button"
          onClick={() => onPick(topic)}
          disabled={disabled}
          style={{ fontSize }}
          className="min-h-11 cursor-pointer rounded-full bg-surface px-4 py-2 font-bold text-ink shadow-sm ring-1 ring-edge hover:bg-panel focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {topic}
        </button>
      ))}
    </div>
  </div>
);
