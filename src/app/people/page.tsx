import { permanentRedirect } from "next/navigation";

/**
 * «سير ذاتية» دُمجت في «المتحف الثقافي»: فيه كل الأعلام مقسّمين على المجالس مع البحث.
 * الرابط القديم /people يحوّل إلى المتحف، وصفحات السير /people/[slug] باقية كما هي.
 */
export default function PeoplePage() {
  permanentRedirect("/museum");
}
