"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { matchesQuery, normalize } from "@/lib/search";
import { SearchPill } from "./SearchPill";
import { weekIndex } from "@/lib/week";

export interface ArchiveItem {
  kind: "city" | "book";
  week: number;
  /** آخر أسبوع عُرض فيه (للمدينة التي بقيت أكثر من أسبوع) */
  last: number;
  title: string;
  sub: string;
  href: string;
  when: string;
  year: string;
  country?: string;
  continent?: string;
  media: ReactNode;
}

/**
 * «أرشيف مختارات مَرقوم»: كل ما عُرض في الأسابيع الماضية والحالي (لا يظهر ما لم يحِن أسبوعه بعد).
 * بحث بالاسم، وتصفية بالنوع والدولة والقارّة والسنة.
 */
export function WeeklyArchive({ items, buildWeek }: { items: ArchiveItem[]; buildWeek: number }) {
  const [now, setNow] = useState(buildWeek);
  useEffect(() => { setNow(weekIndex()); }, []);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [country, setCountry] = useState("");
  const [continent, setContinent] = useState("");
  const [year, setYear] = useState("");
  const shown = useMemo(() => items.filter((it) => it.week <= now).sort((a, b) => b.week - a.week || (a.kind === "city" ? -1 : 1)), [items, now]);
  const opts = (f: (it: ArchiveItem) => string | undefined) => [...new Set(shown.map(f).filter((x): x is string => !!x))].sort();
  const tokens = normalize(q.trim()).split(" ").filter(Boolean);
  const list = shown.filter((it) =>
    (!kind || it.kind === kind) && (!country || it.country === country) && (!continent || it.continent === continent) && (!year || it.year === year)
    && (!tokens.length || matchesQuery(normalize(`${it.title} ${it.sub} ${it.country ?? ""} ${it.continent ?? ""} ${it.year ?? ""}`), tokens)));
  const Select = ({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: [string, string][] }) => (
    <label className="wk-select"><span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">الكل</option>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
  return (
    <>
      <div className="wk-filters">
        <SearchPill inline value={q} onChange={setQ} placeholder="ابحث باسم المدينة أو الكتاب…" label="بحث في الأرشيف" count={list.length} />
        <Select label="النوع" value={kind} set={setKind} options={[["city", "مدن الأسبوع"], ["book", "كتب الأسبوع"]]} />
        <Select label="الدولة" value={country} set={setCountry} options={opts((it) => it.country).map((c) => [c, c])} />
        <Select label="القارّة" value={continent} set={setContinent} options={opts((it) => it.continent).map((c) => [c, c])} />
        <Select label="السنة" value={year} set={setYear} options={opts((it) => it.year).map((c) => [c, c])} />
      </div>
      {list.length ? (
        <ul className="wk-list">
          {list.map((it) => (
            <li key={`${it.kind}-${it.week}`} className={`wk-item wk-${it.kind}`}>
              <Link href={it.href} className="wk-media" tabIndex={-1} aria-hidden>{it.media}</Link>
              <div className="wk-text">
                <span className="wk-kind">{it.kind === "city" ? "مدينة الأسبوع" : "كتاب الأسبوع"}</span>
                <Link href={it.href} className="wk-title">{it.title}</Link>
                <span className="wk-sub">{it.sub}</span>
                <span className="wk-when">{it.when}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="wk-empty">لا توجد مختارات مطابقة.</p>}
    </>
  );
}
