import { getRadioTracks } from "@/lib/radio-tracks";

/** قائمة مقطوعات إذاعة مَرقوم: ملف JSON صغير ثابت يُبنى وقت البناء ولا يُطلب إلا عند تشغيل الإذاعة. الصوت نفسه من خارج الموقع */
export const dynamic = "force-static";

export async function GET() {
  return Response.json(await getRadioTracks());
}
