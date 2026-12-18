import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";

/**
 * صورة مشاركة الرابط (واتساب، تيليجرام، X…) العامة = شعار مَرقوم (scripts/generate-og-image.mjs).
 * أي صفحة تضع openGraph خاصًّا بها يجب أن تمرّر images (OG_IMAGES أو صورتها) لأن openGraph في الصفحة يحلّ محلّ ما في layout كاملاً.
 * لذلك تستعمل الصفحات shareMeta() بدل كتابة openGraph يدوياً.
 */
export const OG_IMAGES = [{ url: "/og.jpg", width: 1200, height: 630, alt: "مَرقوم — Marqom", type: "image/jpeg" }];

/**
 * صورة خاصة لكل صفحة (غلاف الكتاب، صورة العَلَم، اللوحة…) بدل الشعار (طلب المالك 18 ديسمبر).
 * false = الشعار في كل الصفحات كما كان (قراره 16 ديسمبر)؛ العنوان والوصف يبقيان خاصّين بالصفحة في الحالتين.
 */
export const PAGE_SHARE_IMAGES = true;

type ShareImage = { url: string; width?: number; height?: number; alt?: string };

interface ShareInput {
  title: string;
  description?: string;
  /** صورة الصفحة: رابط كامل (كومنز) أو مسار محلّي jpg/png. صور SVG لا تعرضها تطبيقات المحادثة فتُتجاهل. */
  image?: string | ShareImage | null;
  imageAlt?: string;
  type?: "website" | "article" | "book" | "profile";
  /** مسار الصفحة لرابط og:url (الرابط المعتمد canonical وhreflang يضبطهما خيط الإنجليزي، لا هنا) */
  path?: string;
}

/** openGraph وtwitter لصفحة بعنوانها ووصفها وصورتها؛ تُدمج مع title/description في metadata الصفحة */
export function shareMeta({ title, description, image, imageAlt, type = "website", path: url }: ShareInput): Pick<Metadata, "openGraph" | "twitter"> {
  const img = typeof image === "string" ? { url: image } : image ?? undefined;
  const usable = PAGE_SHARE_IMAGES && img?.url && !/\.svg(\?|$)/i.test(img.url);
  const images = usable ? [{ ...img, alt: img!.alt ?? imageAlt ?? title }] : OG_IMAGES;
  const desc = description ? clip(description, 200) : undefined;
  return {
    openGraph: { title, description: desc, images, type, siteName: "مَرقوم", locale: "ar_SA", ...(url ? { url } : {}) },
    twitter: { card: "summary_large_image", title, description: desc, images },
  };
}

/** بطاقة مشاركة الكتاب المولّدة (scripts/generate-og-books.mjs) إن وُجدت */
export function bookShareImage(slug: string): ShareImage | undefined {
  const rel = `/og/books/${slug}.jpg`;
  return fs.existsSync(path.join(process.cwd(), "public", rel)) ? { url: rel, width: 1200, height: 630 } : undefined;
}

function clip(s: string, n: number) {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t;
}
