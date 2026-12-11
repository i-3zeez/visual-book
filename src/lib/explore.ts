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

/** قائمة «العلوم» المنسدلة في الترويسة (src/lib/sciences.ts) */
export const SCIENCE_LINKS: readonly ExploreLink[] = [
  { href: "/sciences/astronomy", name: "الفَلَك", description: "النظام الشمسي والنجوم والمجرّات والكون" },
  { href: "/sciences/medicine", name: "الطِبّ", description: "التشريح والأمراض والعلاج والجراحة والوقاية" },
  { href: "/sciences/chemistry", name: "الكيمياء", description: "العناصر والتفاعلات بأمثلة محلولة" },
  { href: "/sciences/physics", name: "الفيزياء", description: "قوانين الطبيعة بأمثلة محلولة" },
  { href: "/sciences/biology", name: "الأَحياء", description: "الحيوان والنبات والخلية والوراثة والبيئة" },
  { href: "/sciences/earth", name: "عِلم الأَرض", description: "الصخور والزلازل والمحيطات والغلاف الجوي" },
  { href: "/sciences/psychology", name: "عِلم النَفس", description: "الإدراك والتعلّم والجماعة والنمو والعلاج" },
];

export const EXPLORE: readonly ExploreLink[] = [
  { href: "/network", name: "شبكة العلاقات الثقافية", description: "من أثّر في من، عبر العصور والفنون" },
  { href: "/map", name: "الخريطة الثقافية", description: "اختر بلداً وتعرّف على أعلامه" },
  { href: "/atlas", name: "الأطلس الزمني للثقافة", description: "مَن عاصر مَن في الأدب والفن" },
  { href: "/on-this-day", name: "في مثل هذا اليوم", description: "مواليد ورحيل وأحداث ثقافية في تاريخ اليوم" },
];
