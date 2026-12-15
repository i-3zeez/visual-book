import Link from "next/link";
import { countryName, flagSrc } from "../Flag";
import { personHref, type PersonField, type RelationView } from "@/lib/people-types";
import { monogram } from "./PersonCard";

interface Node { slug: string; name: string; field: PersonField; country?: string; portrait?: string }

/** شبكة علاقات علَم واحد: هو في المركز، ومن ارتبط بهم حوله، وكل اسم يُفتح */
export function EgoNetwork({ center, relations, people }: { center: Node; relations: RelationView[]; people: Map<string, Node> }) {
  const others = [...new Map(relations.map((r) => [r.person, r])).values()];
  if (!others.length) return null;
  const R = 150, C = 210;
  const pos = others.map((r, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / others.length;
    return { r, x: C + R * Math.cos(a), y: C + R * Math.sin(a), a };
  });
  return (
    <svg viewBox="0 0 420 420" className="pp-ego" role="img" aria-label={`شبكة علاقات ${center.name}`}>
      {pos.map(({ r, x, y }) => (
        <line key={`l-${r.person}`} x1={C} y1={C} x2={x} y2={y} className="pp-ego-edge" data-out={r.outgoing || undefined} />
      ))}
      <g className="pp-ego-center" data-field={center.field}>
        <circle cx={C} cy={C} r={44} />
        <text x={C} y={C} dy="0.35em">{center.name}</text>
      </g>
      {pos.map(({ r, x, y }) => {
        const p = people.get(r.person);
        if (!p) return null;
        return (
          <Link key={r.person} href={personHref(r.person)} className="pp-ego-node" data-field={p.field}>
            <title>{`${r.label}: ${p.name}`}</title>
            <circle cx={x} cy={y} r={30} />
            {p.portrait ? (
              <>
                <clipPath id={`ego-${r.person}`}><circle cx={x} cy={y} r={28.5} /></clipPath>
                <image href={p.portrait} x={x - 30} y={y - 30} width={60} height={60} preserveAspectRatio="xMidYMid slice" clipPath={`url(#ego-${r.person})`} className="pp-ego-img" />
                <circle cx={x} cy={y} r={30} className="pp-ego-ring" />
              </>
            ) : <text x={x} y={y} dy="0.35em" className="pp-ego-mono">{monogram(p.name)}</text>}
            <text x={x} y={y + 46} className="pp-ego-name">{p.name}</text>
            {flagSrc(p.country) && <image href={flagSrc(p.country)} x={x + 14} y={y - 32} width={18} height={13.5} className="pp-ego-flag"><title>{countryName(p.country)}</title></image>}
          </Link>
        );
      })}
    </svg>
  );
}
