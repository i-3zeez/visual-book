"use client";

import { useMemo, useState } from "react";
import { FIELD_LABELS, type PersonField } from "@/lib/people-types";
import { PersonCard, type PersonCardData } from "./PersonCard";

const strip = (s: string) => s.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();

/** قائمة الأعلام مع تصفية بالمجال وبحث بالاسم وترتيب زمني أو أبجدي */
export function PeopleBrowser({ people, fields }: { people: PersonCardData[]; fields: PersonField[] }) {
  const [field, setField] = useState<PersonField | "all">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"time" | "abc">("time");
  const list = useMemo(() => {
    const nq = strip(q.trim());
    const out = people.filter((p) =>
      (field === "all" || p.fields.includes(field)) &&
      (!nq || strip(`${p.name} ${p.epithet ?? ""} ${p.roles.join(" ")} ${p.era ?? ""}`).includes(nq)),
    );
    return sort === "abc" ? [...out].sort((a, b) => a.name.localeCompare(b.name, "ar")) : out;
  }, [people, field, q, sort]);

  return (
    <div className="pp-browser">
      <div className="pp-toolbar">
        <div className="pp-chips" role="group" aria-label="المجال">
          <button type="button" className="pp-chip" aria-pressed={field === "all"} onClick={() => setField("all")}>
            الكل <small>{people.length}</small>
          </button>
          {fields.map((f) => (
            <button key={f} type="button" className="pp-chip" data-field={f} aria-pressed={field === f} onClick={() => setField(f)}>
              {FIELD_LABELS[f]} <small>{people.filter((p) => p.fields.includes(f)).length}</small>
            </button>
          ))}
        </div>
        <div className="pp-tools">
          <input type="search" className="pp-search" placeholder="ابحث باسم أو عصر…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث في الأعلام" />
          <div className="segmented" role="group" aria-label="الترتيب">
            <button type="button" aria-pressed={sort === "time"} onClick={() => setSort("time")}>زمنياً</button>
            <button type="button" aria-pressed={sort === "abc"} onClick={() => setSort("abc")}>أبجدياً</button>
          </div>
        </div>
      </div>
      {list.length ? (
        <div className="pp-grid">{list.map((p) => <PersonCard key={p.slug} p={p} />)}</div>
      ) : (
        <p className="pp-empty">لا أحد بهذا الاسم بعد.</p>
      )}
    </div>
  );
}
