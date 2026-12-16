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
export const MoreIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><circle cx="5" cy="12" r="1.9" fill="currentColor" /><circle cx="12" cy="12" r="1.9" fill="currentColor" /><circle cx="19" cy="12" r="1.9" fill="currentColor" /></svg>);
export const ChevronDownIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M6 9.5l6 6 6-6" /></svg>);
export const SearchIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></svg>);
export const UserIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.2-3.8 4.2-5.6 7.5-5.6s6.3 1.8 7.5 5.6" /></svg>);
export const HeartIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z" /></svg>);

/* شعارات الشبكات الاجتماعية (ممتلئة بلون النص لتتبع ألوان السمة) */
export const XLogoIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><path fill="currentColor" d="M17.6 3h3.07l-6.7 7.66L21.85 21h-6.17l-4.83-6.32L5.32 21H2.25l7.17-8.2L1.85 3h6.33l4.37 5.78L17.6 3zm-1.08 16.18h1.7L7.25 4.73H5.43l11.09 14.45z" /></svg>);
export const TelegramIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><path fill="currentColor" d="M20.7 3.9 2.95 10.75c-1.2.48-1.2 1.16-.22 1.46l4.56 1.42 1.75 5.4c.22.6.4.83.83.83.42 0 .6-.19.84-.42l2.07-2.01 4.3 3.18c.8.44 1.37.21 1.57-.74l2.85-13.42c.29-1.17-.45-1.7-1.3-1.55zM9.36 13.9l8.6-5.43c.43-.26.82-.12.5.17l-7.36 6.64-.29 3.06-1.45-4.44z" /></svg>);
export const WhatsAppIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" d="M12 3.4a8.6 8.6 0 0 0-7.4 13l-1.15 4.2 4.32-1.13A8.6 8.6 0 1 0 12 3.4z" /><path fill="currentColor" d="M9.05 7.6c-.18-.4-.37-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.67 2.66 4.12 3.63 2.04.8 2.45.64 2.9.6.44-.04 1.43-.58 1.63-1.15.2-.56.2-1.05.14-1.15-.06-.1-.22-.16-.46-.28l-1.54-.76c-.2-.08-.36-.12-.52.12l-.7.88c-.13.16-.26.18-.5.06-.24-.12-1-.37-1.92-1.18-.7-.63-1.18-1.4-1.32-1.64-.14-.24-.02-.37.1-.49l.36-.42c.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42l-.7-1.68z" /></svg>);
export const MailIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="M4 7l8 6 8-6" /></svg>);
/** فاصل لاصق (Sticky note) بزاوية مثنيّة */
export const StickyIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M5 4h14v10.5L14.5 19H5z" /><path d="M19 14.5h-4.5V19" /></svg>);
/** تراجع: سهم ملتفّ (يتّجه يميناً مع الكتابة العربية) */
export const UndoIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...base} {...p}><path d="M15 6l4 4-4 4" /><path d="M19 10H9.5a4.5 4.5 0 0 0 0 9H12" /></svg>);
/** علامة اقتباس */
export const QuoteIcon = (p: P) => (<svg viewBox="0 0 24 24" aria-hidden {...p}><path d="M10 7.5C7 8.3 5 10.6 5 13.6V17h4.6v-4.4H7.3c.1-1.7 1.2-2.9 3-3.4zM19 7.5c-3 .8-5 3.1-5 6.1V17h4.6v-4.4h-2.3c.1-1.7 1.2-2.9 3-3.4z" fill="currentColor" /></svg>);
