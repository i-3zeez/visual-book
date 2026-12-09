/** أيقونات SVG خفيفة مرسومة يدوياً (بدون مكتبات خارجية). */
type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const PlayIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>);
export const PauseIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>);
/** في الواجهة العربية: "التالي" يشير لليسار */
export const NextIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M15 5l-7 7 7 7" /></svg>);
export const PrevIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M9 5l7 7-7 7" /></svg>);
export const CloseIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>);
export const SettingsIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>);
export const SunIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>);
export const MoonIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" /></svg>);
export const BookIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" /></svg>);
export const ImageIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><rect x="3.5" y="5" width="17" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 16l-5-4.5-8 7.5" /></svg>);
export const SoundIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M4 10v4h3.5L12 18V6L7.5 10z" /><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" /></svg>);
export const MusicIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></svg>);
export const MusicOffIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /><path d="M3.5 3.5l17 17" /></svg>);
export const MenuIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const ChevronDownIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M6 9.5l6 6 6-6" /></svg>);
export const SearchIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>);
export const UserIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.2-3.8 4.2-5.6 7.5-5.6s6.3 1.8 7.5 5.6" /></svg>);
export const HeartIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z" /></svg>);
