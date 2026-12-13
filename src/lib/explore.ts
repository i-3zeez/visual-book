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

/** قائمة «المعارف والعلوم» المنسدلة في الترويسة: الأقسام الخمسة بتسميات المالك وأوصافه (13 ديسمبر)، تطابق FIELDS في src/lib/sciences.ts */
export const SCIENCE_LINKS: readonly ExploreLink[] = [
  { href: "/sciences/philosophy", name: "الفلسفة والفِكر", description: "تأمّلاتٌ في الوجود والمعرفة والفِكر الإنساني." },
  { href: "/sciences/language", name: "علوم اللغة والدلالة", description: "استكشافُ اللغة وأسرار المعاني والرّموز." },
  { href: "/sciences/humanities", name: "العلوم الإنسانيّة والاجتماعيّة", description: "دراسةُ الإنسان والمجتمعات والثقافات." },
  { href: "/sciences/politics", name: "العلوم السياسيّة والاقتصاديّة", description: "دراسةُ الحُكم والسياسة والاقتصاد والعلاقات الدوليّة." },
  { href: "/sciences/natural", name: "العلوم الطبيعيّة والتطبيقيّة", description: "استكشافُ أسرار الطبيعة والحياة والكون." },
];

export const EXPLORE: readonly ExploreLink[] = [
  { href: "/network", name: "شبكة العلاقات الثقافية", description: "من أثّر في من، عبر العصور والفنون" },
  { href: "/map", name: "الخريطة الثقافية", description: "اختر بلداً وتعرّف على أعلامه" },
  { href: "/atlas", name: "الأطلس الزمني للثقافة", description: "مَن عاصر مَن في الأدب والفن" },
  { href: "/on-this-day", name: "في مثل هذا اليوم", description: "مواليد ورحيل وأحداث ثقافية في تاريخ اليوم" },
  { href: "/history", name: "التاريخ", description: "الفتوحات والمعارك والثورات وقيام الدول" },
  { href: "/cities", name: "مدن ومدنيّات", description: "مدن وحضارات صنعت التاريخ وأعلامها" },
];

/** وصف الموسيقى (نص المالك 12 ديسمبر): يظهر في القائمة وفي صفحة /music */
export const MUSIC_DESC = "غذاءُ الأرواح، ولُغةُ الطبيعة، في بحوثٍ دَقيقة وسِيَرِ أعلامِها.";
