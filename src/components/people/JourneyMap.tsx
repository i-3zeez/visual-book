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
  // الأماكن المتقاربة جداً (فيينا وهايليغنشتات مثلاً) تُجمع في نقطة واحدة وتُكتب أسماؤها معاً
  const unique: { x: number; y: number; nums: number[]; names: string[] }[] = [];
  pts.forEach((p, i) => {
    const hit = unique.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < u * 3.2);
    if (hit) {
      hit.nums.push(i + 1);
      if (!hit.names.includes(p.name)) hit.names.push(p.name);
    } else unique.push({ x: p.x, y: p.y, nums: [i + 1], names: [p.name] });
  });
  const mid = minX + w / 2;
  // مواضع الأسماء: تُزاح عمودياً إن تراكبت مع اسم سابق (تقدير تقريبي لعرض النص)
  const fs = u * 2.1, lh = fs * 1.25;
  const boxes: { x0: number; x1: number; y: number }[] = [];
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
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("");

  return (
    <figure className="pp-map">
      <svg viewBox={`${minX.toFixed(2)} ${minY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`} role="img" aria-label={`خريطة رحلات ${name}`}>
        <rect x={minX} y={minY} width={w} height={h} className="pp-map-sea" />
        <use href="/maps/world-land.svg#land" className="pp-map-land" />
        <path d={path} className="pp-map-route" style={{ strokeWidth: u * 0.35, strokeDasharray: `${u * 1.2} ${u * 0.8}` }} />
        {unique.map((q, k) => (
          <g key={q.nums.join("-")} className="pp-map-pt">
            <circle cx={q.x} cy={q.y} r={u * 1.9} className="pp-map-halo" />
            <circle cx={q.x} cy={q.y} r={u * 1.35} />
            <text x={q.x} y={q.y} dy="0.36em" style={{ fontSize: u * (q.nums.length > 1 ? 1.05 : 1.6) }}>
              {q.nums.length > 2 ? `${arabicNumber(q.nums[0])}+` : q.nums.map(arabicNumber).join("،")}
            </text>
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
