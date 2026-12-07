import { getDay } from "@/lib/on-this-day";
import { ALL_DAY_KEYS, isDayKey } from "@/lib/on-this-day-types";

/** بيانات يوم واحد بصيغة JSON، تُبنى ثابتة لكل أيام السنة (لمختارات الصفحة الرئيسية) */
export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_DAY_KEYS.map((day) => ({ day: `${day}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ day: string }> }) {
  const day = (await params).day.replace(/\.json$/, "");
  if (!isDayKey(day)) return new Response("Not found", { status: 404 });
  return Response.json(getDay(day));
}
