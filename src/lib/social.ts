/**
 * حسابات مَرقوم في الشبكات الاجتماعية (قسم «تواصل معنا» فوق التذييل).
 * ضع الرابط الكامل لكل حساب. ما دام الرابط فارغاً تفتح الأيقونة صفحة «تواصل معنا».
 */
export type SocialKey = "x" | "telegram" | "whatsapp";

export const SOCIAL: { key: SocialKey; label: string; href: string }[] = [
  { key: "x", label: "إكس (X)", href: "" },
  { key: "telegram", label: "تيليجرام", href: "" },
  { key: "whatsapp", label: "واتساب", href: "" },
];
