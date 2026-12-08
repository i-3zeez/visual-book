import { NextResponse, type NextRequest } from "next/server";
import { clean, createSubmission, listSubmissions, newId, rateLimited } from "@/lib/submissions";
import { ANONYMOUS, LIMITS, type PublicReview, type Submission } from "@/lib/submission-types";
import { clientIp, requestHost } from "@/lib/request-host";
import { getBookSlugs } from "@/lib/books";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9-]{1,80}$/;
const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/**
 * مراجعات كتاب معيّن المعتمدة فقط، مع متوسّط التقييم وعددها.
 * GET /api/reviews?book=<slug>
 */
export async function GET(req: NextRequest) {
  const book = req.nextUrl.searchParams.get("book") ?? "";
  if (!SLUG_RE.test(book)) return fail("الكتاب غير معروف.");
  try {
    const items: PublicReview[] = (await listSubmissions("approved", requestHost(req.headers), "review", book)).map((s) => ({
      id: s.id, name: s.name, rating: s.rating ?? 0, text: s.text ?? "", publishedAt: s.reviewedAt ?? s.createdAt,
    }));
    const count = items.length;
    const average = count ? Math.round((items.reduce((n, r) => n + r.rating, 0) / count) * 10) / 10 : 0;
    return NextResponse.json({ ok: true, count, average, items }, {
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Netlify-CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (e) {
    console.error("[reviews] list failed", e);
    return NextResponse.json({ ok: false, count: 0, average: 0, items: [] }, { status: 500 });
  }
}

/** مراجعة جديدة: تُحفظ قيد المراجعة ولا تظهر حتى تُعتمد من /admin */
export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("تعذّرت قراءة النموذج. حاول مرة أخرى.");
  }

  // حقل المصيدة: يملؤه الروبوت ولا يراه الإنسان. نردّ بالنجاح دون حفظ شيء.
  if (clean(form.get("website"), 200)) return NextResponse.json({ ok: true });

  const book = clean(form.get("book"), 80);
  if (!SLUG_RE.test(book)) return fail("الكتاب غير معروف.");
  // التحقّق من وجود الكتاب المنشور؛ إن تعذّرت قراءة المحتوى في بيئة الدالّة نكتفي بشكل المعرّف
  const slugs = await getBookSlugs().catch(() => null);
  if (slugs?.length && !slugs.includes(book)) return fail("الكتاب غير معروف.");

  const rating = Number(form.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("اختر تقييمك من نجمة إلى خمس نجوم.");

  const text = clean(form.get("text"), LIMITS.review + 1, true);
  if (text.length < LIMITS.reviewMin) return fail("اكتب تعليقاً قصيراً على الأقل عن الكتاب.");
  if (text.length > LIMITS.review) return fail("التعليق أطول من الحدّ المسموح.");

  const host = requestHost(req.headers);
  const review: Submission = {
    id: newId(),
    kind: "review",
    status: "pending",
    createdAt: new Date().toISOString(),
    name: clean(form.get("name"), LIMITS.name) || ANONYMOUS,
    title: "",
    text,
    book,
    rating,
  };

  try {
    if (await rateLimited(clientIp(req.headers), LIMITS.perHour, host)) {
      return fail("وصلَنا منك عدد كبير من المشاركات في ساعة واحدة. عُد بعد قليل.", 429);
    }
    await createSubmission(review, null, host);
  } catch (e) {
    console.error("[reviews] save failed", e);
    return fail("تعذّر حفظ المراجعة الآن. حاول بعد قليل.", 500);
  }
  return NextResponse.json({ ok: true, id: review.id });
}
