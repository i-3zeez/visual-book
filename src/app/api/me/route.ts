import { NextResponse, type NextRequest } from "next/server";
import { deleteUserEntries, listUserEntries } from "@/lib/submissions";
import type { MyEntry } from "@/lib/submission-types";
import { userFromRequest } from "@/lib/auth-server";
import { requestHost } from "@/lib/request-host";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };
const unauthorized = () => NextResponse.json({ ok: false, message: "سجّل دخولك أولاً." }, { status: 401, headers: noStore });

/** مشاركات العضو ومراجعاته بكل حالاتها، لصفحة «حسابي» */
export async function GET(req: NextRequest) {
  const user = await userFromRequest(req.headers);
  if (!user) return unauthorized();
  try {
    const items: MyEntry[] = (await listUserEntries(user.id, requestHost(req.headers))).map((s) => ({
      id: s.id, kind: s.kind, status: s.status, createdAt: s.createdAt, title: s.title,
      text: s.text?.slice(0, 400), image: s.image, book: s.book, rating: s.rating,
    }));
    return NextResponse.json({ ok: true, items }, { headers: noStore });
  } catch (e) {
    console.error("[me] list failed", e);
    return NextResponse.json({ ok: false, items: [] }, { status: 500, headers: noStore });
  }
}

/** حذف مشاركة واحدة (?id=) أو كل مشاركات العضو عند حذف حسابه */
export async function DELETE(req: NextRequest) {
  const user = await userFromRequest(req.headers);
  if (!user) return unauthorized();
  const id = req.nextUrl.searchParams.get("id") ?? undefined;
  try {
    const removed = await deleteUserEntries(user.id, requestHost(req.headers), id);
    return NextResponse.json({ ok: true, removed }, { headers: noStore });
  } catch (e) {
    console.error("[me] delete failed", e);
    return NextResponse.json({ ok: false }, { status: 500, headers: noStore });
  }
}
