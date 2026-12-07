#!/usr/bin/env node
/**
 * يتحقق من سلامة ملفات الكتب قبل البناء:
 * الحقول الأساسية، وجود الصور والصوت، صحة مواضع الكلمات وترتيب التوقيت.
 * الاستخدام: npm run validate
 */
import { access } from "node:fs/promises";
import path from "node:path";
import { readdir } from "node:fs/promises";
import { BOOKS_DIR, PUBLIC_DIR, listBooks, pageFile, readJson, tokenize } from "./lib.mjs";

const errors = [];
const warnings = [];
const exists = (p) => access(p).then(() => true, () => false);
const publicPath = (src) => path.join(PUBLIC_DIR, src.replace(/^\//, ""));

for (const slug of await listBooks()) {
  const where = (m) => `${slug}: ${m}`;
  let book;
  try { book = await readJson(path.join(BOOKS_DIR, slug, "book.json")); }
  catch (e) { errors.push(where(`book.json غير صالح (${e.message})`)); continue; }
  if (book.slug !== slug) errors.push(where(`slug في book.json (${book.slug}) لا يطابق اسم المجلد`));
  for (const f of ["title", "author", "description", "cover"]) if (!book[f]) errors.push(where(`الحقل ${f} مفقود`));
  const SHELF_IDS = ["books", "poetry", "reflections", "art"]; // يطابق src/lib/shelves.ts
  if (book.shelf && !SHELF_IDS.includes(book.shelf)) errors.push(where(`الرفّ غير معروف: ${book.shelf}`));
  if (book.cover?.src && !(await exists(publicPath(book.cover.src)))) errors.push(where(`الغلاف غير موجود: ${book.cover.src}`));
  // الصفحات = ما في book.json أولاً ثم أي ملف جديد في pages/ (يطابق listPageIds في src/lib/books.ts)
  const pageFiles = (await readdir(path.join(BOOKS_DIR, slug, "pages")).catch(() => []))
    .filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  const missing = (book.pages ?? []).filter((id) => !pageFiles.includes(id));
  if (missing.length) warnings.push(where(`صفحات مذكورة في book.json وملفاتها غير موجودة (ستُتجاهل): ${missing.join("، ")}`));
  if (!pageFiles.length) warnings.push(where("لا توجد صفحات بعد"));
  for (const id of pageFiles) {
    const at = (m) => where(`صفحة ${id}: ${m}`);
    let page;
    try { page = await readJson(pageFile(slug, id)); }
    catch (e) { errors.push(at(`ملف غير صالح (${e.message})`)); continue; }
    if (typeof page.text !== "string" || !page.text.trim()) errors.push(at("النص فارغ"));
    if (page.image?.src && !(await exists(publicPath(page.image.src)))) errors.push(at(`الصورة غير موجودة: ${page.image.src}`));
    if (page.audio?.src && !(await exists(publicPath(page.audio.src)))) errors.push(at(`الصوت غير موجود: ${page.audio.src}`));
    const words = page.timing?.words ?? [];
    if (page.audio?.src && !words.length) warnings.push(at("لا يوجد توقيت للكلمات؛ لن يعمل التظليل المتزامن"));
    // إن عُدّل النص بعد توليد الصوت لا تعود المواضع تطابق الكلمات؛ الموقع يُسقط التوقيت حينها
    // (يبقى الصوت بلا تظليل)، فهذا تنبيه لا خطأ يوقف النشر.
    const tokens = new Set(tokenize(page.text ?? "").map(([a, b]) => `${a}:${b}`));
    if (words.length && !words.every(([from, to]) => tokens.has(`${from}:${to}`)))
      warnings.push(at("النص تغيّر بعد توليد الصوت؛ تظليل الكلمات معطّل لهذه الصفحة حتى يُعاد توليد الإلقاء"));
    else {
      let prevStart = -1;
      for (const [i, [, , start, end]] of words.entries()) {
        if (!(start >= prevStart && end >= start)) { errors.push(at(`توقيت الكلمة ${i} غير مرتب`)); break; }
        prevStart = start;
      }
    }
    if (page.audio?.duration && words.length && words.at(-1)[3] > page.audio.duration + 0.5)
      warnings.push(at("توقيت آخر كلمة يتجاوز مدة الصوت"));
  }
}

// ——— روابط الصفحات القديمة: content/legacy-pages.json ———
try {
  const legacy = await readJson(path.join(path.dirname(BOOKS_DIR), "legacy-pages.json"));
  for (const [slug, m] of Object.entries(legacy))
    for (const [from, to] of Object.entries(m))
      if (!(await exists(pageFile(slug, to)))) errors.push(`legacy-pages: ${slug} ${from} ← ${to} صفحة غير موجودة`);
      else if (await exists(pageFile(slug, from))) warnings.push(`legacy-pages: ${slug} ${from} صفحة موجودة فعلاً؛ لن يُحوَّل رابطها`);
} catch (e) { if (e.code !== "ENOENT") errors.push(`legacy-pages.json غير صالح (${e.message})`); }

// ——— رفّ الرسم: content/art/<slug>.json ———
const ART_DIR = path.join(path.dirname(BOOKS_DIR), "art");
for (const f of (await readdir(ART_DIR).catch(() => [])).filter((f) => f.endsWith(".json"))) {
  const slug = f.slice(0, -5);
  const where = (m) => `art/${slug}: ${m}`;
  let art;
  try { art = await readJson(path.join(ART_DIR, f)); }
  catch (e) { errors.push(where(`ملف غير صالح (${e.message})`)); continue; }
  if (art.slug !== slug) errors.push(where(`slug (${art.slug}) لا يطابق اسم الملف`));
  for (const k of ["title", "date", "year", "summary", "description"]) if (!art[k]) errors.push(where(`الحقل ${k} مفقود`));
  if (!art.artist?.name) errors.push(where("اسم الرسّام مفقود"));
  if (!(art.image?.commons || art.image?.src) || !art.image?.alt) errors.push(where("بيانات الصورة ناقصة (صورة مرفوعة أو اسم ملف كومنز، مع وصف الصورة)"));
  if (art.image?.src && !(await exists(publicPath(art.image.src)))) errors.push(where(`الصورة غير موجودة: ${art.image.src}`));
  if (art.image?.aspect != null && !(art.image.aspect > 0.2 && art.image.aspect < 5)) errors.push(where("نسبة أبعاد الصورة aspect غير صحيحة"));
}

// ——— إعدادات الموقع: content/site/settings.json ———
try {
  const settings = await readJson(path.join(path.dirname(BOOKS_DIR), "site", "settings.json"));
  const m = settings.music ?? {};
  if (m.src && !(await exists(publicPath(m.src)))) errors.push(`الإعدادات: ملف الموسيقى غير موجود: ${m.src}`);
  if (m.volume != null && !(m.volume >= 0 && m.volume <= 100)) errors.push("الإعدادات: مستوى الموسيقى يجب أن يكون بين 0 و100");
} catch (e) { errors.push(`الإعدادات: content/site/settings.json غير صالح (${e.message})`); }

warnings.forEach((w) => console.warn("⚠", w));
if (errors.length) {
  errors.forEach((e) => console.error("✗", e));
  process.exit(1);
}
console.log("✓ المحتوى سليم");
