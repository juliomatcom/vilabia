export type IconProps = {
  readonly className?: string;
};

const base = 'h-5 w-5';

export const HomeIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 11.5 12 4l8 7.5M6 10v9h5v-5h2v5h5v-9"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const GamepadIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M7 8h10a4 4 0 0 1 4 4.2l.4 3.3a2 2 0 0 1-3.6 1.5L16 15H8l-1.8 2a2 2 0 0 1-3.6-1.5l.4-3.3A4 4 0 0 1 7 8Z"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <path
      d="M8.5 10.5v3M7 12h3M15.2 11h.01M17.4 13h.01"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);

export const ChartIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M5 19V10M12 19V5M19 19v-6"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);

export const HeartIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </svg>
);

export const CodeIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StethoscopeIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M6 4v5a4 4 0 0 0 8 0V4M10 13v2a4 4 0 0 0 8 0v-1"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
    <circle cx={18} cy={12} r={2} stroke="currentColor" strokeWidth={1.8} />
  </svg>
);

export const MoonIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </svg>
);

export const SunIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <circle cx={12} cy={12} r={4} stroke="currentColor" strokeWidth={1.8} />
    <path
      d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);

export const MenuIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 7h16M4 12h16M4 17h16"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);

export const CloseIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
  </svg>
);

export const MouthIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 11c2.5-2 5.5-3 8-3s5.5 1 8 3c-2 4-5 6-8 6s-6-2-8-6Z"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <path
      d="M7 10.5c3 1.4 7 1.4 10 0"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);

export const BulbIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M9 17h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.2 1 2v.5h6v-.5c0-.8.3-1.4 1-2A6 6 0 0 0 12 3Z"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MicIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <rect x={9} y={3} width={6} height={11} rx={3} stroke="currentColor" strokeWidth={1.8} />
    <path
      d="M6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </svg>
);

export const CheckIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M5 12.5 9.5 17 19 7"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PlayIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className ?? base} aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
);

export const PauseIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className ?? base} aria-hidden="true">
    <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
  </svg>
);

export const RefreshIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const CopyIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M9 9h10v12H9zM5 15V3h10v2"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SoundIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 9h3l4-3.5v13L7 15H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MuteIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 9h3l4-3.5v13L7 15H4zM16 9.5l4 5M20 9.5l-4 5"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const GitHubIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className ?? base} aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

export const ShareIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <circle cx={6} cy={12} r={2.5} stroke="currentColor" strokeWidth={1.8} />
    <circle cx={17.5} cy={6} r={2.5} stroke="currentColor" strokeWidth={1.8} />
    <circle cx={17.5} cy={18} r={2.5} stroke="currentColor" strokeWidth={1.8} />
    <path d="m8.2 10.8 7.1-3.6M8.2 13.2l7.1 3.6" stroke="currentColor" strokeWidth={1.8} />
  </svg>
);

export const LightbulbIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1 2.1h5c0-.9.3-1.6 1-2.1A6 6 0 0 0 12 3Z"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SparklesIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M12 3l1.4 4.2L18 8.5l-4.6 1.3L12 14l-1.4-4.2L6 8.5l4.6-1.3L12 3ZM18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2ZM5.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  </svg>
);

export const WarningIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M12 4 2.8 19.5h18.4L12 4ZM12 10v4.5M12 17h.01"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SendIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 12 20 4l-5 16-4-7zM11 13l9-9"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DownloadIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M12 4v11M7 10.5l5 5 5-5M5 20h14"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ChatIcon = ({ className }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" className={className ?? base} aria-hidden="true">
    <path
      d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
