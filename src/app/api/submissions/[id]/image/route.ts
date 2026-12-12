import type { NextRequest } from "next/server";
import { getImage, getSubmission, isAdmin } from "@/lib/submissions";
import { requestHost } from "@/lib/request-host";
import { ownerFromRequest } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/** صورة رسمة: تُعرض للعموم بعد اعتمادها فقط، وللمشرف دائماً */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const host = requestHost(req.headers);
  const s = await getSubmission(id, host);
  const admin = isAdmin(req.headers.get("x-admin-key")) || (s?.status !== "approved" && await ownerFromRequest(req.headers));
  if (!s || !s.image || (s.status !== "approved" && !admin)) return new Response("Not found", { status: 404 });
  const data = await getImage(id, host);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": s.image.type,
      "Content-Length": String(data.byteLength),
      "Cache-Control": admin ? "private, no-store" : "public, max-age=3600, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
