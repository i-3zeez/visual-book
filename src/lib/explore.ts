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
  { href: "/map", name: "الخريطة الثقافية", description: "اختر بلداً وتعرّف على أعلامه" },
  { href: "/atlas", name: "الأطلس الزمني", description: "مَن عاصر مَن في الأدب والفن" },
  { href: "/on-this-day", name: "في مثل هذا اليوم", description: "مواليد ورحيل وأحداث ثقافية في تاريخ اليوم" },
];
