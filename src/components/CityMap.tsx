"use client";

import { useEffect, useRef, useState } from "react";

/**
 * خريطة المدينة التفاعلية: بلاطات OpenStreetMap مع دبابيس المَعالم، بلا مكتبة خارجية.
 * تُحمَّل البلاطات حين تقترب الخريطة من الشاشة فقط. التكبير بالزرّين، والتحريك بالسحب.
 */
type Pin = { name: string; lat: number; lng: number; note?: string };
const TILE = 256;
const lng2x = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const lat2y = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * TILE * 2 ** z;
};

export function CityMap({ center, pins, name }: { center: [number, number]; pins: Pin[]; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [size, setSize] = useState({ w: 800, h: 420 });
  const [z, setZ] = useState(15);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState<number | null>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => { io.disconnect(); ro.disconnect(); };
  }, []);

  const cx = lng2x(center[1], z) - off.x;
  const cy = lat2y(center[0], z) - off.y;
  const left = cx - size.w / 2;
  const top = cy - size.h / 2;
  const tiles: { x: number; y: number; key: string }[] = [];
  if (seen) {
    const n = 2 ** z;
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.w) / TILE); tx++) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + size.h) / TILE); ty++) {
        if (ty < 0 || ty >= n) continue;
        tiles.push({ x: tx, y: ty, key: `${z}/${((tx % n) + n) % n}/${ty}` });
      }
    }
  }
  const zoom = (d: number) => {
    const nz = Math.min(17, Math.max(10, z + d));
    if (nz === z) return;
    setOff((o) => ({ x: o.x * 2 ** (nz - z), y: o.y * 2 ** (nz - z) }));
    setZ(nz);
  };

  return (
    <figure className="city-map">
      <div
        ref={box}
        className="city-map-box"
        role="application"
        aria-label={`خريطة ${name} ومَعالمها`}
        onPointerDown={(e) => { if ((e.target as HTMLElement).closest("button")) return; drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (d) setOff({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }); }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        {tiles.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t.key + t.x} src={`https://tile.openstreetmap.org/${t.key}.png`} alt="" draggable={false} loading="lazy"
            style={{ left: t.x * TILE - left, top: t.y * TILE - top }} className="city-map-tile" referrerPolicy="strict-origin-when-cross-origin" />
        ))}
        {pins.map((p, i) => (
          <button key={i} type="button" className="city-map-pin" data-on={active === i ? "" : undefined}
            style={{ left: lng2x(p.lng, z) - left, top: lat2y(p.lat, z) - top }}
            onClick={() => setActive(active === i ? null : i)} aria-label={p.name}>
            <span className="city-map-dot" aria-hidden><span>{(i + 1).toLocaleString("ar-SA")}</span></span>
            {active === i && <span className="city-map-tip"><b>{p.name}</b>{p.note && <span>{p.note}</span>}</span>}
          </button>
        ))}
        <div className="city-map-zoom">
          <button type="button" onClick={() => zoom(1)} aria-label="تكبير">+</button>
          <button type="button" onClick={() => zoom(-1)} aria-label="تصغير">−</button>
        </div>
      </div>
      <ol className="city-map-list">
        {pins.map((p, i) => (
          <li key={i}><button type="button" onClick={() => { setActive(i); setOff({ x: lng2x(center[1], z) - lng2x(p.lng, z), y: lat2y(center[0], z) - lat2y(p.lat, z) }); }}>
            <span className="city-map-dot" aria-hidden><span>{(i + 1).toLocaleString("ar-SA")}</span></span>{p.name}
          </button></li>
        ))}
      </ol>
      <figcaption className="city-map-credit">بيانات الخريطة © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">مساهمو OpenStreetMap</a></figcaption>
    </figure>
  );
}
