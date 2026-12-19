const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const SearchIcon = (p) => <svg {...base} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
export const SunIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></svg>
export const MoonIcon = (p) => <svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
export const MenuIcon = (p) => <svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h10" /></svg>
export const CloseIcon = (p) => <svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
export const TickIcon = (p) => <svg {...base} strokeWidth={2.4} {...p}><path d="m5 12.5 4.5 4.5L19 7" /></svg>
export const CrossIcon = (p) => <svg {...base} strokeWidth={2.4} {...p}><path d="M7 7l10 10M17 7 7 17" /></svg>
export const ChevronIcon = (p) => <svg {...base} {...p}><path d="m9 6 6 6-6 6" /></svg>
export const HomeIcon = (p) => <svg {...base} {...p}><path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z" /></svg>
export const BookIcon = (p) => <svg {...base} {...p}><path d="M5 4.5h9.5A3.5 3.5 0 0 1 18 8v11.5H8.5A3.5 3.5 0 0 1 5 16Z" /><path d="M5 16a3 3 0 0 1 3-3h10" /></svg>
export const ListIcon = (p) => <svg {...base} {...p}><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="m3.5 6.5 1.2 1.2L7 5.4M3.5 12l1.2 1.2L7 10.9M3.5 17.5l1.2 1.2L7 16.4" /></svg>
export const PaperIcon = (p) => <svg {...base} {...p}><path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20Z" /><path d="M14 3.5V8h4M9 12h6M9 15.5h6" /></svg>
export const PenIcon = (p) => <svg {...base} {...p}><path d="m14.5 5.5 4 4L9 19H5v-4Z" /><path d="m12.5 7.5 4 4" /></svg>
export const TargetIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>
export const GamepadIcon = (p) => <svg {...base} {...p}><path d="M7.5 8h9a4.5 4.5 0 0 1 4.4 5.4l-.7 3.4a2 2 0 0 1-3.4 1L14.5 15.5h-5L7.2 17.8a2 2 0 0 1-3.4-1l-.7-3.4A4.5 4.5 0 0 1 7.5 8Z" /><path d="M8 11v3M6.5 12.5h3" /><circle cx="15.5" cy="11.5" r=".6" fill="currentColor" /><circle cx="17" cy="13.5" r=".6" fill="currentColor" /></svg>
export const FlameIcon = (p) => <svg {...base} {...p}><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.2 2.2-5.1 3.6-7.4.3 1.8 1.1 2.9 2.2 3.4.1-3 1.4-5.6 3.6-7.4-.2 2.6.7 4.6 2.2 6.6 1.1 1.4 1.4 2.8 1.4 4.6 0 3.6-2.6 6.3-6.5 6.3Z" /><path d="M12 21c-1.8 0-3-1.2-3-2.9 0-1.6 1.4-2.6 2.2-4 .7 1 1.3 1.4 2 1.6.9.9 1.8 1.6 1.8 2.6 0 1.6-1.3 2.7-3 2.7Z" /></svg>
export const BoltIcon = (p) => <svg {...base} {...p}><path d="M13.5 3 5 13.5h6L10 21l9-11h-6.2Z" /></svg>
export const CardsIcon = (p) => <svg {...base} {...p}><rect x="3.5" y="7" width="11" height="13" rx="1.6" /><path d="M8 4.5h10.5a2 2 0 0 1 2 2V16" /></svg>
export const PuzzleIcon = (p) => <svg {...base} {...p}><path d="M5 8h3.2a1.9 1.9 0 1 1 3.6 0H15v3.2a1.9 1.9 0 1 1 0 3.6V18h-3.2a1.9 1.9 0 1 0-3.6 0H5v-3.2a1.9 1.9 0 1 0 0-3.6Z" /></svg>
export const TimerIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V10M10 3.5h4M18 7l1.3-1.3" /></svg>
export const PlayIcon = (p) => <svg {...base} {...p}><path d="M8 5.5v13l10-6.5Z" fill="currentColor" stroke="none" /></svg>
export const PauseIcon = (p) => <svg {...base} {...p}><path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth="2.6" /></svg>
export const ResetIcon = (p) => <svg {...base} {...p}><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" /><path d="M4.5 4.5V9H9" /></svg>
export const StarIcon = (p) => <svg {...base} {...p}><path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6Z" /></svg>
export const SparkIcon = (p) => <svg {...base} {...p}><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M18 6l-2.6 2.6M8.6 15.4 6 18" /></svg>
export const PlugIcon = (p) => <svg {...base} {...p}><path d="M9 3.5v4M15 3.5v4M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0ZM12 16v4.5" /></svg>
export const ServerIcon = (p) => <svg {...base} {...p}><rect x="4" y="4.5" width="16" height="6" rx="1.4" /><rect x="4" y="13.5" width="16" height="6" rx="1.4" /><path d="M7.5 7.5h.01M7.5 16.5h.01" strokeWidth="2.6" /></svg>
export const LockIcon = (p) => <svg {...base} {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="1.6" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" /></svg>
export const SendIcon = (p) => <svg {...base} {...p}><path d="M20.5 3.5 10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4Z" /></svg>
export const RemoteIcon = (p) => <svg {...base} {...p}><rect x="3" y="5" width="7.5" height="6" rx="1" /><rect x="13.5" y="13" width="7.5" height="6" rx="1" /><path d="M10.5 8H14a3 3 0 0 1 3 3v2M13.5 16H10a3 3 0 0 1-3-3v-2" /></svg>
export const FlagIcon = (p) => <svg {...base} {...p}><path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11" /></svg>
export const TrophyIcon = (p) => <svg {...base} {...p}><path d="M8 4.5h8v5a4 4 0 0 1-8 0ZM8 6.5H4.5a3.5 3.5 0 0 0 3.6 3.5M16 6.5h3.5a3.5 3.5 0 0 1-3.6 3.5M12 13.5v3.5M8.5 20h7M9.5 17h5" /></svg>
export const MoreIcon = (p) => <svg {...base} {...p}><circle cx="5.5" cy="12" r="1.2" fill="currentColor" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /><circle cx="18.5" cy="12" r="1.2" fill="currentColor" /></svg>
export const ShieldIcon = (p) => <svg {...base} {...p}><path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6Z" /><path d="m9 12 2.2 2.2L15.5 10" /></svg>
export const ExamIcon = (p) => <svg {...base} {...p}><path d="M9 4.5H6.5a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1H15" /><rect x="9" y="3" width="6" height="3" rx="1" /><path d="M8.5 11h7M8.5 14.5h4" /><circle cx="15.5" cy="17" r="2.2" /><path d="M15.5 16v1.1l.7.5" /></svg>
export const ClockIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></svg>
export const CodeIcon = (p) => <svg {...base} {...p}><path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" /></svg>
export const EyeIcon = (p) => <svg {...base} {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></svg>
