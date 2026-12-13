import Link from "next/link";
import { Flag } from "@/components/Flag";
import { linkPeople } from "@/components/PeopleText";
import type { PersonLinker } from "@/lib/person-links";
import { eraOf, historyHref, KIND_LABEL, type HistoryEvent } from "@/lib/history-types";

/** حدث واحد في الخطّ الزمني: التاريخ، النوع، العنوان، النص، وروابطه (المدينة، الأعلام، الخريطة، اليوم) */
export function HistoryItem({ e, linker, self, compact }: { e: HistoryEvent; linker: PersonLinker | null; self?: string; compact?: boolean }) {
  const named = new Set(e.people.map((p) => p.slug));
  return (
    <li className="hx-item" id={`e-${e.id}`} data-kind={e.kind} data-era={eraOf(e.year)}>
      <div className="hx-when">
        <span className="hx-date">{e.dateLabel}</span>
        <span className="hx-kind" data-kind={e.kind}>{KIND_LABEL[e.kind]}</span>
      </div>
      <div className="hx-what">
        <h3>{e.title}</h3>
        {e.text && !compact && <p>{linkPeople(e.text, { linker, self, seen: new Set(named) })}</p>}
        <div className="hx-links">
          {e.city && <Link href={historyHref("cities", e.city.slug)} className="hx-link">{e.city.name}</Link>}
          {e.people.filter((p) => p.slug !== self).map((p) => <Link key={p.slug} href={`/people/${p.slug}`} className="hx-link">{p.name}</Link>)}
          <Link href={`/map?c=${e.region}`} className="hx-link hx-link-map"><Flag code={e.region} /> {e.regionName}</Link>
          {e.day && <Link href={`/on-this-day/${e.day}`} className="hx-link hx-link-day">في مثل هذا اليوم</Link>}
          {compact && <Link href={`/history#e-${e.id}`} className="hx-link">في قسم التاريخ</Link>}
        </div>
      </div>
    </li>
  );
}

export function HistoryList({ events, linker, self, compact }: { events: HistoryEvent[]; linker: PersonLinker | null; self?: string; compact?: boolean }) {
  return <ol className="hx-list">{events.map((e) => <HistoryItem key={e.id} e={e} linker={linker} self={self} compact={compact} />)}</ol>;
}
