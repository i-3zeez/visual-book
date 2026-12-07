import type { Person } from "@/lib/people-types";
import { arabicNumber } from "@/lib/text";

/**
 * خريطة الرحلات: يابسة العالم (Natural Earth، ملكية عامة) بإسقاط متساوي المسافات،
 * مقصوصة على مكان الرحلات، وفوقها خط الرحلة ونقاط مرقّمة. بلا خرائط خارجية.
 */
export function JourneyMap({ journeys, name }: { journeys: NonNullable<Person["journeys"]>; name: string }) {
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
  const unique: { x: number; y: number; nums: number[] }[] = [];
  pts.forEach((p, i) => {
    const hit = unique.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < u * 1.2);
    if (hit) hit.nums.push(i + 1); else unique.push({ x: p.x, y: p.y, nums: [i + 1] });
  });
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("");

  return (
    <figure className="pp-map">
      <svg viewBox={`${minX.toFixed(2)} ${minY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`} role="img" aria-label={`خريطة رحلات ${name}`}>
        <rect x={minX} y={minY} width={w} height={h} className="pp-map-sea" />
        <use href="/maps/world-land.svg#land" className="pp-map-land" />
        <path d={path} className="pp-map-route" style={{ strokeWidth: u * 0.35, strokeDasharray: `${u * 1.2} ${u * 0.8}` }} />
        {unique.map((q) => (
          <g key={q.nums.join("-")} className="pp-map-pt">
            <circle cx={q.x} cy={q.y} r={u * 1.9} className="pp-map-halo" />
            <circle cx={q.x} cy={q.y} r={u * 1.35} />
            <text x={q.x} y={q.y} dy="0.36em" style={{ fontSize: u * (q.nums.length > 1 ? 1.15 : 1.6) }}>
              {q.nums.length > 1 ? `${arabicNumber(q.nums[0])}…` : arabicNumber(q.nums[0])}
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
              {(j.from || j.to) && <span className="pp-map-years"> {j.from === j.to || !j.to ? j.from : `${j.from}–${j.to}`}م</span>}
              {j.note && <span className="pp-map-note"> — {j.note}</span>}
            </span>
          </li>
        ))}
      </ol>
      <figcaption>الخريطة تقريبية، واليابسة من بيانات Natural Earth (ملكية عامة).</figcaption>
    </figure>
  );
}
