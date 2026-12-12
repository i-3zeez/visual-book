import type { CSSProperties } from "react";
import type { Person } from "@/lib/people-types";
import { arabicNumber } from "@/lib/text";
import { toArabicDigits } from "@/lib/digits";
import { commonsImage, commonsPage } from "@/lib/art";
import PLACES from "../../../content/places.json";

/** صور الأماكن (ويكيميديا كومنز): المفتاح «الاسم|رمز الدولة» كما في رحلات الأعلام */
type PlaceImage = { commons: string; license: string; author?: string };
const placeImage = (name: string, country?: string) => (PLACES as Record<string, PlaceImage>)[`${name}|${country ?? ""}`];

/**
 * خريطة الرحلات: يابسة العالم (Natural Earth، ملكية عامة) بإسقاط متساوي المسافات،
 * مقصوصة على مكان الرحلات، وفوقها خط الرحلة ونقاط مرقّمة. بلا خرائط خارجية.
 */
export function JourneyMap({ journeys, name, arabDigits }: { journeys: NonNullable<Person["journeys"]>; name: string; arabDigits?: boolean }) {
  const D = (v: string | number) => (arabDigits ? toArabicDigits(String(v)) : String(v));
  const pts = journeys.filter((j) => j.lat != null && j.lon != null).map((j) => ({ ...j, x: j.lon! + 180, y: 90 - j.lat! }));
  if (!pts.length) return null;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  let minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  // هامش، وحدّ أدنى للمساحة كي لا تتكبّر الخريطة على مدينتين متجاورتين
  const w0 = Math.max(maxX - minX, 14), h0 = Math.max(maxY - minY, 8);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  let w = w0 * 1.5, h = h0 * 1.5;
  if (w / h < 1.6) w = h * 1.6; else h = w / 1.6;
  minX = cx - w / 2; minY = cy - h / 2;
  const u = w / 100; // وحدة الرسم بالنسبة لعرض الخريطة
  // تجميع النقاط المتطابقة كي لا تتراكب الأرقام
  // الأماكن المتقاربة جداً (فيينا وهايليغنشتات مثلاً) تُجمع في نقطة واحدة وتُكتب أسماؤها معاً
  const unique: { x: number; y: number; nums: number[]; names: string[]; img?: PlaceImage; imgPlace?: string }[] = [];
  pts.forEach((p, i) => {
    const hit = unique.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < u * 3.2);
    const img = placeImage(p.name, p.country);
    if (hit) {
      hit.nums.push(i + 1);
      if (!hit.names.includes(p.name)) hit.names.push(p.name);
      if (!hit.img && img) { hit.img = img; hit.imgPlace = p.name; }
    } else unique.push({ x: p.x, y: p.y, nums: [i + 1], names: [p.name], img, imgPlace: img ? p.name : undefined });
  });
  // صورة المكان المصغّرة فوق رقمه: دائرة بإطار ذهبي، وخيط رفيع يصلها بالنقطة
  const tr = u * 3.6, tGap = u * 2.2;
  const credits = [...new Map(unique.filter((q) => q.img).map((q) => [q.img!.commons, { ...q.img!, place: q.imgPlace ?? q.names[0] }])).values()];
  const mid = minX + w / 2;
  // مواضع الأسماء: تُزاح عمودياً إن تراكبت مع اسم سابق (تقدير تقريبي لعرض النص)
  const fs = u * 2.1, lh = fs * 1.25;
  const boxes: { x0: number; x1: number; y: number }[] = [];
  // الصور المصغّرة تحجز مكانها كي لا يقع عليها اسم
  unique.forEach((q) => { if (q.img) for (let dy = -2; dy <= 0; dy++) boxes.push({ x0: q.x - tr, x1: q.x + tr, y: q.y - tGap - tr + dy * lh * 0.9 }); });
  const labels = unique.map((q) => {
    const right = q.x < mid;
    const lw = q.names.join(" · ").length * fs * 0.5;
    const x = q.x + (right ? u * 2.4 : -u * 2.4);
    const x0 = right ? x : x - lw, x1 = right ? x + lw : x;
    let y = q.y;
    for (let k = 0; k < 8 && boxes.some((b) => b.x0 < x1 && x0 < b.x1 && Math.abs(b.y - y) < lh); k++) y += lh * (k % 2 ? -(k + 1) : k + 1);
    boxes.push({ x0, x1, y });
    return { x, y, right };
  });
  // كل مرحلة منحنى مستقلّ ينحني يمين اتجاه السير، فالذهاب والعودة بين مدينتين لا يتراكبان
  // (كان تراكبهما مع حركة الخط المتقطّع في اتجاهين متعاكسين يُظهر الخط مرتعشاً)
  const legs = pts.slice(1).map((q, i) => {
    const a = pts[i], dx = q.x - a.x, dy = q.y - a.y, len = Math.hypot(dx, dy);
    if (len < u * 0.5) return null;
    const bend = Math.min(len * 0.18, u * 8);
    const mx = (a.x + q.x) / 2 - (dy / len) * bend, my = (a.y + q.y) / 2 + (dx / len) * bend;
    return `M${a.x.toFixed(2)} ${a.y.toFixed(2)}Q${mx.toFixed(2)} ${my.toFixed(2)} ${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
  }).filter(Boolean) as string[];
  const dash = u * 2;

  return (
    <figure className="pp-map">
      <svg viewBox={`${minX.toFixed(2)} ${minY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`} role="img" aria-label={`خريطة رحلات ${name}`}>
        <rect x={minX} y={minY} width={w} height={h} className="pp-map-sea" />
        <use href="/maps/world-land.svg#land" className="pp-map-land" />
        {legs.map((d, i) => (
          <path key={i} d={d} className="pp-map-route" style={{ strokeWidth: u * 0.35, strokeDasharray: `${u * 1.2} ${u * 0.8}`, "--dash": `${dash.toFixed(3)}px` } as CSSProperties} />
        ))}
        <defs>
          {unique.map((q, k) => q.img && (
            <clipPath key={k} id={`pp-thumb-${k}`}><circle cx={q.x} cy={q.y - tGap - tr} r={tr} /></clipPath>
          ))}
        </defs>
        {unique.map((q, k) => q.img && (
          <g key={`t${k}`} className="pp-map-thumb">
            <title>{q.names.join(" · ")}</title>
            <line x1={q.x} y1={q.y - u * 1.4} x2={q.x} y2={q.y - tGap} style={{ strokeWidth: u * 0.3 }} />
            <circle cx={q.x} cy={q.y - tGap - tr} r={tr + u * 0.45} className="pp-map-thumb-ring" />
            <image
              href={commonsImage(q.img.commons, 160)}
              x={q.x - tr} y={q.y - tGap - tr * 2} width={tr * 2} height={tr * 2}
              preserveAspectRatio="xMidYMid slice" clipPath={`url(#pp-thumb-${k})`}
            />
          </g>
        ))}
        {unique.map((q, k) => (
          <g key={q.nums.join("-")} className="pp-map-pt">
            {q.nums.length > 1 ? (() => {
              // نقطة تجمع أكثر من محطة: شارة عريضة مكتوب فيها «١ و٤» بدل فاصلة تُقرأ صفراً
              const txt = q.nums.length > 3 ? `${arabicNumber(q.nums[0])} … ${arabicNumber(q.nums.at(-1)!)}` : q.nums.map(arabicNumber).join(" و");
              const pw = u * (1.6 + txt.length * 0.62), ph = u * 2.5;
              return (
                <>
                  <rect x={q.x - pw / 2 - u * 0.5} y={q.y - ph / 2 - u * 0.5} width={pw + u} height={ph + u} rx={ph / 2 + u * 0.5} className="pp-map-halo" />
                  <rect x={q.x - pw / 2} y={q.y - ph / 2} width={pw} height={ph} rx={ph / 2} />
                  <text x={q.x} y={q.y} dy="0.36em" style={{ fontSize: u * 1.3 }}>{txt}</text>
                </>
              );
            })() : (
              <>
                <circle cx={q.x} cy={q.y} r={u * 1.9} className="pp-map-halo" />
                <circle cx={q.x} cy={q.y} r={u * 1.35} />
                <text x={q.x} y={q.y} dy="0.36em" style={{ fontSize: u * 1.6 }}>{arabicNumber(q.nums[0])}</text>
              </>
            )}
            {/* اسم المكان بجوار النقطة: يمينها في نصف الخريطة الأيسر، ويسارها في الأيمن */}
            <text
              x={labels[k].x}
              y={labels[k].y}
              dy="0.36em"
              className={`pp-map-label ${labels[k].right ? "pp-map-label-r" : "pp-map-label-l"}`}
              style={{ fontSize: fs, strokeWidth: u * 0.55 }}
            >
              {q.names.join(" · ")}
            </text>
          </g>
        ))}
      </svg>
      <ol className="pp-map-legend">
        {journeys.map((j, i) => (
          <li key={i}>
            <span className="pp-map-num">{arabicNumber(i + 1)}</span>
            <span>
              <strong>{j.name}</strong>
              {(j.from || j.to) && <span className="pp-map-years"> {j.from && j.to && j.from !== j.to ? `${D(j.from)}–${D(j.to)}` : D((j.from ?? j.to)!)}م</span>}
              {j.note && <span className="pp-map-note"> — {j.note}</span>}
            </span>
          </li>
        ))}
      </ol>
      <figcaption>
        الخريطة تقريبية، واليابسة من بيانات Natural Earth (ملكية عامة).
        {!!credits.length && (
          <> صور الأماكن من ويكيميديا كومنز:{" "}
            {credits.map((c, i) => (
              <span key={c.commons}>{i ? "، " : ""}<a href={commonsPage(c.commons)} target="_blank" rel="noopener noreferrer">{c.place}</a> ({c.license}{c.author ? ` — ${c.author}` : ""})</span>
            ))}.
          </>
        )}
      </figcaption>
    </figure>
  );
}
