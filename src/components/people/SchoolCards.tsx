import Link from "next/link";
import { commonsImage } from "@/lib/art";
import { schoolHref, type School } from "@/lib/people-types";

/** بطاقات المدارس (.pp-school): المتحف الثقافي وصفحة الفلسفة والفِكر */
export function SchoolCards({ schools }: { schools: School[] }) {
  return (
    <div className="pp-schools">
      {schools.map((s) => (
        <Link key={s.slug} href={schoolHref(s.slug)} className={s.image ? "pp-school pp-school-img" : "pp-school"}>
          {s.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={commonsImage(s.image.commons, 480)} alt="" loading="lazy" decoding="async" />
          )}
          <div>
            <strong>{s.name}</strong>
            <span>{s.period.label ?? `${s.period.from}${s.period.to ? `–${s.period.to}` : ""}`}</span>
            <p>{s.summary}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

/** مدارس علم الكلام: تُفصل عن المدارس الفلسفيّة ولا تُخلط بها */
export const isKalamSchool = (s: School) => s.tradition === "kalam";

/** مدارس الفلسفة: ما كان مجالها الأول الفلسفة، عدا مدارس علم الكلام */
export const isPhilosophySchool = (s: School) => s.fields[0] === "philosophy" && !isKalamSchool(s);
