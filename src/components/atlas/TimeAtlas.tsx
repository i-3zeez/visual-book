"use client";

import { Flag, flagEmoji } from "@/components/Flag";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ATLAS_FIELDS, fmtLife, fmtYear, overlaps,
  type AtlasEra, type AtlasEvent, type AtlasField, type AtlasPerson,
} from "@/lib/atlas-types";

type Props = {
  people: AtlasPerson[];
  events: AtlasEvent[];
  eras: AtlasEra[];
  countryNames: Record<string, string>;
};

type Mode =
  | { kind: "era"; id: string }
  | { kind: "year"; year: number }
  | { kind: "person"; slug: string };

const MIN_YEAR = -800;
const MAX_YEAR = 2000;
const EVENT_KIND = { politics: "حدث تاريخي", culture: "حدث ثقافي", science: "حدث علمي" } as const;

/**
 * الأطلس الزمني الثقافي: يختار الزائر حقبة أو سنة أو مبدعاً بعينه، فيرى مَن عاصر مَن في الأدب
 * والفكر والرسم والموسيقى على خطّ زمني، مع الأحداث التاريخية الواقعة في المدّة نفسها.
 */
export function TimeAtlas({ people, events, eras, countryNames }: Props) {
  const [mode, setMode] = useState<Mode>({ kind: "era", id: eras.find((e) => e.id === "enlightenment")?.id ?? eras[0].id });
  const [field, setField] = useState<"all" | AtlasField>("all");
  const [country, setCountry] = useState<string | null>(null);
  const loaded = useRef(false);

  // ?era=… أو ?year=… أو ?p=… أو ?c=… من الرابط
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const era = q.get("era"), year = q.get("year"), p = q.get("p"), c = q.get("c");
    if (p && people.some((x) => x.slug === p)) setMode({ kind: "person", slug: p });
    else if (year && /^-?\d{1,4}$/.test(year)) setMode({ kind: "year", year: +year });
    else if (era && eras.some((e) => e.id === era)) setMode({ kind: "era", id: era });
    if (c && /^[A-Za-z]{2}$/.test(c)) setCountry(c.toUpperCase());
  }, [people, eras]);

  useEffect(() => {
    // أول تشغيل: لا نكتب في الرابط قبل أن نقرأ منه
    if (!loaded.current) { loaded.current = true; return; }
    const url = new URL(window.location.href);
    for (const k of ["era", "year", "p"]) url.searchParams.delete(k);
    if (mode.kind === "era") url.searchParams.set("era", mode.id);
    if (mode.kind === "year") url.searchParams.set("year", String(mode.year));
    if (mode.kind === "person") url.searchParams.set("p", mode.slug);
    if (country) url.searchParams.set("c", country); else url.searchParams.delete("c");
    window.history.replaceState(null, "", url);
  }, [mode, country]);

  const focus = mode.kind === "person" ? people.find((p) => p.slug === mode.slug) : undefined;
  const era = mode.kind === "era" ? eras.find((e) => e.id === mode.id) : undefined;

  // نافذة الخط الزمني
  const [from, to] = useMemo((): [number, number] => {
    if (era) return [era.from, era.to];
    if (focus) return [(focus.born ?? 0) - 10, (focus.died ?? (focus.born ?? 0) + 60) + 10];
    const y = mode.kind === "year" ? mode.year : 1800;
    return [y - 60, y + 60];
  }, [era, focus, mode]);
  const year = mode.kind === "year" ? mode.year : undefined;

  const pool = useMemo(
    () => people.filter((p) => (field === "all" || p.fields.includes(field)) && (!country || p.country === country)),
    [people, field, country],
  );

  const rows = useMemo(() => {
    const inWindow = year !== undefined
      ? pool.filter((p) => overlaps(p, year, year))
      : pool.filter((p) => overlaps(p, from, to));
    const list = focus && !inWindow.includes(focus) ? [focus, ...inWindow] : inWindow;
    return list.sort((a, b) => (a.born ?? a.died ?? 0) - (b.born ?? b.died ?? 0));
  }, [pool, from, to, year, focus]);

  const evs = useMemo(
    () => events.filter((e) => e.year >= from && e.year <= to && (!country || e.region === country)).sort((a, b) => a.year - b.year),
    [events, from, to, country],
  );

  const span = to - from || 1;
  const pos = (y: number) => `${(((Math.min(Math.max(y, from), to) - from) / span) * 100).toFixed(2)}%`;
  const ticks = useMemo(() => {
    const step = [5, 10, 20, 25, 50, 100, 200].find((s) => span / s <= 8) ?? 500;
    const out: number[] = [];
    for (let t = Math.ceil(from / step) * step; t <= to; t += step) out.push(t);
    return out;
  }, [from, to, span]);

  const sliderYear = year ?? Math.round((from + to) / 2);
  const title = era ? era.name : focus ? `معاصرو ${focus.name}` : `سنة ${fmtYear(year)}`;
  const sorted = useMemo(() => [...people].sort((a, b) => a.name.localeCompare(b.name, "ar")), [people]);

  return (
    <div className="tatlas">
      <div className="tatlas-controls">
        <div className="atlas-chips tatlas-eras" role="radiogroup" aria-label="الحقبة">
          {eras.map((e) => (
            <button key={e.id} type="button" role="radio" aria-checked={mode.kind === "era" && mode.id === e.id}
              onClick={() => setMode({ kind: "era", id: e.id })}>
              {e.name}
              <small>{fmtYear(e.from)}–{fmtYear(e.to)}</small>
            </button>
          ))}
        </div>

        <div className="tatlas-row">
          <label className="tatlas-year">
            <span>أو اختر سنة: <b>{fmtYear(sliderYear)}</b></span>
            <input
              type="range" min={MIN_YEAR} max={MAX_YEAR} step={1} value={sliderYear}
              aria-valuetext={fmtYear(sliderYear)}
              onChange={(e) => setMode({ kind: "year", year: +e.target.value })}
            />
          </label>
          <label className="tatlas-select">
            <span>أو مبدعاً لترى مَن عاصره:</span>
            <select value={focus?.slug ?? ""} onChange={(e) => e.target.value && setMode({ kind: "person", slug: e.target.value })}>
              <option value="">— اختر —</option>
              {sorted.map((p) => <option key={p.slug} value={p.slug}>{p.name} {flagEmoji(p.country)}</option>)}
            </select>
          </label>
        </div>

        <div className="atlas-chips" role="radiogroup" aria-label="المجال">
          <button type="button" role="radio" aria-checked={field === "all"} onClick={() => setField("all")}>كل المجالات</button>
          {ATLAS_FIELDS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={field === f.id} onClick={() => setField(f.id)}>
              <i className="field-dot" data-field={f.id} aria-hidden />{f.name}
            </button>
          ))}
          {country && (
            <button type="button" className="tatlas-country" aria-pressed onClick={() => setCountry(null)}>
              {countryNames[country] ?? country} ✕
            </button>
          )}
        </div>
      </div>

      <header className="tatlas-head">
        <h2>{title}</h2>
        <p>
          {era?.note ?? (focus ? `${focus.name} (${fmtLife(focus)}) ومَن عاش في زمانه من المبدعين، والأحداث التي شهدها.` : `مَن كان على قيد الحياة سنة ${fmtYear(year)} من المبدعين، وما جرى في العالم حولها.`)}
        </p>
        <p className="muted">{rows.length ? `${rows.length} من الأعلام · ${evs.length} من الأحداث` : "لا أعلام في هذه المدّة بعد."}</p>
      </header>

      {/* الخط الزمني: شريط لكل مبدع من مولده إلى وفاته */}
      <div className="tline" style={{ "--rows": rows.length } as React.CSSProperties}>
        <div className="tline-axis" aria-hidden>
          {ticks.map((t) => <span key={t} style={{ insetInlineStart: pos(t) }}>{fmtYear(t)}</span>)}
        </div>
        <div className="tline-events" aria-hidden>
          {evs.map((e, k) => (
            <span key={k} className="tline-ev" data-kind={e.kind} style={{ insetInlineStart: pos(e.year) }} title={`${fmtYear(e.year)}: ${e.title}`} />
          ))}
        </div>
        <ol className="tline-rows">
          {rows.map((p) => {
            const b = p.born ?? (p.died ?? 0) - 60;
            const d = p.died ?? b + 60;
            const cutStart = b < from, cutEnd = d > to;
            // شريط يبدأ قرب نهاية النافذة: يُكتب الاسم قبله حتى لا يُقصّ
            const flip = (Math.max(b, from) - from) / span > 0.62;
            return (
              <li key={p.slug} data-focus={focus?.slug === p.slug || undefined}>
                <Link
                  href={p.href}
                  className="tline-bar"
                  data-field={p.fields[0]}
                  data-cut-start={cutStart || undefined}
                  data-cut-end={cutEnd || undefined}
                  data-flip={flip || undefined}
                  style={{ insetInlineStart: pos(b), width: `calc(${pos(d)} - ${pos(b)})` }}
                  title={`${p.name} (${fmtLife(p)})`}
                >
                  <span className="tline-name">{p.name}<Flag code={p.country} /></span>
                  <span className="tline-life">{fmtLife(p)}{year !== undefined && p.born !== undefined ? ` · عمره ${year - p.born}` : ""}</span>
                </Link>
              </li>
            );
          })}
        </ol>
        {year !== undefined && <div className="tline-now" style={{ insetInlineStart: pos(year) }} aria-hidden />}
      </div>

      <div className="tatlas-cols">
        <section>
          <h3>المبدعون في هذه المدّة</h3>
          {ATLAS_FIELDS.map((f) => {
            const g = rows.filter((p) => p.fields[0] === f.id);
            if (!g.length) return null;
            return (
              <div key={f.id} className="cmap-group">
                <h4><i className="field-dot" data-field={f.id} aria-hidden />{f.plural}</h4>
                <ul>
                  {g.map((p) => (
                    <li key={p.slug}>
                      <Link href={p.href}>{p.name}</Link><Flag code={p.country} />
                      <span className="life">{fmtLife(p)}</span>
                      <Link className="country" href={`/map?c=${p.country}`}>{countryNames[p.country] ?? p.country}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
        <section>
          <h3>أحداث العالم حولهم</h3>
          {evs.length ? (
            <ol className="tatlas-events">
              {evs.map((e, k) => (
                <li key={k} data-kind={e.kind}>
                  <span className="y">{fmtYear(e.year)}</span>
                  <span className="t">{e.person && <><Link href={e.person.href}>{e.person.name}</Link>: </>}{e.title}</span>
                  <span className="k">
                    {EVENT_KIND[e.kind]}
                    {e.region && <> · <Link href={`/map?c=${e.region}`}>{countryNames[e.region] ?? e.region}</Link></>}
                  </span>
                  {!e.person && <WhoWasThere year={e.year} people={pool} />}
                </li>
              ))}
            </ol>
          ) : <p className="muted">لا أحداث مسجّلة في هذه المدّة بعد.</p>}
        </section>
      </div>
    </div>
  );
}

/** «شهده: فلان (32 عاماً)، فلان…» تحت كل حدث */
function WhoWasThere({ year, people }: { year: number; people: AtlasPerson[] }) {
  const alive = people.filter((p) => p.born !== undefined && p.died !== undefined && p.born <= year && p.died >= year).slice(0, 5);
  if (!alive.length) return null;
  return (
    <span className="w">
      عاصره:{" "}
      {alive.map((p, i) => (
        <span key={p.slug}>{i > 0 && "، "}<Link href={p.href}>{p.name}</Link><Flag code={p.country} /> {year - p.born! > 0 && <small>({year - p.born!})</small>}</span>
      ))}
    </span>
  );
}
