/**
 * عصور شبكة العلاقات: تُقسَم الشبكة على ثلاث صفحات متقاربة الحجم (نحو ١٨٠ علَماً لكلٍّ)
 * فتخفّ الصفحة ويتّسع الرسم. يُنسب العلَم إلى عصره بسنة مولده (أو وفاته ناقص ٦٠ إن جُهل المولد).
 */
export interface NetworkEra { id: string; href: string; title: string; range: string; until: number }

export const NETWORK_ERAS: NetworkEra[] = [
  { id: "classical", href: "/network", title: "القدماء والعصر الوسيط", range: "حتى ١٧٠٠م", until: 1700 },
  { id: "enlightenment", href: "/network/enlightenment", title: "التنوير والرومانسية", range: "١٧٠٠–١٨٥٠م", until: 1850 },
  { id: "modern", href: "/network/modern", title: "العصر الحديث", range: "منذ ١٨٥٠م", until: Infinity },
];

export function eraIndexOf(p: { born?: { year: number }; died?: { year: number } }): number {
  const y = p.born?.year ?? (p.died ? p.died.year - 60 : 9999);
  const i = NETWORK_ERAS.findIndex((e) => y < e.until);
  return i < 0 ? NETWORK_ERAS.length - 1 : i;
}

export const networkHref = (p: { slug: string; born?: { year: number }; died?: { year: number } }) =>
  `${NETWORK_ERAS[eraIndexOf(p)].href}#${p.slug}`;
