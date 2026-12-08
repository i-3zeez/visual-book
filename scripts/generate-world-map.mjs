/**
 * يولّد خريطة العالم المستضافة ذاتياً للخريطة الثقافية: src/data/world-map.json
 * (مسار SVG لكل دولة + رمزها ISO alpha-2 + اسمها العربي + مركزها).
 *
 * المصدر: Natural Earth 1:110m (ملكية عامة) عبر حزمة world-atlas (ISC).
 * لا يحتاجه البناء؛ يُشغَّل يدوياً عند تحديث الخريطة فقط:
 *   npm i --no-save world-atlas@2 d3-geo topojson-client i18n-iso-countries
 *   node scripts/generate-world-map.mjs
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import countries from "i18n-iso-countries";

const require = createRequire(import.meta.url);
countries.registerLocale(require("i18n-iso-countries/langs/ar.json"));
const topo = JSON.parse(await readFile(require.resolve("world-atlas/countries-110m.json"), "utf8"));
const fc = feature(topo, topo.objects.countries);

// حذف القارة القطبية الجنوبية: تأخذ مساحة كبيرة بلا أعلام
fc.features = fc.features.filter((f) => f.id !== "010");

const W = 1000, H = 520;
const projection = geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], fc);
const path = geoPath(projection);

// أسماء عربية أقصر أو أدقّ مما في المكتبة
const NAME_FIX = {
  US: "الولايات المتحدة", GB: "بريطانيا", RU: "روسيا", IR: "إيران", SY: "سوريا", KR: "كوريا الجنوبية",
  KP: "كوريا الشمالية", CZ: "التشيك", PS: "فلسطين", VE: "فنزويلا", BO: "بوليفيا", TZ: "تنزانيا",
  CD: "الكونغو الديمقراطية", CG: "الكونغو", LA: "لاوس", MD: "مولدوفا", VN: "فيتنام", TW: "تايوان",
};
const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => (+n).toFixed(1));

const out = [];
for (const f of fc.features) {
  let code = countries.numericToAlpha2(f.id);
  const nameEn = f.properties.name;
  if (!code) {
    if (nameEn === "Kosovo") code = "XK";
    else if (nameEn === "N. Cyprus") code = "CY";
    else if (nameEn === "Somaliland") code = "SO";
    else continue;
  }
  const d = path(f);
  if (!d) continue;
  const main = mainPolygon(f);
  const [cx, cy] = path.centroid(main);
  const [[x0, y0], [x1, y1]] = path.bounds(main);
  const prev = out.find((c) => c.code === code);
  if (prev) { prev.d += round(d); continue; }
  out.push({
    code,
    name: NAME_FIX[code] ?? countries.getName(code, "ar") ?? nameEn,
    d: round(d),
    c: [Math.round(cx), Math.round(cy)],
    // حدود البرّ الرئيسي للتقريب (حتى لا تجرّ غويانا الفرنسية فرنسا إلى أمريكا الجنوبية)
    b: [Math.round(x0), Math.round(y0), Math.round(x1 - x0), Math.round(y1 - y0)],
  });
}

function mainPolygon(f) {
  // أكبر مضلّع (حتى لا يقع مركز فرنسا أو أمريكا في المحيط)
  if (f.geometry.type !== "MultiPolygon") return f;
  let best = null, area = -1;
  for (const poly of f.geometry.coordinates) {
    const g = { type: "Feature", geometry: { type: "Polygon", coordinates: poly } };
    const a = path.area(g);
    if (a > area) { area = a; best = g; }
  }
  return best;
}

out.sort((a, b) => a.code.localeCompare(b.code));
await mkdir(new URL("../src/data/", import.meta.url), { recursive: true });
await writeFile(new URL("../src/data/world-map.json", import.meta.url),
  JSON.stringify({ width: W, height: H, source: "Natural Earth 1:110m (public domain) via world-atlas", countries: out }));
console.log(out.length, "countries");
