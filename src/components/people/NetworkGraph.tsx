"use client";

import { Flag } from "@/components/Flag";
import "@/app/people.css";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FIELD_LABELS, personHref, relationLabel, type PersonField, type RelationType } from "@/lib/people-types";

export interface NetNode { id: string; name: string; country?: string; field: PersonField; span: string; x: number; y: number }
export interface NetEdge { from: string; to: string; type: RelationType; note: string; source: { name: string; url?: string } }

/**
 * شبكة العلاقات الثقافية كاملة: التمرير على اسم يضيء علاقاته، والضغط يفتح لوحة
 * بعلاقاته موثّقة بمصادرها، ومنها إلى سيرته.
 */
export function NetworkGraph({ nodes, edges, fields }: { nodes: NetNode[]; edges: NetEdge[]; fields: PersonField[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [field, setField] = useState<PersonField | "all">("all");
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  // /network#<slug> يفتح الشبكة على علَم محدّد
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (byId.has(id)) setSel(id); // eslint-disable-line react-hooks/set-state-in-effect
  }, [byId]);
  const focus = hover ?? sel;
  const neighbors = useMemo(() => {
    if (!focus) return null;
    const s = new Set([focus]);
    for (const e of edges) { if (e.from === focus) s.add(e.to); if (e.to === focus) s.add(e.from); }
    return s;
  }, [focus, edges]);
  const visible = (n: NetNode) => field === "all" || n.field === field;
  const selNode = sel ? byId.get(sel) : null;
  const selEdges = sel ? edges.filter((e) => e.from === sel || e.to === sel) : [];

  return (
    <div className="nw">
      <div className="pp-chips" role="group" aria-label="المجال">
        <button type="button" className="pp-chip" aria-pressed={field === "all"} onClick={() => setField("all")}>الكل</button>
        {fields.map((f) => (
          <button key={f} type="button" className="pp-chip" data-field={f} aria-pressed={field === f} onClick={() => setField(f)}>{FIELD_LABELS[f]}</button>
        ))}
      </div>
      <div className="nw-stage" data-focus={focus ? "" : undefined}>
        <svg viewBox="0 0 1000 1000" className="nw-svg" role="img" aria-label="شبكة العلاقات بين المبدعين">
          <defs>
            <marker id="nw-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className="nw-arrow" />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const a = byId.get(e.from), b = byId.get(e.to);
            if (!a || !b) return null;
            const on = neighbors ? neighbors.has(e.from) && neighbors.has(e.to) && (e.from === focus || e.to === focus) : true;
            const dim = (!visible(a) && !visible(b)) || (neighbors && !on);
            // منحنى خفيف كي لا تتطابق الخطوط المتعاكسة
            const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.12, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.12;
            const d = Math.hypot(b.x - mx, b.y - my) || 1;
            const ex = b.x - ((b.x - mx) / d) * 20, ey = b.y - ((b.y - my) / d) * 20;
            const directed = !["friend", "rival", "collaborated", "met", "family"].includes(e.type);
            return (
              <path key={i} d={`M${a.x} ${a.y}Q${mx} ${my} ${ex} ${ey}`} className="nw-edge" data-type={e.type}
                data-on={neighbors && on ? "" : undefined} data-dim={dim || undefined}
                markerEnd={directed ? "url(#nw-arrow)" : undefined} />
            );
          })}
          {nodes.map((n) => {
            const dim = !visible(n) || (neighbors && !neighbors.has(n.id));
            return (
              <g key={n.id} className="nw-node" data-field={n.field} data-dim={dim || undefined} data-sel={sel === n.id || undefined}
                tabIndex={0} role="button" aria-label={`${n.name}، ${n.span}`}
                onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
                onClick={() => setSel((s) => (s === n.id ? null : n.id))}
                onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setSel((s) => (s === n.id ? null : n.id)); } }}>
                <circle cx={n.x} cy={n.y} r={14} />
                <text x={n.x} y={n.y + 34}>{n.name}</text>
              </g>
            );
          })}
        </svg>
        <aside className="nw-panel" aria-live="polite">
          {selNode ? (
            <>
              <div className="nw-panel-head">
                <Link href={personHref(selNode.id)} className="nw-panel-name">{selNode.name}</Link><Flag code={selNode.country} />
                <span className="nw-panel-span">{FIELD_LABELS[selNode.field]} · {selNode.span}</span>
              </div>
              <ul className="nw-rel-list">
                {selEdges.map((e, i) => {
                  const out = e.from === sel;
                  const other = byId.get(out ? e.to : e.from)!;
                  return (
                    <li key={i}>
                      <span className="pp-rel-label" data-type={e.type}>{relationLabel(e.type, out)}</span>{" "}
                      <button type="button" className="nw-link" onClick={() => setSel(other.id)}>{other.name}</button><Flag code={other.country} />
                      <p>{e.note}</p>
                      <small>المصدر: {e.source.url ? <a href={e.source.url} target="_blank" rel="noopener noreferrer">{e.source.name}</a> : e.source.name}</small>
                    </li>
                  );
                })}
              </ul>
              <Link href={personHref(selNode.id)} className="btn btn-primary">سيرته في المتحف ←</Link>
            </>
          ) : (
            <p className="nw-hint">اضغط على أي اسم لترى علاقاته موثّقة بمصادرها، ومرّر عليه لتضيء شبكته.</p>
          )}
        </aside>
      </div>
      <ul className="nw-legend" aria-label="مفتاح الألوان">
        {fields.map((f) => <li key={f} data-field={f}><span className="nw-dot" />{FIELD_LABELS[f]}</li>)}
        <li><span className="nw-line" />خط بسهم: أثّر أو ألهم أو علّم</li>
      </ul>
    </div>
  );
}
