"use client";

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
 * الخريطة الثقافية: يضغط الزائر على دولة فتظهر أهم أعلامها في الأدب والفكر والرسم والموسيقى.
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
            viewBox={view.join(" ")}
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
          {selected && (
            <button type="button" className="btn cmap-reset" onClick={() => setSelected(null)}>عرض العالم كله</button>
          )}
        </div>

        <aside className="cmap-panel" ref={panelRef} aria-live="polite">
          {selected ? (
            <CountryPeople code={selected} name={nameOf(selected)} people={list} filter={filter} />
          ) : (
            <div className="cmap-intro">
              <h2>اختر بلداً</h2>
              <p>اضغط على أي بلد مُلوَّن في الخريطة لترى أبرز أعلامه في الأدب والفكر والرسم والموسيقى. كلما اشتدّ اللون كثُر الأعلام.</p>
            </div>
          )}
          <nav className="cmap-index" aria-label="البلدان">
            <h3>البلدان</h3>
            <div>
              {ranked.map(([code, l]) => (
                <button key={code} type="button" aria-pressed={selected === code} onClick={() => choose(code)}>
                  {nameOf(code)} <small>{l.length}</small>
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
                <Link href={p.href}>{p.name}</Link>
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
