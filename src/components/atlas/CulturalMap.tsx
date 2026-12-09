"use client";

import { Flag } from "@/components/Flag";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ATLAS_FIELDS, fmtLife, type AtlasField, type AtlasPerson, type MapCountry,
} from "@/lib/atlas-types";

type Props = {
  width: number;
  height: number;
  countries: MapCountry[];
  people: AtlasPerson[];
  /** أسماء الدول التي لا تظهر في الخريطة المصغّرة (دول صغيرة) */
  extraNames: Record<string, string>;
};

type Filter = "all" | AtlasField;

/**
 * الخريطة الثقافية: يضغط الزائر على دولة فتظهر أهم أعلامها في الأدب والفِكر واللوحات الفنية والموسيقى.
 * الخريطة SVG مستضافة ذاتياً (لا مزوّد خرائط خارجي). تتقرّب الخريطة إلى الدولة المختارة،
 * ويُحفظ الاختيار في الرابط (?c=RU) ليمكن مشاركته.
 */
export function CulturalMap({ width, height, countries, people, extraNames }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<[number, number, number, number]>([0, 0, width, height]);

  const nameOf = useMemo(() => {
    const m = new Map(countries.map((c) => [c.code, c.name]));
    return (code: string) => m.get(code) ?? extraNames[code] ?? code;
  }, [countries, extraNames]);

  const visible = useMemo(
    () => (filter === "all" ? people : people.filter((p) => p.fields.includes(filter))),
    [people, filter],
  );

  const byCountry = useMemo(() => {
    const m = new Map<string, AtlasPerson[]>();
    for (const p of visible) {
      const list = m.get(p.country) ?? [];
      list.push(p);
      m.set(p.country, list);
    }
    for (const list of m.values()) list.sort((a, b) => (a.born ?? 0) - (b.born ?? 0));
    return m;
  }, [visible]);

  const max = Math.max(1, ...[...byCountry.values()].map((l) => l.length));
  const ranked = [...byCountry.entries()].sort((a, b) => b[1].length - a[1].length || nameOf(a[0]).localeCompare(nameOf(b[0]), "ar"));

  // قراءة الدولة من الرابط عند الفتح
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c")?.toUpperCase();
    if (c && /^[A-Z]{2}$/.test(c)) setSelected(c);
  }, []);

  // تقريب الخريطة إلى الدولة المختارة
  const loaded = useRef(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!loaded.current) loaded.current = true;
    else if (selected) url.searchParams.set("c", selected); else url.searchParams.delete("c");
    window.history.replaceState(null, "", url);
    if (!selected) { setView([0, 0, width, height]); return; }
    const country = countries.find((c) => c.code === selected);
    if (!country) { setView([0, 0, width, height]); return; }
    const [bx, by, bw, bh] = country.b;
    const b = { x: bx, y: by, width: Math.max(bw, bh * (width / height) * 0.6), height: bh };
    // روسيا وكندا وأمريكا كبيرة: لا نقرّب أكثر من اللازم، والدول الصغيرة لا نقرّبها حتى تختفي معالم الجوار
    const w = Math.min(width, Math.max(b.width * 2.2, 220));
    const h = w * (height / width);
    const x = Math.min(Math.max(b.x + b.width / 2 - w / 2, 0), width - w);
    const y = Math.min(Math.max(b.y + b.height / 2 - h / 2, 0), height - h);
    setView([x, y, w, h]);
  }, [selected, width, height, countries]);

  const choose = (code: string) => {
    setSelected((s) => (s === code ? null : code));
    // على الجوال: انزل إلى قائمة الأعلام
    if (window.matchMedia("(max-width: 860px)").matches) {
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  };

  // ——— التحريك بالسحب والتكبير ———
  // الفأرة: اسحب مباشرة. اللمس: اضغط مطوّلاً ثم اسحب (السحب العادي يبقى لتمرير الصفحة).
  const zoomed = view[2] < width - 0.5;
  const clampView = (x: number, y: number, w: number): [number, number, number, number] => {
    const cw = Math.min(width, Math.max(w, 90));
    const ch = cw * (height / width);
    return [Math.min(Math.max(x, 0), width - cw), Math.min(Math.max(y, 0), height - ch), cw, ch];
  };
  const zoomBy = (k: number) => setView((v) => {
    const w = v[2] / k;
    return clampView(v[0] + v[2] / 2 - Math.min(width, Math.max(w, 90)) / 2, v[1] + v[3] / 2 - Math.min(width, Math.max(w, 90)) * (height / width) / 2, w);
  });
  const drag = useRef<{ id: number; sx: number; sy: number; v: [number, number, number, number]; active: boolean; moved: boolean; timer?: number } | null>(null);
  const suppressClick = useRef(false);
  const [panning, setPanning] = useState(false);
  const endDrag = () => {
    if (drag.current?.timer) window.clearTimeout(drag.current.timer);
    drag.current = null;
    setPanning(false);
  };
  const activate = (pointerId: number) => {
    const d = drag.current;
    if (!d || d.id !== pointerId) return;
    d.active = true;
    setPanning(true);
    svgRef.current?.setPointerCapture?.(pointerId);
    navigator.vibrate?.(12);
  };
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!zoomed || (e.pointerType === "mouse" && e.button !== 0)) return;
    suppressClick.current = false;
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, v: view, active: false, moved: false };
    if (e.pointerType === "mouse" || e.pointerType === "pen") return; // الفأرة تبدأ مع أول حركة
    const id = e.pointerId;
    drag.current.timer = window.setTimeout(() => activate(id), 280);
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    const dist = Math.hypot(dx, dy);
    if (!d.active) {
      if (e.pointerType === "touch") { if (dist > 10) endDrag(); return; } // يمرّر الصفحة قبل الضغط المطوّل
      if (dist < 4) return;
      activate(e.pointerId);
    }
    if (dist > 4) d.moved = true;
    setHover(null);
    const r = svgRef.current!.getBoundingClientRect();
    const k = d.v[2] / r.width;
    setView(clampView(d.v[0] - dx * k, d.v[1] - dy * k, d.v[2]));
  };
  const onPointerUp = () => {
    if (drag.current?.moved) suppressClick.current = true;
    endDrag();
  };
  // أثناء السحب باللمس: امنع تمرير الصفحة (يلزم مستمع غير سلبي)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const stop = (ev: TouchEvent) => { if (drag.current?.active) ev.preventDefault(); };
    svg.addEventListener("touchmove", stop, { passive: false });
    return () => svg.removeEventListener("touchmove", stop);
  }, []);

  const list = selected ? byCountry.get(selected) ?? [] : [];
  const stroke = view[2] / width; // سماكة الحدود ثابتة بصرياً مع التقريب

  return (
    <div className="cmap">
      <div className="atlas-chips" role="radiogroup" aria-label="المجال">
        <button type="button" role="radio" aria-checked={filter === "all"} onClick={() => setFilter("all")}>الكل</button>
        {ATLAS_FIELDS.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} data-field={f.id} onClick={() => setFilter(f.id)}>
            <i className="field-dot" data-field={f.id} aria-hidden />{f.name}
          </button>
        ))}
      </div>

      <div className="cmap-layout">
        <div className="cmap-stage">
          <svg
            ref={svgRef}
            className="cmap-svg"
            data-zoomed={zoomed || undefined}
            data-panning={panning || undefined}
            viewBox={view.join(" ")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={endDrag}
            onClickCapture={(e) => { if (suppressClick.current) { suppressClick.current = false; e.stopPropagation(); } }}
            onContextMenu={(e) => { if (zoomed) e.preventDefault(); }}
            role="img"
            aria-label="خريطة العالم: اضغط على دولة لترى أعلامها"
            onMouseLeave={() => setHover(null)}
          >
            <rect x={-width} y={-height} width={width * 3} height={height * 3} className="cmap-sea" onClick={() => setSelected(null)} />
            {countries.map((c) => {
              const n = byCountry.get(c.code)?.length ?? 0;
              return (
                <path
                  key={c.code}
                  d={c.d}
                  data-code={c.code}
                  className="cmap-land"
                  data-has={n > 0 || undefined}
                  data-selected={selected === c.code || undefined}
                  style={n ? ({ "--w": (0.25 + 0.75 * (n / max)).toFixed(2) } as React.CSSProperties) : undefined}
                  strokeWidth={0.6 * stroke}
                  onClick={() => (n ? choose(c.code) : setSelected(null))}
                  onMouseMove={(e) => {
                    const r = svgRef.current!.getBoundingClientRect();
                    setHover({ code: c.code, x: e.clientX - r.left, y: e.clientY - r.top });
                  }}
                />
              );
            })}
            {/* نقاط للدول التي لها أعلام: تسهّل الضغط على الدول الصغيرة */}
            {countries.filter((c) => byCountry.has(c.code)).map((c) => (
              <circle
                key={c.code}
                cx={c.c[0]}
                cy={c.c[1]}
                r={(2.2 + 3 * Math.sqrt(byCountry.get(c.code)!.length / max)) * stroke}
                className="cmap-pin"
                data-selected={selected === c.code || undefined}
                onClick={() => choose(c.code)}
              >
                <title>{`${c.name}: ${byCountry.get(c.code)!.length}`}</title>
              </circle>
            ))}
          </svg>
          {hover && (
            <div className="cmap-tip" style={{ left: hover.x, top: hover.y }} aria-hidden>
              <b>{nameOf(hover.code)}</b>
              <span>{byCountry.get(hover.code)?.length ? `${byCountry.get(hover.code)!.length} من الأعلام` : "لا أعلام بعد"}</span>
            </div>
          )}
          <div className="cmap-zoom" role="group" aria-label="تكبير الخريطة">
            <button type="button" onClick={() => zoomBy(1.6)} disabled={view[2] <= 90.5} aria-label="تكبير">+</button>
            <button type="button" onClick={() => zoomBy(1 / 1.6)} disabled={!zoomed} aria-label="تصغير">−</button>
          </div>
          {zoomed && <p className="cmap-hint" aria-hidden>اسحب لتحريك الخريطة · على الجوال: اضغط مطوّلاً ثم اسحب</p>}
          {(selected || zoomed) && (
            <button type="button" className="btn cmap-reset" onClick={() => { setSelected(null); setView([0, 0, width, height]); }}>عرض العالم كله</button>
          )}
        </div>

        <aside className="cmap-panel" ref={panelRef} aria-live="polite">
          {selected ? (
            <CountryPeople code={selected} name={nameOf(selected)} people={list} filter={filter} />
          ) : (
            <div className="cmap-intro">
              <h2>اختر بلداً</h2>
              <p>اضغط على أي بلد مُلوَّن في الخريطة لترى أبرز أعلامه في الأدب والفِكر واللوحات الفنية والموسيقى. كلما اشتدّ اللون كثُر الأعلام.</p>
            </div>
          )}
          <nav className="cmap-index" aria-label="البلدان">
            <h3>البلدان</h3>
            <div>
              {ranked.map(([code, l]) => (
                <button key={code} type="button" aria-pressed={selected === code} onClick={() => choose(code)}>
                  <Flag code={code} className="cmap-flag" />{nameOf(code)} <small>{l.length}</small>
                </button>
              ))}
            </div>
          </nav>
        </aside>
      </div>
    </div>
  );
}

function CountryPeople({ code, name, people, filter }: { code: string; name: string; people: AtlasPerson[]; filter: Filter }) {
  const groups = ATLAS_FIELDS.map((f) => ({ ...f, people: people.filter((p) => p.fields[0] === f.id) })).filter((g) => g.people.length);
  return (
    <div className="cmap-country">
      <h2>{name}</h2>
      {!people.length && <p className="muted">لا أعلام من {name} في هذا المجال بعد.</p>}
      {groups.map((g) => (
        <section key={g.id} className="cmap-group">
          <h3><i className="field-dot" data-field={g.id} aria-hidden />{g.plural}</h3>
          <ul>
            {g.people.map((p) => (
              <li key={p.slug}>
                <Link href={p.href}>{p.name}</Link><Flag code={p.country} />
                <span className="life">{fmtLife(p)}</span>
                {p.tagline && <span className="tagline">{p.tagline}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Link className="atlas-xlink" href={`/atlas?c=${code}`}>مَن عاصرهم من بلدان أخرى؟ ← الأطلس الزمني</Link>
      {filter !== "all" && <span className="sr-only">مصفّى حسب المجال</span>}
    </div>
  );
}
