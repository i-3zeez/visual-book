/**
 * قائمة «استكشف» في الترويسة: أقسام الاكتشاف التي ليست رفوف قراءة
 * (الخريطة الثقافية، الأطلس الزمني، وغيرها). لإضافة قسم أضِف سطراً هنا فقط.
 */
export interface ExploreLink {
  href: string;
  name: string;
  description: string;
}

export const EXPLORE: readonly ExploreLink[] = [
  { href: "/museum", name: "المتحف الثقافي", description: "مجالس الأدباء والفلاسفة والرسّامين والموسيقيين" },
  { href: "/people", name: "سير ذاتية", description: "سير الأدباء والفلاسفة والعلماء والفنانين" },
  { href: "/music", name: "الموسيقى", description: "أعلام الموسيقى الكلاسيكية وأعمالهم" },
  { href: "/science", name: "العلماء والمخترعون", description: "من ابن الهيثم إلى أينشتاين: متى ظهروا ومن أثّر في من" },
  { href: "/network", name: "شبكة العلاقات الثقافية", description: "من أثّر في من، عبر العصور والفنون" },
  { href: "/map", name: "الخريطة الثقافية", description: "اختر بلداً وتعرّف على أعلامه" },
  { href: "/atlas", name: "الأطلس الزمني", description: "مَن عاصر مَن في الأدب والفن" },
  { href: "/on-this-day", name: "في مثل هذا اليوم", description: "مواليد ورحيل وأحداث ثقافية في تاريخ اليوم" },
];
