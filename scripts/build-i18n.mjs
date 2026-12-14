/**
 * يولّد قاموس وضع الإنجليزية public/i18n/en.json (طلب المالك 13 ديسمبر 2026):
 * 1) content/i18n/ui.json: ترجمة نصوص الواجهة (عربي ← إنجليزي) — تُكتب يدوياً.
 * 2) content/i18n/content-*.json: ترجمات نصوص المحتوى الوصفي (السير، العلوم...) بنفس الشكل.
 * 3) أسماء وعناوين لها مقابل لاتيني في المحتوى نفسه (nameLatin, titleEn, titleLatin,
 *    originalTitle, titleOriginal) فيظهر الاسم الأجنبي بدل العربي ويختفي التكرار.
 * 4) content/i18n/patterns.json: أنماط لنصوص فيها متغيّر.
 * المفاتيح تُطبَّع كما في Translator.tsx (بلا تشكيل، أرقام غربية، مسافات موحّدة).
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const C = (...p) => path.join(ROOT, "content", ...p);
const DIA = /[ً-ٰٟـ‌-‏⁦-⁩︎️]/g;
const INDIC = /[٠-٩۰-۹]/g;
const AR = /[؀-ۿ]/;
const key = (s) => s.replace(DIA, "").replace(INDIC, (c) => String((c.charCodeAt(0) & 0xf) % 10)).replace(/\s+/g, " ").trim();
// لاتيني فقط: العناوين الروسية واليونانية واليابانية والصينية لا تُعرض للقارئ الإنجليزي (لها ترجمة يدوية في content/i18n/titles.json)
const latin = (s) => typeof s === "string" && /[A-Za-zÀ-ž]/.test(s) && !AR.test(s) && !/[\u0370-\u03FF\u1F00-\u1FFF\u0400-\u04FF\u0590-\u05FF\u0900-\u097F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/.test(s);

const d = new Map();
const add = (ar, en, force = false) => {
  // الترجمات اليدوية تُحفظ كما هي (قد تكون فارغة عمداً، مثل «م» بعد السنة)
  if (typeof ar !== "string" || typeof en !== "string" || !AR.test(ar) || (!force && !en.trim())) return;
  const k = key(ar);
  if (!k || (!force && d.has(k))) return;
  d.set(k, force ? en : en.trim());
};

// 3) المقابلات اللاتينية من المحتوى
const PAIRS = [["name", ["nameLatin"]], ["fullName", ["nameLatin"]], ["title", ["titleEn", "titleLatin", "originalTitle", "titleOriginal"]]];
function scan(v) {
  if (Array.isArray(v)) return v.forEach(scan);
  if (!v || typeof v !== "object") return;
  for (const [a, bs] of PAIRS) for (const b of bs) if (latin(v[b])) { add(v[a], v[b]); break; }
  Object.values(v).forEach(scan);
}
function walkDir(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "pages" && e.name !== "i18n") walkDir(p); }
    else if (e.name.endsWith(".json")) { try { scan(JSON.parse(fs.readFileSync(p, "utf8"))); } catch { /* ليس JSON */ } }
  }
}

// 1 و2) الترجمات اليدوية تغلب المستخرَجة
const i18nDir = C("i18n");
const manual = fs.existsSync(i18nDir) ? fs.readdirSync(i18nDir).filter((f) => f.endsWith(".json") && f !== "patterns.json").sort() : [];
for (const f of manual) for (const [ar, en] of Object.entries(JSON.parse(fs.readFileSync(path.join(i18nDir, f), "utf8")))) add(ar, en, true);
walkDir(path.join(ROOT, "content"));

// أسماء البلدان (Flag.tsx وأي قائمة بلدان تأتي من Intl بالعربية)
const arNames = new Intl.DisplayNames(["ar"], { type: "region" });
const enNames = new Intl.DisplayNames(["en"], { type: "region" });
for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
  const code = String.fromCharCode(a, b);
  try { const ar = arNames.of(code), en = enNames.of(code); if (ar && en && ar !== code) add(ar, en); } catch { /* رمز غير معروف */ }
}

const patFile = path.join(i18nDir, "patterns.json");
const p = fs.existsSync(patFile) ? JSON.parse(fs.readFileSync(patFile, "utf8")) : [];
for (const [re] of p) new RegExp(re); // يفشل البناء إن كان نمط معطوباً

const out = path.join(ROOT, "public", "i18n");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "en.json"), JSON.stringify({ d: Object.fromEntries(d), p }));
// القواميس الطويلة بالقسم: content/i18n/long/<قسم>.json ← public/i18n/en-<قسم>.json
const longDir = C("i18n", "long");
let longN = 0;
if (fs.existsSync(longDir)) for (const f of fs.readdirSync(longDir).filter((x) => x.endsWith(".json")).sort()) {
  const sec = {};
  for (const [ar, en] of Object.entries(JSON.parse(fs.readFileSync(path.join(longDir, f), "utf8")))) {
    if (typeof en !== "string" || !AR.test(ar)) continue;
    const k = key(ar);
    if (k && !d.has(k)) { sec[k] = en; longN++; }
  }
  fs.writeFileSync(path.join(out, `en-${f.replace(/\.json$/, "")}.json`), JSON.stringify(sec));
}
console.log(`i18n: ${d.size} entries, ${p.length} patterns, ${longN} long`);
