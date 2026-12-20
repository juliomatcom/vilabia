export const TherapistBubble = ({
  line,
  visible,
  fontSize,
  onHint,
  hintDisabled,
}: {
  readonly line: string;
  readonly visible: boolean;
  readonly fontSize: number;
  readonly onHint: () => void;
  readonly hintDisabled: boolean;
}) => (
  <div className="flex justify-start">
    <div
      style={{ fontSize }}
      className="max-w-[85%] rounded-3xl rounded-bl-md bg-surface px-4 py-3 text-ink shadow-sm ring-1 ring-brand/50"
    >
      {visible ? (
        <p className="break-words">{line}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-ink-soft">Lee mis labios</span>
          <button
            type="button"
            onClick={onHint}
            disabled={hintDisabled}
            style={{ fontSize: '0.8em' }}
            className="min-h-11 min-w-11 cursor-pointer rounded-full bg-tile px-4 py-2 font-bold text-ink shadow-sm hover:brightness-95 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            Pista
          </button>
        </div>
      )}
    </div>
  </div>
);

export const LearnerBubble = ({
  text,
  fontSize,
}: {
  readonly text: string;
  readonly fontSize: number;
}) => (
  <div className="flex justify-end">
    <div
      style={{ fontSize }}
      className="max-w-[85%] rounded-3xl rounded-br-md bg-card-2 px-4 py-3 font-medium text-ink shadow-sm"
    >
      <p className="break-words">{text}</p>
    </div>
  </div>
);
