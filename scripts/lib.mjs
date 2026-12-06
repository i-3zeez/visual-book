// أدوات مشتركة لسكربتات المحتوى (بدون أي اعتماديات خارجية).
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const BOOKS_DIR = path.join(ROOT, "content", "books");
export const PUBLIC_DIR = path.join(ROOT, "public");

export async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}
export async function writeJson(file, data) {
  await writeFile(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}
export async function listBooks() {
  const entries = await readdir(BOOKS_DIR, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
}
export function pageFile(slug, id) {
  return path.join(BOOKS_DIR, slug, "pages", `${id}.json`);
}

/**
 * تقسيم النص إلى كلمات مع مواضعها (بداية/نهاية بالحروف داخل النص الأصلي).
 * يجب أن يطابق الدالة tokenize في src/lib/text.ts.
 */
export function tokenize(text) {
  const out = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
  return out;
}

const DIACRITICS = /[ً-ْٰـ]/g;
const LETTERS = /[ء-يٱ-ۓA-Za-z0-9]/g;

/** وزن تقديري لزمن نطق الكلمة + الوقفة بعدها (بالثواني عند سرعة 1). */
export function wordWeight(word) {
  const clean = word.replace(DIACRITICS, "");
  const letters = (clean.match(LETTERS) || []).length;
  let w = 0.12 + letters * 0.075;
  const last = clean.at(-1);
  if (last === "." || last === "؟" || last === "!") w += 0.65;
  else if (last === "؛" || last === ":") w += 0.4;
  else if (last === "،" || last === ",") w += 0.22;
  return w;
}
