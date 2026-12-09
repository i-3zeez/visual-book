import { NextResponse, type NextRequest } from "next/server";
import { clean, createSubmission, findUserReview, listSubmissions, moderate, newId, rateLimited } from "@/lib/submissions";
import { userFromRequest } from "@/lib/auth-server";
import { ANONYMOUS, LIMITS, type PublicReview, type Submission } from "@/lib/submission-types";
import { clientIp, requestHost } from "@/lib/request-host";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9-]{1,80}$/;
const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** مهلة لكل عملية تخزين: الأفضل أن يرى الزائر رسالة واضحة بسرعة من أن يعلق الزرّ على «يُرسَل…» */
const STORE_TIMEOUT_MS = 8000;
function withTimeout<T>(p: Promise<T>, stage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout: ${stage}`)), STORE_TIMEOUT_MS);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

/**
 * مراجعات كتاب معيّن المعتمدة فقط، مع متوسّط التقييم وعددها.
 * GET /api/reviews?book=<slug>
 */
export async function GET(req: NextRequest) {
  const book = req.nextUrl.searchParams.get("book") ?? "";
  if (!SLUG_RE.test(book)) return fail("الكتاب غير معروف.");
  try {
    const items: PublicReview[] = (await withTimeout(listSubmissions("approved", requestHost(req.headers), "review", book), "list")).map((s) => ({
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
  // لا نقرأ مجلد الكتب هنا: قراءته كانت تُدخل آلاف ملفات المحتوى في حزمة الدالّة فتبطئ إقلاعها على Netlify
  // حتى تنتهي المهلة. المراجعة تبقى قيد الاعتماد اليدوي في /admin، وشكل المعرّف يكفي.

  const rating = Number(form.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("اختر تقييمك من نجمة إلى خمس نجوم.");

  const text = clean(form.get("text"), LIMITS.review + 1, true);
  if (text.length < LIMITS.reviewMin) return fail("اكتب تعليقاً قصيراً على الأقل عن الكتاب.");
  if (text.length > LIMITS.review) return fail("التعليق أطول من الحدّ المسموح.");

  const host = requestHost(req.headers);
  // العضو المسجَّل له مراجعة واحدة لكل كتاب: الجديدة تحلّ محلّ السابقة وتعود للمراجعة
  const user = await userFromRequest(req.headers);
  const previous = user ? await withTimeout(findUserReview(user.id, book, host), "mine").catch(() => null) : null;
  const review: Submission = {
    id: previous?.id ?? newId(),
    kind: "review",
    status: "pending",
    createdAt: new Date().toISOString(),
    name: clean(form.get("name"), LIMITS.name) || ANONYMOUS,
    title: "",
    text,
    book,
    rating,
    ...(user ? { userId: user.id } : {}),
  };

  try {
    // حدّ المشاركات حماية إضافية فقط: إن تعثّر التخزين فيه لا نُسقط المراجعة بسببه
    const limited = await withTimeout(rateLimited(clientIp(req.headers), LIMITS.perHour, host), "rate").catch((e) => {
      console.error("[reviews] rate check failed", e);
      return false;
    });
    if (limited) {
      return fail("وصلَنا منك عدد كبير من المشاركات في ساعة واحدة. عُد بعد قليل.", 429);
    }
    if (previous) await withTimeout(moderate(previous.id, "delete", host), "replace");
    await withTimeout(createSubmission(review, null, host), "save");
  } catch (e) {
    console.error("[reviews] save failed", e);
    return fail("تعذّر حفظ المراجعة الآن. حاول بعد قليل.", 500);
  }
  return NextResponse.json({ ok: true, id: review.id, replaced: !!previous });
}
