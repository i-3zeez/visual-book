import Link from "next/link";
import { Flag } from "@/components/Flag";
import { commonsImage } from "@/lib/art";
import { historyHref, type HistoryEntry } from "@/lib/history-types";

/** بطاقات المداخل (حضارة، مدينة…) بصورة صغيرة يميناً */
export function EntryCards({ entries }: { entries: HistoryEntry[] }) {
  return (
    <div className="hx-city-grid">
      {entries.map((c) => (
        <Link key={`${c.section}/${c.slug}`} href={historyHref(c.section, c.slug)} className="hx-city-card pp-school" data-touch-fx>
          {c.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.image.src ?? commonsImage(c.image.commons!, 480)} alt="" loading="lazy" decoding="async" />
          ) : <span className="hx-card-mono" aria-hidden>{c.name.replace(/^ال/, "").charAt(0)}</span>}
          <div>
            <strong>{c.name}</strong>
            <span>{c.country && <Flag code={c.country} />} {c.period?.label ?? c.epithet}</span>
            <p>{c.summary}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
