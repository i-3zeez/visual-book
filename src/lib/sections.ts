/**
 * أقسام الموقع غير الرفوف (تظهر في القائمة العلوية بعد الرفوف كقوائم منسدلة، وفي التذييل).
 * لإضافة صفحة إلى قسم موجود أو قسم جديد: أضِفها هنا فقط.
 */
export interface SiteSection {
  id: string;
  /** اسم القائمة في الشريط العلوي */
  short: string;
  links: readonly { href: string; name: string; desc: string }[];
}

export const SECTIONS: readonly SiteSection[] = [
  {
    id: "people",
    short: "الأعلام",
    links: [
      { href: "/museum", name: "المتحف الأدبي", desc: "قاعات الأدباء والفلاسفة والرسّامين والموسيقيين" },
      { href: "/people", name: "سير ذاتية", desc: "سير الأدباء والفلاسفة والعلماء والفنانين" },
      { href: "/music", name: "الموسيقى", desc: "أعلام الموسيقى الكلاسيكية وأعمالهم" },
      { href: "/network", name: "شبكة العلاقات الثقافية", desc: "من أثّر في من، عبر العصور والفنون" },
    ],
  },
];
