/**
 * صورة مشاركة الرابط (واتساب، تيليجرام، X…) = شعار مَرقوم في كل الصفحات (طلب المالك 16 ديسمبر).
 * الصورة من scripts/generate-og-image.mjs. أي صفحة تضع openGraph خاصًّا بها يجب أن تمرّر images: OG_IMAGES
 * لأن openGraph في الصفحة يحلّ محلّ ما في layout كاملاً.
 */
export const OG_IMAGES = [{ url: "/og.jpg", width: 1200, height: 630, alt: "مَرقوم — Marqom", type: "image/jpeg" }];
