import { getMoodPools } from "@/lib/mood-picks";
import { MOODS, isMoodId } from "@/lib/moods";

/**
 * اقتراحات شعور واحد بصيغة JSON، تُبنى ثابتة وقت البناء.
 * كانت كل الاقتراحات (نحو ٣ ميغابايت) تُضمَّن في الصفحة الرئيسية فتُثقل فتحها
 * والرجوع إليها؛ صارت تُجلب لشعورٍ واحد فقط حين يختاره الزائر.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return MOODS.map((m) => ({ mood: `${m.id}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ mood: string }> }) {
  const mood = (await params).mood.replace(/\.json$/, "");
  if (!isMoodId(mood)) return new Response("Not found", { status: 404 });
  return Response.json((await getMoodPools())[mood]);
}
