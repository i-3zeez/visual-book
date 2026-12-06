#!/usr/bin/env node
/**
 * يتحقق من سلامة ملفات الكتب قبل البناء:
 * الحقول الأساسية، وجود الصور والصوت، صحة مواضع الكلمات وترتيب التوقيت.
 * الاستخدام: npm run validate
 */
import { access } from "node:fs/promises";
import path from "node:path";
import { BOOKS_DIR, PUBLIC_DIR, listBooks, pageFile, readJson } from "./lib.mjs";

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
  for (const f of ["title", "author", "description", "cover", "pages"]) if (!book[f]) errors.push(where(`الحقل ${f} مفقود`));
  const SHELF_IDS = ["books", "poetry", "reflections", "art"]; // يطابق src/lib/shelves.ts
  if (book.shelf && !SHELF_IDS.includes(book.shelf)) errors.push(where(`الرفّ غير معروف: ${book.shelf}`));
  if (book.cover?.src && !(await exists(publicPath(book.cover.src)))) errors.push(where(`الغلاف غير موجود: ${book.cover.src}`));
  for (const id of book.pages ?? []) {
    const at = (m) => where(`صفحة ${id}: ${m}`);
    let page;
    try { page = await readJson(pageFile(slug, id)); }
    catch (e) { errors.push(at(`ملف غير صالح (${e.message})`)); continue; }
    if (typeof page.text !== "string" || !page.text.trim()) errors.push(at("النص فارغ"));
    if (page.image?.src && !(await exists(publicPath(page.image.src)))) errors.push(at(`الصورة غير موجودة: ${page.image.src}`));
    if (page.audio?.src && !(await exists(publicPath(page.audio.src)))) errors.push(at(`الصوت غير موجود: ${page.audio.src}`));
    const words = page.timing?.words ?? [];
    if (page.audio?.src && !words.length) warnings.push(at("لا يوجد توقيت للكلمات؛ لن يعمل التظليل المتزامن"));
    let prevTo = 0, prevStart = -1;
    for (const [i, w] of words.entries()) {
      const [from, to, start, end] = w;
      if (!(from >= prevTo && to > from && to <= page.text.length)) { errors.push(at(`مواضع الكلمة ${i} غير صحيحة`)); break; }
      if (!(start >= prevStart && end >= start)) { errors.push(at(`توقيت الكلمة ${i} غير مرتب`)); break; }
      prevTo = to; prevStart = start;
    }
    if (page.audio?.duration && words.length && words.at(-1)[3] > page.audio.duration + 0.5)
      warnings.push(at("توقيت آخر كلمة يتجاوز مدة الصوت"));
  }
}
warnings.forEach((w) => console.warn("⚠", w));
if (errors.length) {
  errors.forEach((e) => console.error("✗", e));
  process.exit(1);
}
console.log("✓ المحتوى سليم");
