import Link from "next/link";
import { linkPeople } from "@/components/PeopleText";
import { SectionFilter } from "@/components/SectionFilter";
import type { PersonLinker } from "@/lib/person-links";
import { scienceHref, yearText, type ScienceEntry } from "@/lib/sciences";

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
 * «أنواع الأمراض» (حلّ محلّ بطاقات الأمراض، طلب أبو سعود 12 ديسمبر): اسم المرض (رابط لصفحته)، ومكتشفه أو أول من وصفه، وسنة ذلك.
 * يُكتب «غير معروف» حيث عُرف المرض منذ القدم بلا مكتشف محدّد. طلب أبو سعود 12 ديسمبر 2026.
 */
export function DiseaseTable({ entries, linker, title = "أنواع الأمراض" }: { entries: ScienceEntry[]; linker: PersonLinker | null; title?: string }) {
  const rows = entries
    .map((e) => {
      // أي مرض بلا بيانات اكتشاف يظهر أيضاً بسنته في البطاقة ومكتشف «غير معروف»
      const d = e.discovery ?? { year: e.year, yearLabel: e.yearLabel };
      return { e, d, r: rank(d) };
    })
    .sort((a, b) => a.r - b.r || a.e.title.localeCompare(b.e.title, "ar"));
  if (!rows.length) return null;
  return (
    <section id="diseases" className="sc-kind sc-dt">
      <h3 className="sc-kind-title">{title}</h3>
      <SectionFilter section="diseases" item=".sc-dt-row" placeholder="ابحث عن مرض أو مكتشف…" />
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
