/**
 * حسابات مَرقوم في الشبكات الاجتماعية (قسم «تواصل معنا» فوق التذييل).
 * ضع الرابط الكامل لكل حساب. ما دام الرابط فارغاً تفتح الأيقونة صفحة «تواصل معنا».
 */
export type SocialKey = "email" | "x" | "telegram" | "whatsapp";

export const SOCIAL: { key: SocialKey; label: string; href: string }[] = [
  { key: "email", label: "البريد: info@marqom.net", href: "mailto:info@marqom.net" },
  { key: "x", label: "إكس (X)", href: "https://x.com/_Marqom" },
  { key: "telegram", label: "تيليجرام", href: "https://t.me/+966504575952" },
  { key: "whatsapp", label: "واتساب", href: "https://wa.me/966504575952" },
];
