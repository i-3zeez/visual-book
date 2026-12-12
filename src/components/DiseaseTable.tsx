import Link from "next/link";
import { linkPeople } from "@/components/PeopleText";
import { SectionFilter } from "@/components/SectionFilter";
import type { PersonLinker } from "@/lib/person-links";
import { scienceHref, yearText, type ScienceEntry } from "@/lib/sciences";
import { arabicNumber } from "@/lib/text";

/** ترتيب تقريبي لسنوات الجدول النصية («منذ القدم»، «القرن 3 هـ»…) */
function rank(d: NonNullable<ScienceEntry["discovery"]>): number {
  if (d.year !== undefined) return d.year;
  const t = d.yearLabel ?? "";
  if (t.includes("القدم")) return -100000;
  const n = Number(t.match(/\d+/)?.[0] ?? NaN);
  if (Number.isNaN(n)) return 99999;
  if (t.includes("ق.م")) return t.includes("القرن") ? -n * 100 : -n;
  if (t.includes("القرن")) return t.includes("هـ") ? n * 97 + 522 : (n - 1) * 100 + (t.includes("أوائل") ? 0 : 50);
  return n;
}

/**
 * جدول مكتشفي الأمراض: اسم المرض (رابط لصفحته)، ومكتشفه أو أول من وصفه، وسنة ذلك.
 * يُكتب «غير معروف» حيث عُرف المرض منذ القدم بلا مكتشف محدّد. طلب أبو سعود 12 ديسمبر 2026.
 */
export function DiseaseTable({ entries, linker }: { entries: ScienceEntry[]; linker: PersonLinker | null }) {
  const rows = entries
    .filter((e) => e.discovery)
    .map((e) => ({ e, d: e.discovery!, r: rank(e.discovery!) }))
    .sort((a, b) => a.r - b.r || a.e.title.localeCompare(b.e.title, "ar"));
  if (!rows.length) return null;
  return (
    <section id="diseases-table" className="sc-kind sc-dt">
      <h3 className="sc-kind-title">جدول مكتشفي الأمراض</h3>
      <p className="sc-kind-desc">
        {arabicNumber(rows.length)} مرضاً مع مكتشف كل مرض أو أول من وصفه، وسنة ذلك، من الأقدم إلى الأحدث. اضغط اسم المرض لتفتح صفحته.
      </p>
      <SectionFilter section="diseases-table" item=".sc-dt-row" placeholder="ابحث عن مرض أو مكتشف…" />
      <div className="sc-dt-wrap">
        <table className="sc-dt-table">
          <thead>
            <tr><th scope="col">المرض</th><th scope="col">المكتشف</th><th scope="col">سنة الاكتشاف</th></tr>
          </thead>
          <tbody>
            {rows.map(({ e, d }) => {
              const seen = new Set<string>();
              return (
                <tr key={e.slug} className="sc-dt-row">
                  <th scope="row"><Link href={scienceHref(e)} className="sc-dt-name">{e.title}</Link></th>
                  <td>
                    {d.by ? <span className="sc-dt-by">{linkPeople(d.by, { linker, seen })}</span> : <span className="sc-dt-unknown">غير معروف</span>}
                    {d.note && <small className="sc-dt-note">{linkPeople(d.note, { linker, seen })}</small>}
                  </td>
                  <td className="sc-dt-year">{yearText(d)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
