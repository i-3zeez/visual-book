import { NextResponse, type NextRequest } from "next/server";
import {
  clean, createSubmission, listSubmissions, newId, rateLimited, sniffImage, toPublic,
} from "@/lib/submissions";
import { ANONYMOUS, LIMITS, isSubmissionKind, type Submission, type SubmissionKind } from "@/lib/submission-types";
import { clientIp, requestHost } from "@/lib/request-host";
import { cleanMoods } from "@/lib/moods";
import { userFromRequest } from "@/lib/auth-server";
import { memberBadges } from "@/lib/member-badges";

export const dynamic = "force-dynamic";

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** المشاركات المعتمدة فقط، للعرض على الرفوف */
export async function GET(req: NextRequest) {
  const k = req.nextUrl.searchParams.get("kind");
  const kind: SubmissionKind | undefined = isSubmissionKind(k) ? k : undefined;
  try {
    // مراجعات الكتب لها مسارها الخاص (/api/reviews) ولا تظهر على رفوف المشاركات
    const list = (await listSubmissions("approved", requestHost(req.headers), kind))
      .filter((s) => s.kind !== "review");
    // اسم صاحب المشاركة بلون شارته إن كان عضواً
    const badges = await memberBadges(list.map((s) => s.userId));
    const items = list.map((s) => toPublic(s, badges));
    return NextResponse.json({ items }, {
      headers: {
        // المتصفّح يسأل كل مرة، وشبكة Netlify تحفظ القائمة ٣٠ ثانية فقط
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Netlify-CDN-Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (e) {
    console.error("[submissions] list failed", e);
    return NextResponse.json({ items: [] }, { status: 500 });
  }
}

/** استقبال خاطرة أو قصيدة أو رسمة جديدة؛ تُحفظ قيد المراجعة */
export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("تعذّرت قراءة النموذج. حاول مرة أخرى.");
  }

  // حقل المصيدة: يملؤه الروبوت ولا يراه الإنسان. نردّ بالنجاح دون حفظ شيء.
  if (clean(form.get("website"), 200)) return NextResponse.json({ ok: true });

  const kind = form.get("kind");
  if (!isSubmissionKind(kind)) return fail("نوع المشاركة غير معروف.");
  if (form.get("consent") !== "yes") return fail("يلزم الإقرار بأن العمل من إبداعك وبالموافقة على نشره بعد المراجعة.");

  const host = requestHost(req.headers);
  const base: Submission = {
    id: newId(),
    kind,
    status: "pending",
    createdAt: new Date().toISOString(),
    name: clean(form.get("name"), LIMITS.name) || ANONYMOUS,
    title: clean(form.get("title"), LIMITS.title),
  };
  // النشر للأعضاء فقط (حين تكون الحسابات مفعّلة)
  const user = await userFromRequest(req.headers);
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && !user) return fail("سجّل دخولك أولاً لتنشر عملك.", 401);
  if (user) base.userId = user.id;
  const moods = cleanMoods(form.getAll("moods"));
  if (moods.length) base.moods = moods;

  let image: ArrayBuffer | null = null;
  if (kind === "reflection" || kind === "article" || kind === "poem") {
    const what = kind === "poem" ? "القصيدة" : kind === "article" ? "المقال" : "الخاطرة";
    const max = kind === "article" ? LIMITS.articleText : LIMITS.text;
    const text = clean(form.get("text"), max + 1, true);
    if (text.length < LIMITS.textMin) return fail(kind === "article" ? "المقال قصير جداً." : `${what} قصيرة جداً.`);
    if (text.length > max) return fail(`${what} أطول من الحدّ المسموح.`);
    base.text = text;
    if (kind === "poem") {
      base.style = clean(form.get("style"), LIMITS.style) || undefined;
      base.occasion = clean(form.get("occasion"), LIMITS.occasion) || undefined;
    }
  } else {
    const file = form.get("image");
    if (!(file instanceof Blob) || file.size === 0) return fail("اختر صورة الرسمة.");
    if (file.size > LIMITS.imageBytes) return fail("حجم الصورة كبير. جرّب صورة أصغر.", 413);
    image = await file.arrayBuffer();
    const type = sniffImage(new Uint8Array(image.slice(0, 16)));
    if (!type) return fail("الصيغة غير مدعومة. ارفع صورة JPG أو PNG أو WebP.", 415);
    const dim = (v: FormDataEntryValue | null) => Math.min(20000, Math.max(1, Math.round(Number(v) || 0)));
    base.image = { type, width: dim(form.get("width")), height: dim(form.get("height")), bytes: file.size };
    base.about = clean(form.get("about"), LIMITS.about, true) || undefined;
    base.style = clean(form.get("style"), LIMITS.style) || undefined;
    base.occasion = clean(form.get("occasion"), LIMITS.occasion) || undefined;
    base.date = clean(form.get("date"), LIMITS.date) || undefined;
  }

  try {
    if (await rateLimited(clientIp(req.headers), LIMITS.perHour, host)) {
      return fail("وصلَنا منك عدد كبير من المشاركات في ساعة واحدة. عُد بعد قليل.", 429);
    }
    await createSubmission(base, image, host);
  } catch (e) {
    console.error("[submissions] save failed", e);
    return fail("تعذّر حفظ المشاركة الآن. حاول بعد قليل.", 500);
  }
  return NextResponse.json({ ok: true, id: base.id });
}
