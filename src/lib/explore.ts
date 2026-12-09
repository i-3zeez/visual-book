/**
 * قائمة «استكشف» في الترويسة: أقسام الاكتشاف التي ليست رفوف قراءة
 * (الشبكة، الخريطة الثقافية، الأطلس الزمني، في مثل هذا اليوم). لإضافة قسم أضِف سطراً هنا فقط.
 */
export interface ExploreLink {
  href: string;
  name: string;
  description: string;
}

/** أقسام رئيسية تظهر مباشرة في القائمة العلوية بجوار الرفوف */
export const MAIN_SECTIONS: readonly { href: string; name: string; match: string[] }[] = [
  { href: "/music", name: "الموسيقى", match: ["/music"] },
];

/** أوّل القائمة العلوية قبل الرفوف: صفحتا التعريف ثم المتحف الثقافي */
export const INTRO_SECTIONS: readonly { href: string; name: string; match?: string[] }[] = [
  { href: "/about", name: "عن مَرقوم" },
  { href: "/founder", name: "كلمة المؤسّس" },
  { href: "/museum", name: "المتحف الثقافي", match: ["/museum", "/people", "/science", "/schools"] },
];

export const EXPLORE: readonly ExploreLink[] = [
  { href: "/network", name: "شبكة العلاقات الثقافية", description: "من أثّر في من، عبر العصور والفنون" },
  { href: "/map", name: "الخريطة الثقافية", description: "اختر بلداً وتعرّف على أعلامه" },
  { href: "/atlas", name: "الأطلس الزمني", description: "مَن عاصر مَن في الأدب والفن" },
  { href: "/on-this-day", name: "في مثل هذا اليوم", description: "مواليد ورحيل وأحداث ثقافية في تاريخ اليوم" },
];
