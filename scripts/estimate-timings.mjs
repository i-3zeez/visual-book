#!/usr/bin/env node
/**
 * يولّد توقيتاً تقديرياً لكل كلمة في الصفحة بناءً على مدة الملف الصوتي (audio.duration).
 * مفيد كبداية قبل توفر توقيت دقيق من أداة محاذاة (Forced Alignment).
 *
 * الاستخدام:
 *   npm run timings -- <book-slug> [--force]
 * لن يُستبدل توقيت مصدره ليس "estimated" إلا مع --force.
 */
import { listBooks, pageFile, readJson, writeJson, tokenize, wordWeight, BOOKS_DIR } from "./lib.mjs";
import path from "node:path";

const args = process.argv.slice(2);
const force = args.includes("--force");
const slugs = args.filter((a) => !a.startsWith("--"));
const targets = slugs.length ? slugs : await listBooks();

const LEAD_IN = 0.8; // ثوانٍ صامتة في بداية التسجيل
const TAIL = 1.0;    // ثوانٍ في نهايته

for (const slug of targets) {
  const book = await readJson(path.join(BOOKS_DIR, slug, "book.json"));
  for (const id of book.pages) {
    const file = pageFile(slug, id);
    const page = await readJson(file);
    if (page.timing?.source && page.timing.source !== "estimated" && !force) {
      console.log(`↷ ${slug}/${id}: توقيت ${page.timing.source} موجود، تخطٍّ`);
      continue;
    }
    const tokens = tokenize(page.text);
    const weights = tokens.map(([a, b]) => wordWeight(page.text.slice(a, b)));
    const total = weights.reduce((s, w) => s + w, 0);
    const duration = page.audio?.duration || total + LEAD_IN + TAIL;
    const scale = (duration - LEAD_IN - TAIL) / total;
    let t = LEAD_IN;
    const words = tokens.map(([a, b], i) => {
      const span = weights[i] * scale;
      const start = t;
      // نهاية الكلمة قبل الوقفة التي تليها
      const end = t + Math.max(0.12, span - (span > 0.5 ? 0.25 * span : 0));
      t += span;
      return [a, b, round(start), round(end)];
    });
    page.timing = { source: "estimated", granularity: "word", words };
    await writeJson(file, page);
    console.log(`✓ ${slug}/${id}: ${words.length} كلمة، ${duration.toFixed(1)} ث`);
  }
}
function round(n) {
  return Math.round(n * 1000) / 1000;
}
