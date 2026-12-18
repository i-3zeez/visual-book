"use client";

import { matchesQuery, normalize } from "@/lib/search";

import { Flag } from "@/components/Flag";
import { SearchPill } from "@/components/SearchPill";
import "@/app/people.css";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { revealPanel } from "@/lib/reveal-panel";
import { FIELD_LABELS, personHref, relationLabel, type PersonField, type RelationType } from "@/lib/people-types";

export interface NetNode {
  id: string; name: string; country?: string; field: PersonField; span: string;
  /** التخصّص: أول صفتين من roles */
  roles: string[]; x: number; y: number;
  /** امرأة: تُؤنَّث تسميات علاقاتها وزرّ سيرتها */
  female?: boolean;
  /** عدد العلاقات */
  deg: number;
  /** أصغر تكبير يظهر عنده الاسم دون تداخل (انظر labelZooms) */
  lz: number;
}

type VB = { x: number; y: number; w: number };
const FULL: VB = { x: 0, y: 0, w: 1000 };
const MIN_W = 1000 / 10;
const clampVB = (v: VB): VB => {
  const w = Math.min(1000, Math.max(MIN_W, v.w));
  const m = w * 0.35;
  return { w, x: Math.min(1000 - w + m, Math.max(-m, v.x)), y: Math.min(1000 - w + m, Math.max(-m, v.y)) };
};
/** علَم من عصر آخر تربطه علاقة بأحد أعلام هذا العصر (يظهر في اللوحة فقط) */
export interface OutNode { id: string; name: string; country?: string; role?: string; era: number }
export interface NetEdge { from: string; to: string; type: RelationType; note: string; source: { name: string; url?: string } }

/**
 * شبكة العلاقات الثقافية كاملة: التمرير على اسم يضيء علاقاته، والضغط يفتح لوحة
 * بعلاقاته موثّقة بمصادرها، ومنها إلى سيرته.
 */
export function NetworkGraph({ nodes, edges, fields, outside = [], eras = [] }: { nodes: NetNode[]; edges: NetEdge[]; fields: PersonField[]; outside?: OutNode[]; eras?: { title: string; href: string }[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [field, setField] = useState<PersonField | "all">("all");
  const [vb, setVb] = useState<VB>(FULL);
  const [px, setPx] = useState(780);
  const [query, setQuery] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);
  const vbRef = useRef(vb);
  vbRef.current = vb;
  const anim = useRef(0);
  const dragged = useRef(false);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const outById = useMemo(() => new Map(outside.map((n) => [n.id, n])), [outside]);
  const byName = useMemo(() => new Map(nodes.map((n) => [n.name, n.id])), [nodes]);
  const normNames = useMemo(() => nodes.map((n) => ({ n, t: normalize(`${n.name} ${n.roles.join(" ")}`) })), [nodes]);
  const allMatches = useMemo(() => {
    const nq = normalize(query);
    if (!nq) return [];
    const tokens = nq.split(" ").filter(Boolean);
    const exact = normNames.filter((x) => tokens.every((t) => x.t.includes(t)));
    const near = normNames.filter((x) => !exact.includes(x) && matchesQuery(x.t, tokens));
    return [...exact, ...near].map((x) => x.n);
  }, [query, normNames]);
  const suggestions = useMemo(() => allMatches.slice(0, 8), [allMatches]);

  // عرض اللوحة الفعلي: يحدّد حجم الأسماء والدوائر على الشاشة
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPx(el.clientWidth || 780));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** انتقال ناعم إلى منظور جديد */
  const animateTo = useCallback((to: VB) => {
    cancelAnimationFrame(anim.current);
    const from = vbRef.current, target = clampVB(to), t0 = performance.now(), dur = 420;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      setVb({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e });
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, []);

  const toUser = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect(), v = vbRef.current;
    return { x: v.x + ((cx - r.left) / r.width) * v.w, y: v.y + ((cy - r.top) / r.height) * v.w };
  };
  const zoomAt = (factor: number, ux: number, uy: number, smooth = false) => {
    const v = vbRef.current, w = Math.min(1000, Math.max(MIN_W, v.w / factor));
    const next = clampVB({ w, x: ux - (ux - v.x) * (w / v.w), y: uy - (uy - v.y) * (w / v.w) });
    if (smooth) animateTo(next); else { cancelAnimationFrame(anim.current); setVb(next); }
  };
  const zoomCenter = (factor: number) => { const v = vbRef.current; zoomAt(factor, v.x + v.w / 2, v.y + v.w / 2, true); };
  const focusOn = useCallback((id: string) => {
    const n = byId.get(id);
    if (!n) return;
    const w = Math.min(vbRef.current.w, 1000 / 2.6);
    animateTo({ w, x: n.x - w / 2, y: n.y - w / 2 });
  }, [byId, animateTo]);
  const panelRef = useRef<HTMLElement>(null);
  const select = useCallback((id: string | null) => { setSel(id); if (id) { focusOn(id); revealPanel(panelRef.current); } }, [focusOn]);

  // التكبير: Ctrl + العجلة أو قرص لوحة اللمس. والتمرير بإصبعين يحرّك الشبكة متى كانت مكبّرة
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const v = vbRef.current;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const u = toUser(e.clientX, e.clientY);
        zoomAt(Math.exp(-e.deltaY * 0.012), u.x, u.y);
      } else if (v.w < 999) {
        e.preventDefault();
        const k = v.w / el.clientWidth;
        cancelAnimationFrame(anim.current);
        setVb(clampVB({ ...v, x: v.x + e.deltaX * k, y: v.y + e.deltaY * k }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // السحب للتحريك، وإصبعان للتكبير على الجوال
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ x: number; y: number; vb: VB; dist?: number; mid?: { x: number; y: number } } | null>(null);
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged.current = false;
    const ps = [...pointers.current.values()];
    if (ps.length === 2) {
      const mid = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
      start.current = { x: mid.x, y: mid.y, vb: vbRef.current, dist: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), mid: toUser(mid.x, mid.y) };
    } else start.current = { x: e.clientX, y: e.clientY, vb: vbRef.current };
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const el = svgRef.current!, st = start.current, ps = [...pointers.current.values()];
    if (ps.length === 2 && st.dist && st.mid) {
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      const w = Math.min(1000, Math.max(MIN_W, st.vb.w * (st.dist / d)));
      dragged.current = true;
      setVb(clampVB({ w, x: st.mid.x - (st.mid.x - st.vb.x) * (w / st.vb.w), y: st.mid.y - (st.mid.y - st.vb.y) * (w / st.vb.w) }));
      return;
    }
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!dragged.current && Math.hypot(dx, dy) < 5) return;
    // على الجوال، الإصبع الواحد يمرّر الصفحة ما دامت الشبكة غير مكبّرة
    if (e.pointerType === "touch" && st.vb.w >= 999) return;
    if (!dragged.current) { dragged.current = true; el.setPointerCapture(e.pointerId); }
    const k = st.vb.w / el.clientWidth;
    cancelAnimationFrame(anim.current);
    setVb(clampVB({ ...st.vb, x: st.vb.x - dx * k, y: st.vb.y - dy * k }));
  };
  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size) start.current = null;
  };

  // /network#<slug> يفتح الشبكة على علَم محدّد
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (byId.has(id)) select(id); // eslint-disable-line react-hooks/set-state-in-effect
  }, [byId, select]);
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
  // وحدة واحدة على الشاشة بوحدات اللوحة، ومستوى التكبير الفعلي مقارنةً بالعرض المرجعي
  const k = vb.w / px;
  const scale = (1000 / vb.w) * (px / 780);
  const zoomed = vb.w < 999;

  return (
    <div className="nw">
      <div className="pp-chips" role="group" aria-label="المجال">
        <button type="button" className="pp-chip" aria-pressed={field === "all"} onClick={() => setField("all")}>الكل</button>
        {fields.map((f) => (
          <button key={f} type="button" className="pp-chip" data-field={f} aria-pressed={field === f} onClick={() => setField(f)}><span className="nw-dot" aria-hidden />{FIELD_LABELS[f]}</button>
        ))}
      </div>
      <div className="nw-tools">
        <SearchPill
          inline value={query} placeholder="ابحث عن علَم في الشبكة…" label="ابحث عن علَم في الشبكة" count={allMatches.length}
          onChange={(v) => { setQuery(v); const id = byName.get(v.trim()); if (id) { select(id); setQuery(""); } }}
          onKeyDown={(e) => { if (e.key === "Enter" && suggestions[0]) { select(suggestions[0].id); setQuery(""); } }}
        >
        {/* اقتراحات تتقلّص مع كل حرف، ومعها الأسماء القريبة إملائياً */}
        {!!suggestions.length && (
          <ul className="nw-suggest" role="listbox" aria-label="أعلام مطابقة">
            {suggestions.map((n) => (
              <li key={n.id}><button type="button" onClick={() => { select(n.id); setQuery(""); }}>{n.name}</button></li>
            ))}
          </ul>
        )}
        </SearchPill>
      </div>
      <div className="nw-stage" data-focus={focus ? "" : undefined}>
        <div className="nw-canvas">
        {/* خلفية زخرفية: خريطة العالم بخطوط الطول والعرض، تتحرّك قليلاً مع التحريك (منظور) */}
        <svg className="nw-bg" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden
          style={{ transform: `translate(${(-(vb.x + vb.w / 2 - 500) / 1000) * 8}%, ${(-(vb.y + vb.w / 2 - 500) / 1000) * 8}%) scale(${1.12 + (1000 / vb.w - 1) * 0.04})` }}>
          <g className="nw-bg-grid">
            {Array.from({ length: 11 }, (_, i) => <line key={`m${i}`} x1={i * 36} y1={0} x2={i * 36} y2={180} />)}
            {Array.from({ length: 5 }, (_, i) => <line key={`p${i}`} x1={0} y1={i * 36 + 18} x2={360} y2={i * 36 + 18} />)}
          </g>
          <use href="/maps/world-land.svg#land" className="nw-bg-land" />
        </svg>
        <div className="nw-zoom" role="group" aria-label="التكبير">
          <button type="button" onClick={() => zoomCenter(1.6)} aria-label="تكبير">+</button>
          <button type="button" onClick={() => zoomCenter(1 / 1.6)} aria-label="تصغير" disabled={!zoomed}>−</button>
          <button type="button" onClick={() => animateTo(FULL)} aria-label="عرض الشبكة كاملة" disabled={!zoomed}>⤢</button>
        </div>
        <svg
          ref={svgRef} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.w}`} className="nw-svg" role="img" aria-label="شبكة العلاقات بين المُبدعين"
          data-zoomed={zoomed || undefined} data-dragging={dragged.current || undefined}
          style={{ "--k": k } as React.CSSProperties}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
          onDoubleClick={(e) => { const u = toUser(e.clientX, e.clientY); zoomAt(2, u.x, u.y, true); }}
        >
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
            const ex = b.x - ((b.x - mx) / d) * 10 * k, ey = b.y - ((b.y - my) / d) * 10 * k;
            const directed = !["friend", "rival", "collaborated", "met", "family"].includes(e.type);
            return (
              <path key={i} d={`M${a.x} ${a.y}Q${mx} ${my} ${ex} ${ey}`} className="nw-edge" data-type={e.type}
                data-on={neighbors && on ? "" : undefined} data-dim={dim || undefined}
                markerEnd={directed ? "url(#nw-arrow)" : undefined} />
            );
          })}
          {nodes.map((n) => {
            const dim = !visible(n) || (neighbors && !neighbors.has(n.id));
            const label = sel === n.id || (neighbors?.has(n.id) ?? false) || n.lz <= scale + 1e-6;
            const r = (5.5 + Math.min(n.deg, 12) * 0.45) * k;
            return (
              <g key={n.id} className="nw-node" data-field={n.field} data-dim={dim || undefined} data-sel={sel === n.id || undefined}
                data-label={label || undefined}
                tabIndex={0} role="button" aria-label={`${n.name}، ${n.span}`}
                onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(n.id)} onBlur={() => setHover(null)}
                onClick={() => { if (dragged.current) return; select(sel === n.id ? null : n.id); }}
                onDoubleClick={(ev) => ev.stopPropagation()}
                onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(sel === n.id ? null : n.id); } }}>
                <circle cx={n.x} cy={n.y} r={r} />
                <text x={n.x} y={n.y + r + 13 * k}>{n.name}</text>
              </g>
            );
          })}
        </svg>
        <p className="nw-help">{zoomed ? "اسحب لتحريك الشبكة، ومرّر بإصبعين لتتنقّل فيها" : "كبّر بالأزرار أو بالنقر المزدوج أو Ctrl مع العجلة لتظهر كل الأسماء"}</p>
        </div>
        <aside className="nw-panel" ref={panelRef} aria-live="polite">
          {selNode ? (
            <>
              <div className="nw-panel-head">
                <Link href={personHref(selNode.id)} className="nw-panel-name">{selNode.name}</Link><Flag code={selNode.country} />
                <span className="nw-panel-span">{selNode.roles.length ? selNode.roles.join("، ") : FIELD_LABELS[selNode.field]} · {selNode.span}</span>
              </div>
              <ul className="nw-rel-list">
                {selEdges.map((e, i) => {
                  const out = e.from === sel;
                  const oid = out ? e.to : e.from;
                  const other = byId.get(oid);
                  const far = other ? null : outById.get(oid);
                  if (!other && !far) return null;
                  const role = other ? other.roles[0] : far!.role;
                  return (
                    <li key={i}>
                      <span className="pp-rel-label" data-type={e.type}>{relationLabel(e.type, out, selNode.female)}</span>{" "}
                      {other
                        ? <button type="button" className="nw-link" onClick={() => select(other.id)}>{other.name}</button>
                        : <Link href={`${eras[far!.era]?.href ?? "/network"}#${far!.id}`} className="nw-link">{far!.name}</Link>}
                      <Flag code={(other ?? far)!.country} />
                      {role && <span className="nw-role">{role}</span>}
                      {far && eras[far.era] && <span className="nw-far">من شبكة {eras[far.era].title}</span>}
                      <p>{e.note}</p>
                      <small>المصدر: {e.source.url ? <a href={e.source.url} target="_blank" rel="noopener noreferrer">{e.source.name}</a> : e.source.name}</small>
                    </li>
                  );
                })}
              </ul>
              <Link href={personHref(selNode.id)} className="btn btn-primary">{selNode.female ? "سيرتها" : "سيرته"} في المتحف ←</Link>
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
