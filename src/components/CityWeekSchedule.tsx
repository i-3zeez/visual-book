import Link from "next/link";
import { cityReportHref, citySchedule, getAllCityReports, getCityPlan, isApproved, reportWeek } from "@/lib/city-of-week";
import { weekIndex, weekRangeLabel } from "@/lib/week";

/**
 * جدول «مدينة الأسبوع» في لوحة الإدارة: ما يُعرض الآن، والأسابيع القادمة (معتمد / مسودّة بانتظار الاعتماد / مقترح).
 * الجدول نفسه في content/city-of-week (يعدّله Claude بطلب أبو سعود)؛ الاعتماد ببطاقة في المحادثة.
 */
export async function CityWeekSchedule() {
  const now = weekIndex();
  const all = await getAllCityReports();
  const plan = await getCityPlan();
  const approved = all.filter(isApproved);
  const current = citySchedule(approved).find((s) => s.week <= now && now < s.until);
  const used = new Set(all.map((r) => r.city));
  const upcoming = all.filter((r) => reportWeek(r) > now).map((r) => ({ week: reportWeek(r), name: r.name, status: isApproved(r) ? "معتمد" : "مسودّة بانتظار اعتمادك", href: isApproved(r) ? cityReportHref(r.id) : null }));
  const nextIdeas = plan.filter((p) => !used.has(p.slug)).slice(0, 8);
  return (
    <section className="section adm-cities" aria-labelledby="adm-cities-h">
      <h2 id="adm-cities-h">جدول مدينة الأسبوع</h2>
      <p>يتبدّل العرض تلقائياً كل أحد ٠٠:٠٠ بتوقيت الرياض. لا يظهر تقرير إلا بعد اعتمادك، وإن لم تُعتمد مدينة جديدة تبقى الحالية.</p>
      <ul className="adm-list">
        <li><b>الآن:</b> {current ? <Link href={cityReportHref(current.report.id)}>{current.report.name}</Link> : "لا مدينة معتمدة بعد (البطاقة مخفية)"}</li>
        {upcoming.map((u) => (
          <li key={u.week}>{weekRangeLabel(u.week)}: {u.href ? <Link href={u.href}>{u.name}</Link> : u.name} — {u.status}</li>
        ))}
      </ul>
      <p><b>المقترح بعدها:</b> {nextIdeas.map((p) => p.name).join("، ")}</p>
    </section>
  );
}
