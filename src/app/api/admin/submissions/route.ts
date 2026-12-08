import { NextResponse, type NextRequest } from "next/server";
import { adminConfigured, isAdmin, listSubmissions, moderate, setMoods, type ModerationAction } from "@/lib/submissions";
import { cleanMoods } from "@/lib/moods";
import type { SubmissionStatus } from "@/lib/submission-types";
import { requestHost } from "@/lib/request-host";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

function guard(req: NextRequest) {
  if (!adminConfigured()) {
    return NextResponse.json(
      { ok: false, message: "لوحة المراجعة غير مفعّلة بعد: أضِف المتغيّر MARQOM_ADMIN_KEY في إعدادات Netlify ثم أعِد النشر." },
      { status: 503, headers: noStore },
    );
  }
  if (!isAdmin(req.headers.get("x-admin-key"))) {
    return NextResponse.json({ ok: false, message: "كلمة المرور غير صحيحة." }, { status: 401, headers: noStore });
  }
  return null;
}

export async function GET(req: NextRequest) {
  const denied = guard(req);
  if (denied) return denied;
  const s = req.nextUrl.searchParams.get("status");
  const status: SubmissionStatus = s === "approved" || s === "rejected" ? s : "pending";
  const items = await listSubmissions(status, requestHost(req.headers));
  return NextResponse.json({ ok: true, items }, { headers: noStore });
}

export async function POST(req: NextRequest) {
  const denied = guard(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { id?: string; action?: string; moods?: unknown } | null;
  if (body?.id && body.action === "moods") {
    const item = await setMoods(body.id, cleanMoods(Array.isArray(body.moods) ? body.moods : []), requestHost(req.headers));
    if (!item) return NextResponse.json({ ok: false, message: "المشاركة غير موجودة." }, { status: 404, headers: noStore });
    return NextResponse.json({ ok: true, item }, { headers: noStore });
  }
  const actions: ModerationAction[] = ["approve", "reject", "pending", "delete"];
  if (!body?.id || !actions.includes(body.action as ModerationAction)) {
    return NextResponse.json({ ok: false, message: "طلب غير صالح." }, { status: 400, headers: noStore });
  }
  const result = await moderate(body.id, body.action as ModerationAction, requestHost(req.headers));
  if (!result) return NextResponse.json({ ok: false, message: "المشاركة غير موجودة." }, { status: 404, headers: noStore });
  return NextResponse.json({ ok: true, item: result }, { headers: noStore });
}
