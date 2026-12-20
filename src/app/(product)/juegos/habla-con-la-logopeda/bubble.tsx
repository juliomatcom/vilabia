import { ChatIcon, LightbulbIcon } from '@/components/icons';

const ICON = 'h-[1.2em] w-[1.2em] shrink-0';
const ACTION =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 py-2 font-bold text-ink shadow-sm hover:brightness-95 focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50';

export const TherapistBubble = ({
  line,
  visible,
  fontSize,
  onEasier,
  onHint,
  disabled,
}: {
  readonly line: string;
  readonly visible: boolean;
  readonly fontSize: number;
  /** Present only on the line the learner can still answer. */
  readonly onEasier?: () => void;
  readonly onHint: () => void;
  readonly disabled: boolean;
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
          {onEasier !== undefined && (
            <button
              type="button"
              onClick={onEasier}
              disabled={disabled}
              style={{ fontSize: '0.8em' }}
              className={`${ACTION} bg-card-3`}
            >
              <ChatIcon className={ICON} />
              Más fácil
            </button>
          )}
          <button
            type="button"
            onClick={onHint}
            disabled={disabled}
            style={{ fontSize: '0.8em' }}
            className={`${ACTION} bg-tile`}
          >
            <LightbulbIcon className={ICON} />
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
