// يولّد صورة مشاركة الرابط (Open Graph) من شعار مَرقوم: public/og.jpg بمقاس 1200×630.
// التشغيل: node scripts/generate-og-image.mjs  (يحتاج playwright المثبّت في البيئة)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const font = (p) => readFileSync(join(root, "node_modules/@fontsource", p)).toString("base64");
const ruqaa = font("aref-ruqaa/files/aref-ruqaa-arabic-700-normal.woff2");

const rays = Array.from({ length: 32 }, (_, i) => {
  const a = (((i * 360) / 32 + 5.6) * Math.PI) / 180;
  const long = i % 2 === 0;
  const r2 = long ? 140 : 95;
  return `<line x1="${40 * Math.cos(a)}" y1="${40 * Math.sin(a)}" x2="${r2 * Math.cos(a)}" y2="${r2 * Math.sin(a)}" stroke-width="${long ? 3 : 1.8}" stroke-linecap="round" opacity="0.55"/>`;
}).join("");

const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face { font-family: Ruqaa; src: url(data:font/woff2;base64,${ruqaa}) format("woff2"); font-weight: 700; }
html, body { margin: 0; }
.card { width: 1200px; height: 630px; position: relative; overflow: hidden;
  background: radial-gradient(ellipse 60% 75% at 50% 42%, #1b2a47 0%, #111b2f 45%, #0a101c 100%);
  display: flex; flex-direction: column; align-items: center; justify-content: center; }
.frame { position: absolute; inset: 22px; border: 1.5px solid rgba(201,164,92,.45); border-radius: 6px; }
.frame::after { content: ""; position: absolute; inset: 8px; border: 1px solid rgba(201,164,92,.2); border-radius: 3px; }
.mark { position: relative; width: 230px; height: 230px; margin-top: -6px; margin-bottom: 26px; }
.mark svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.rays { transform: scale(1.3); }
.name { font-family: Ruqaa; font-weight: 700; font-size: 128px; line-height: 1; color: #e3c27f; margin-top: 4px;
  text-shadow: 0 2px 18px rgba(201,164,92,.35); }
.sub { font-family: Georgia, serif; font-size: 25px; letter-spacing: .5em; color: rgba(232,207,150,.75); margin-top: 22px; padding-left: .5em; direction: ltr; }
</style></head><body><div class="card"><div class="frame"></div>
<div class="mark">
  <svg class="rays" viewBox="-150 -150 300 300" stroke="#c9a45c"><defs><radialGradient id="g"><stop offset="0" stop-color="#c9a45c" stop-opacity=".5"/><stop offset="1" stop-color="#c9a45c" stop-opacity="0"/></radialGradient></defs><circle r="150" fill="url(#g)" stroke="none"/>${rays}</svg>
  <svg viewBox="0 0 64 64"><g transform="translate(32 32)" fill="none" stroke="#e3c27f" stroke-width="2.6"><rect x="-19" y="-19" width="38" height="38"/><rect x="-19" y="-19" width="38" height="38" transform="rotate(45)"/><circle r="13" stroke-width="1.2" opacity=".6"/></g><path d="M32 22.65 L38.8 32 L32 41.35 L25.2 32 Z" fill="#f0d9a4"/></svg>
</div>
<div class="name">مَرقوم</div>
<div class="sub">MARQOM</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.locator(".card").screenshot({ path: join(root, "public/og.jpg"), type: "jpeg", quality: 90 });
await browser.close();
console.log("wrote public/og.jpg");
