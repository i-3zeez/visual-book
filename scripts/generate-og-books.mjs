// يولّد بطاقة مشاركة الرابط (واتساب، تيليجرام، X…) لكل كتاب: public/og/books/<slug>.jpg بمقاس 1200×630
// الغلاف (cover.svg) يميناً، والعنوان والمؤلف يساراً، وشعار مَرقوم أسفلها. صور SVG لا تعرضها تطبيقات المحادثة، لذلك JPG.
// التشغيل: node scripts/generate-og-books.mjs            (الكتب التي ليس لها بطاقة فقط)
//          node scripts/generate-og-books.mjs --force    (كل الكتب)
//          node scripts/generate-og-books.mjs slug1 slug2 (كتب بعينها)
// كتاب جديد → شغّله ثم أضف الصورة الناتجة للـPR؛ بدونها تظهر صورة الشعار العامة (bookShareImage في src/lib/og.ts).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));
const outDir = join(root, "public/og/books");
mkdirSync(outDir, { recursive: true });

const font = (p) => readFileSync(join(root, "node_modules/@fontsource", p)).toString("base64");
const ruqaa = font("aref-ruqaa/files/aref-ruqaa-arabic-700-normal.woff2");
const amiri = font("amiri/files/amiri-arabic-400-normal.woff2");
const amiriB = font("amiri/files/amiri-arabic-700-normal.woff2");

const shell = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face { font-family: Ruqaa; src: url(data:font/woff2;base64,${ruqaa}) format("woff2"); font-weight: 700; }
@font-face { font-family: Amiri; src: url(data:font/woff2;base64,${amiri}) format("woff2"); font-weight: 400; }
@font-face { font-family: Amiri; src: url(data:font/woff2;base64,${amiriB}) format("woff2"); font-weight: 700; }
html, body { margin: 0; }
.card { width: 1200px; height: 630px; position: relative; overflow: hidden; box-sizing: border-box;
  background: radial-gradient(ellipse 70% 85% at 35% 45%, #1b2a47 0%, #111b2f 50%, #0a101c 100%);
  display: flex; align-items: center; gap: 64px; padding: 0 92px 0 80px; }
.frame { position: absolute; inset: 22px; border: 1.5px solid rgba(201,164,92,.45); border-radius: 6px; }
.frame::after { content: ""; position: absolute; inset: 8px; border: 1px solid rgba(201,164,92,.2); border-radius: 3px; }
.cover { flex: none; width: 320px; height: 480px; border-radius: 6px; overflow: hidden; position: relative;
  box-shadow: 0 18px 40px rgba(0,0,0,.55), 0 0 0 1px rgba(201,164,92,.35); }
.cover img { width: 100%; height: 100%; display: block; object-fit: cover; }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; height: 480px; position: relative; }
.title { font-family: Ruqaa; font-weight: 700; color: #e3c27f; line-height: 1.25; font-size: 92px; }
.subtitle { font-family: Amiri; color: rgba(232,207,150,.85); font-size: 34px; margin-top: 14px; line-height: 1.4; }
.author { font-family: Amiri; font-weight: 700; color: #f3ead6; font-size: 38px; margin-top: 26px; line-height: 1.4; }
.brand { position: absolute; bottom: 0; inset-inline-start: 0; display: flex; align-items: center; gap: 14px;
  font-family: Ruqaa; font-weight: 700; font-size: 40px; color: #e3c27f; }
.brand svg { width: 46px; height: 46px; }
</style></head><body><div class="card"><div class="frame"></div>
<div class="cover"><img id="cover"></div>
<div class="text"><div class="title" id="title"></div><div class="subtitle" id="subtitle"></div><div class="author" id="author"></div>
<div class="brand"><svg viewBox="0 0 64 64"><g transform="translate(32 32)" fill="none" stroke="#e3c27f" stroke-width="2.6"><rect x="-19" y="-19" width="38" height="38"/><rect x="-19" y="-19" width="38" height="38" transform="rotate(45)"/></g><path d="M32 22.65 L38.8 32 L32 41.35 L25.2 32 Z" fill="#f0d9a4"/></svg>مَرقوم</div>
</div></div></body></html>`;

const slugs = (only.length ? only : readdirSync(join(root, "content/books"))).filter((s) => existsSync(join(root, "content/books", s, "book.json")));
const todo = slugs.filter((s) => force || only.length || !existsSync(join(outDir, `${s}.jpg`)));
if (!todo.length) { console.log("كل الكتب لها بطاقات"); process.exit(0); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(shell);
await page.evaluate(() => document.fonts.ready);

let n = 0;
for (const slug of todo) {
  const book = JSON.parse(readFileSync(join(root, "content/books", slug, "book.json"), "utf8"));
  const coverPath = book.cover?.src ? join(root, "public", book.cover.src) : "";
  if (!coverPath || !existsSync(coverPath)) { console.warn(`بلا غلاف: ${slug}`); continue; }
  const mime = coverPath.endsWith(".svg") ? "image/svg+xml" : coverPath.endsWith(".png") ? "image/png" : "image/jpeg";
  const cover = `data:${mime};base64,${readFileSync(coverPath).toString("base64")}`;
  await page.evaluate(({ cover, title, subtitle, author }) => {
    const img = document.getElementById("cover");
    img.src = cover;
    const t = document.getElementById("title");
    t.textContent = title;
    document.getElementById("subtitle").textContent = subtitle;
    document.getElementById("author").textContent = author;
    // العنوان يصغر حتى لا يتجاوز ثلاثة أسطر
    let size = 92;
    t.style.fontSize = `${size}px`;
    while (size > 44 && t.scrollHeight > size * 1.25 * (title.length > 28 ? 3 : 2) + 4) { size -= 4; t.style.fontSize = `${size}px`; }
    return img.decode().catch(() => {});
  }, { cover, title: book.title, subtitle: book.subtitle ?? "", author: book.author ?? "" });
  await page.locator(".card").screenshot({ path: join(outDir, `${slug}.jpg`), type: "jpeg", quality: 72 });
  if (++n % 50 === 0) console.log(`${n}/${todo.length}`);
}
await browser.close();
console.log(`wrote ${n} cards to public/og/books/`);
