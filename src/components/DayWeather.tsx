"use client";

import { useEffect, useState } from "react";

/**
 * حالة الجو عند الزائر بجانب اسم اليوم في لوحة الساعة: درجة الحرارة وأيقونة (شمس، غيمة، مطر…) ووصف الحالة تحتها.
 * - الموقع التقريبي من عنوان الـIP (get.geojs.io) بلا نافذة إذن، وإن تعذّر فمن المنطقة الزمنية للجهاز.
 * - الطقس من Open-Meteo: مجاني بلا مفتاح، يطلبه المتصفّح مباشرة فلا يستهلك دوال Netlify.
 * - يُحفظ في sessionStorage نصف ساعة، ويختفي بهدوء إن فشل أي شيء.
 */

type Kind = "sun" | "sun-cloud" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm";
type Weather = { t: number; code: number; day: boolean; at: number };

const CACHE_KEY = "marqom-weather";
const TTL = 30 * 60 * 1000;

/** احتياط إن تعذّر تحديد الموقع من الـIP: عاصمة/مدينة المنطقة الزمنية */
const ZONE_COORDS: Record<string, [number, number]> = {
  "Asia/Riyadh": [24.71, 46.68], "Asia/Dubai": [25.2, 55.27], "Asia/Kuwait": [29.37, 47.98],
  "Asia/Qatar": [25.29, 51.53], "Asia/Bahrain": [26.23, 50.59], "Asia/Muscat": [23.59, 58.41],
  "Asia/Aden": [12.79, 45.02], "Asia/Baghdad": [33.31, 44.36], "Asia/Damascus": [33.51, 36.29],
  "Asia/Beirut": [33.89, 35.5], "Asia/Amman": [31.95, 35.93], "Africa/Cairo": [30.04, 31.24],
  "Africa/Khartoum": [15.5, 32.56], "Africa/Tripoli": [32.89, 13.19], "Africa/Tunis": [36.81, 10.18],
  "Africa/Algiers": [36.75, 3.06], "Africa/Casablanca": [33.57, -7.59], "Europe/London": [51.51, -0.13],
  "Europe/Paris": [48.86, 2.35], "Europe/Berlin": [52.52, 13.4], "Europe/Istanbul": [41.01, 28.98],
  "America/New_York": [40.71, -74.01], "America/Chicago": [41.88, -87.63], "America/Los_Angeles": [34.05, -118.24],
};

/** رموز WMO التي يعيدها Open-Meteo → نوع الأيقونة ووصفها */
function describe(code: number, day: boolean): [Kind, string] {
  if (code === 0) return ["sun", day ? "مشمس" : "صافٍ"];
  if (code === 1) return ["sun", day ? "مشمس غالباً" : "صافٍ غالباً"];
  if (code === 2) return ["sun-cloud", "غائم جزئياً"];
  if (code === 3) return ["cloud", "غائم"];
  if (code === 45 || code === 48) return ["fog", "ضباب"];
  if (code >= 51 && code <= 57) return ["drizzle", "رذاذ"];
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return ["rain", "ماطر"];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ["snow", "ثلج"];
  if (code >= 95) return ["storm", "عاصفة رعدية"];
  return ["cloud", "غائم"];
}

async function getJson(url: string) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally {
    clearTimeout(id);
  }
}

async function locate(): Promise<[number, number] | null> {
  try {
    const g = await getJson("https://get.geojs.io/v1/ip/geo.json");
    const lat = Number(g?.latitude), lon = Number(g?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon) && (lat || lon)) return [lat, lon];
  } catch { /* نجرّب المنطقة الزمنية */ }
  try {
    return ZONE_COORDS[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? null;
  } catch {
    return null;
  }
}

async function loadWeather(): Promise<Weather | null> {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "null") as Weather | null;
    if (c && Date.now() - c.at < TTL) return c;
  } catch { /* تجاهل */ }
  const pos = await locate();
  if (!pos) return null;
  const [lat, lon] = pos.map((n) => n.toFixed(2));
  const d = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=auto`,
  );
  const cur = d?.current;
  if (!cur || typeof cur.temperature_2m !== "number") return null;
  const w: Weather = { t: Math.round(cur.temperature_2m), code: Number(cur.weather_code) || 0, day: cur.is_day !== 0, at: Date.now() };
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(w)); } catch { /* تجاهل */ }
  return w;
}

const CLOUD = "M7 18.5h9.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 7.3 10.6 4 4 0 0 0 7 18.5Z";

function WeatherIcon({ kind, day }: { kind: Kind; day: boolean }) {
  const sky = day ? (
    <g className="wx-sun">
      <circle cx="12" cy="12" r="4" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="12" y1="3.2" x2="12" y2="5.2" transform={`rotate(${a} 12 12)`} />
      ))}
    </g>
  ) : (
    <path className="wx-moon" d="M15.5 4.5a7.5 7.5 0 1 0 4 12.9A6.5 6.5 0 0 1 15.5 4.5Z" />
  );
  const smallSky = (
    <g transform="translate(-3.2 -3.6) scale(0.72)">{sky}</g>
  );
  const cloud = <path className="wx-cloud" d={CLOUD} />;
  const drops = (n: number) => (
    <g className="wx-rain">
      {Array.from({ length: n }, (_, i) => {
        const x = 8.5 + i * (7 / Math.max(1, n - 1));
        return <line key={i} x1={x} y1="20.3" x2={x - 0.9} y2="22.6" />;
      })}
    </g>
  );
  let body: React.ReactNode;
  switch (kind) {
    case "sun": body = sky; break;
    case "sun-cloud": body = <>{smallSky}{cloud}</>; break;
    case "cloud": body = <g transform="translate(0 -2)">{cloud}</g>; break;
    case "fog": body = <><g transform="translate(0 -4)">{cloud}</g><g className="wx-rain"><line x1="5" y1="18" x2="19" y2="18" /><line x1="7" y1="21" x2="17" y2="21" /></g></>; break;
    case "drizzle": body = <><g transform="translate(0 -3)">{cloud}</g>{drops(2)}</>; break;
    case "rain": body = <><g transform="translate(0 -3)">{cloud}</g>{drops(3)}</>; break;
    case "snow": body = <><g transform="translate(0 -3)">{cloud}</g><g className="wx-snow">{[8.5, 12, 15.5].map((x) => <circle key={x} cx={x} cy="21.4" r="0.9" />)}</g></>; break;
    case "storm": body = <><g transform="translate(0 -3)">{cloud}</g><path className="wx-bolt" d="M12.6 16.5 10.5 20h2.4l-1.3 3.3 3.4-4.6h-2.5l1.4-2.2Z" /></>; break;
  }
  return (
    <svg className="wx-icon" viewBox="0 0 24 24" width="30" height="30" aria-hidden focusable="false">
      {body}
    </svg>
  );
}

export function DayWeather({ digits }: { digits: (s: string) => string }) {
  const [w, setW] = useState<Weather | null>(null);

  useEffect(() => {
    let alive = true;
    loadWeather()
      .then((r) => alive && setW(r))
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!w) return null;
  const [kind, label] = describe(w.code, w.day);
  const temp = digits(String(w.t));
  return (
    <span className="dp-weather" title={`${label} · ${temp}°`} aria-label={`الجو الآن: ${label}، ${temp} درجة`}>
      <span className="dp-wx-col">
        <WeatherIcon kind={kind} day={w.day} />
        <span className="dp-wx-label">{label}</span>
      </span>
      <span className="dp-temp" dir="ltr">{temp}°</span>
    </span>
  );
}
