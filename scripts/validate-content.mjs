#!/usr/bin/env node
/**
 * يتحقق من سلامة ملفات الكتب قبل البناء:
 * الحقول الأساسية، وجود الصور والصوت، صحة مواضع الكلمات وترتيب التوقيت.
 * الاستخدام: npm run validate
 */
import { access } from "node:fs/promises";
import path from "node:path";
import { readdir } from "node:fs/promises";
import { BOOKS_DIR, PUBLIC_DIR, ROOT, listBooks, pageFile, readJson, tokenize } from "./lib.mjs";
import { COLOR_LABELS, evaluateRights } from "../src/lib/rights-rules.mjs";

const errors = [];
const warnings = [];
const exists = (p) => access(p).then(() => true, () => false);
const publicPath = (src) => path.join(PUBLIC_DIR, src.replace(/^\//, ""));
const rightsReport = [];
// المزاج الثقافي: يطابق MOODS في src/lib/moods.ts
const MOOD_IDS = ["nostalgia",  "solitude",  "serenity",  "sorrow",  "hope",  "contemplation",  "love",  "wisdom",  "exile",  "pride",  "joy",  "wonder",  "loyalty",  "generosity",  "patience",  "loss",  "ambition",  "freedom",  "tenderness",  "revolt",  "anxiety",  "innocence",  "friendship",  "perplexity"];
const checkMoods = (moods, at) => {
  if (moods == null) return;
  if (!Array.isArray(moods)) return errors.push(at("الحقل moods يجب أن يكون قائمة"));
  const bad = moods.filter((m) => !MOOD_IDS.includes(m));
  if (bad.length) errors.push(at(`مزاج غير معروف: ${bad.join("، ")}`));
  if (moods.length > 5) warnings.push(at("أكثر من خمسة أمزجة يُضعف الاقتراح؛ اختر أقربها"));
};

for (const slug of await listBooks()) {
  const where = (m) => `${slug}: ${m}`;
  let book;
  try { book = await readJson(path.join(BOOKS_DIR, slug, "book.json")); }
  catch (e) { errors.push(where(`book.json غير صالح (${e.message})`)); continue; }
  if (book.slug !== slug) errors.push(where(`slug في book.json (${book.slug}) لا يطابق اسم المجلد`));
  for (const f of ["title", "author", "description", "cover"]) if (!book[f]) errors.push(where(`الحقل ${f} مفقود`));
  const SHELF_IDS = ["books", "poetry", "art"]; // يطابق src/lib/shelves.ts
  if (book.shelf && !SHELF_IDS.includes(book.shelf)) errors.push(where(`الرفّ غير معروف: ${book.shelf}`));
  {
    // أقسام رفّ الكتب (src/lib/shelves.ts): كل كتاب في رفّ الكتب له قسم معروف
    const BOOK_SECTIONS = ["biography", "history", "philosophy", "novels", "adab", "essays"];
    if ((book.shelf ?? "books") === "books" && !BOOK_SECTIONS.includes(book.section)) errors.push(where(`قسم رفّ الكتب مفقود أو غير معروف (section): ${book.section ?? "—"}`));
    // رفّ الشعر: بلا section = «الشعر العربي»، و"world" = «الشعر العالمي»
    if (book.shelf === "poetry" && book.section !== undefined && !["classics", "world"].includes(book.section)) errors.push(where(`قسم رفّ الشعر غير معروف (section): ${book.section}`));
  }
  checkMoods(book.moods, where);
  // ——— حقوق الملكية الفكرية: العمل غير المعتمد لا يُبنى في الموقع (src/lib/books.ts → getBook) ———
  const rights = evaluateRights(book);
  rights.problems.forEach((p) => errors.push(where(`الحقوق: ${p}`)));
  for (const d of book.rights?.documents ?? []) {
    if (!d?.file) continue;
    const rel = d.file.replace(/^\//, "");
    if (!rel.startsWith("content/rights-documents/")) errors.push(where(`الحقوق: المستند «${d.title}» يجب أن يكون في content/rights-documents/ (لا في public حتى لا يُنشر)`));
    else if (!(await exists(path.join(ROOT, rel)))) errors.push(where(`الحقوق: ملف المستند غير موجود: ${d.file}`));
  }
  rightsReport.push({ slug, title: book.title, rights });
  if (book.cover?.src && !(await exists(publicPath(book.cover.src)))) errors.push(where(`الغلاف غير موجود: ${book.cover.src}`));
  // الصفحات = ما في book.json أولاً ثم أي ملف جديد في pages/ (يطابق listPageIds في src/lib/books.ts)
  const pageFiles = (await readdir(path.join(BOOKS_DIR, slug, "pages")).catch(() => []))
    .filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  const missing = (book.pages ?? []).filter((id) => !pageFiles.includes(id));
  if (missing.length) warnings.push(where(`صفحات مذكورة في book.json وملفاتها غير موجودة (ستُتجاهل): ${missing.join("، ")}`));
  if (!pageFiles.length) warnings.push(where("لا توجد صفحات بعد"));
  const seenImages = new Map(); // لا تتكرّر صورة داخل الكتاب الواحد
  for (const id of pageFiles) {
    const at = (m) => where(`صفحة ${id}: ${m}`);
    let page;
    try { page = await readJson(pageFile(slug, id)); }
    catch (e) { errors.push(at(`ملف غير صالح (${e.message})`)); continue; }
    if (typeof page.text !== "string" || !page.text.trim()) errors.push(at("النص فارغ"));
    checkMoods(page.moods, at);
    if (page.image?.src) {
      if (seenImages.has(page.image.src)) errors.push(at(`الصورة مكرّرة (مستعملة في الصفحة ${seenImages.get(page.image.src)})`));
      else seenImages.set(page.image.src, id);
    }
    // صور الصفحات من ويكيميديا كومنز (رابط خارجي) أو ملف داخل public
    if (page.image?.src?.startsWith("https://")) {
      if (!page.image.src.startsWith("https://commons.wikimedia.org/wiki/Special:FilePath/")) errors.push(at(`رابط الصورة يجب أن يكون من ويكيميديا كومنز: ${page.image.src}`));
    } else if (page.image?.src && !(await exists(publicPath(page.image.src)))) errors.push(at(`الصورة غير موجودة: ${page.image.src}`));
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
  for (const k of ["title", "genre", "date", "year", "summary", "description"]) if (!art[k]) errors.push(where(`الحقل ${k} مفقود`));
  if (!art.artist?.name) errors.push(where("اسم الرسّام مفقود"));
  if (art.artist?.person && !(await exists(path.join(path.dirname(BOOKS_DIR), "people", `${art.artist.person}.json`)))) errors.push(where(`صفحة الرسّام غير موجودة في الأعلام: ${art.artist.person}`));
  checkMoods(art.moods, where);
  if (!(art.image?.commons || art.image?.src) || !art.image?.alt) errors.push(where("بيانات الصورة ناقصة (صورة مرفوعة أو اسم ملف كومنز، مع وصف الصورة)"));
  if (art.image?.src && !(await exists(publicPath(art.image.src)))) errors.push(where(`الصورة غير موجودة: ${art.image.src}`));
  if (art.image?.aspect != null && !(art.image.aspect > 0.2 && art.image.aspect < 5)) errors.push(where("نسبة أبعاد الصورة aspect غير صحيحة"));
}

// ——— مجلّة مَرقوم: content/magazine/issues/<slug>.json و articles/<slug>.json ———
{
  const MAG = path.join(path.dirname(BOOKS_DIR), "magazine");
  const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const jsonFiles = async (d) => (await readdir(path.join(MAG, d)).catch(() => [])).filter((f) => f.endsWith(".json"));
  const checkImage = async (img, where) => {
    if (!img || !(img.commons || img.src) || !img.alt) errors.push(where("بيانات الصورة ناقصة (صورة مرفوعة أو اسم ملف كومنز، مع وصف الصورة)"));
    else if (img.src && !(await exists(publicPath(img.src)))) errors.push(where(`الصورة غير موجودة: ${img.src}`));
  };
  const issues = new Map();
  for (const f of await jsonFiles("issues")) {
    const slug = f.slice(0, -5);
    const where = (m) => `magazine/issues/${slug}: ${m}`;
    let issue;
    try { issue = await readJson(path.join(MAG, "issues", f)); } catch (e) { errors.push(where(`JSON غير صالح (${e.message})`)); continue; }
    if (issue.slug !== slug) errors.push(where(`slug (${issue.slug}) لا يطابق اسم الملف`));
    if (!/^\d{4}-\d{2}$/.test(slug)) errors.push(where("معرّف العدد يجب أن يكون بصيغة السنة-الشهر، مثل 2026-12"));
    for (const k of ["number", "title", "month", "date", "coverLine"]) if (!issue[k]) errors.push(where(`الحقل ${k} مفقود`));
    if (!issue.editorial?.length) errors.push(where("الافتتاحية فارغة"));
    await checkImage(issue.cover, where);
    issues.set(slug, issue);
  }
  const articlesByIssue = new Map();
  for (const f of await jsonFiles("articles")) {
    const slug = f.slice(0, -5);
    const where = (m) => `magazine/articles/${slug}: ${m}`;
    let a;
    try { a = await readJson(path.join(MAG, "articles", f)); } catch (e) { errors.push(where(`JSON غير صالح (${e.message})`)); continue; }
    if (a.slug !== slug || !SLUG_RE.test(slug)) errors.push(where("slug لا يطابق اسم الملف أو فيه حروف غير مسموحة"));
    if (!issues.has(a.issue)) errors.push(where(`العدد «${a.issue}» غير موجود`));
    for (const k of ["section", "title", "dek", "body"]) if (!a[k]) errors.push(where(`الحقل ${k} مفقود`));
    if (!a.sources?.length) errors.push(where("المصادر إلزامية لكل مقال"));
    await checkImage(a.hero, where);
    for (const m of (a.body ?? "").matchAll(/^!\[([^\]]*)\]\((.+?)(?:\s+"[^"]*")?\)\s*$/gm)) {
      if (!m[1]) errors.push(where("صورة داخل النص بلا وصف"));
      if (m[2].startsWith("/") && !(await exists(publicPath(m[2])))) errors.push(where(`الصورة غير موجودة: ${m[2]}`));
    }
    if (!articlesByIssue.has(a.issue)) articlesByIssue.set(a.issue, new Set());
    articlesByIssue.get(a.issue).add(slug);
  }
  for (const [slug, issue] of issues) {
    for (const s of issue.articles ?? []) if (!articlesByIssue.get(slug)?.has(s)) errors.push(`magazine/issues/${slug}: المقال «${s}» في الترتيب غير موجود في هذا العدد`);
  }
}

// ——— الأعلام والمدارس: content/people/<slug>.json و content/schools/<slug>.json (src/lib/people-types.ts) ———
{
  const CONTENT = path.dirname(BOOKS_DIR);
  const FIELDS = ["literature", "poetry", "philosophy", "science", "painting", "music", "history"];
  const REL = ["influenced", "taught", "patron", "inspired", "translated", "wrote-about", "friend", "rival", "collaborated", "met", "family"];
  const ISO2 = /^[A-Z]{2}$/;
  const load = async (dir) => {
    const out = new Map();
    for (const f of (await readdir(path.join(CONTENT, dir)).catch(() => [])).filter((f) => f.endsWith(".json"))) {
      const slug = f.slice(0, -5);
      try { out.set(slug, await readJson(path.join(CONTENT, dir, f))); }
      catch (e) { errors.push(`${dir}/${slug}: ملف غير صالح (${e.message})`); }
    }
    return out;
  };
  const people = await load("people");
  const schools = await load("schools");
  const bookSlugs = new Set(await listBooks());
  const artSlugs = new Set((await readdir(ART_DIR).catch(() => [])).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)));
  const checkPlace = (where, pl, label) => {
    if (!pl) return;
    if (!pl.name) errors.push(where(`${label}: اسم المكان مفقود`));
    if (!ISO2.test(pl.country ?? "")) errors.push(where(`${label}: رمز الدولة يجب أن يكون ISO من حرفين كبيرين (${pl.country})`));
    if (pl.lat != null && !(Math.abs(pl.lat) <= 90 && Math.abs(pl.lon) <= 180)) errors.push(where(`${label}: إحداثيات غير صحيحة`));
  };
  const checkDate = (where, d, label) => {
    if (!d) return;
    if (!Number.isInteger(d.year)) errors.push(where(`${label}: السنة يجب أن تكون عدداً صحيحاً`));
    if (d.date && !/^-?\d{4}-\d{2}-\d{2}$/.test(d.date)) errors.push(where(`${label}: التاريخ بصيغة YYYY-MM-DD`));
    checkPlace(where, d.place, label);
  };
  for (const [slug, p] of people) {
    const where = (m) => `people/${slug}: ${m}`;
    if (p.slug !== slug) errors.push(where(`slug (${p.slug}) لا يطابق اسم الملف`));
    if (!/^[a-z0-9-]+$/.test(slug)) errors.push(where("اسم الملف: حروف لاتينية صغيرة وأرقام وشرطات فقط"));
    for (const k of ["name", "summary", "country"]) if (!p[k]) errors.push(where(`الحقل ${k} مفقود`));
    if (!ISO2.test(p.country ?? "")) errors.push(where(`country يجب أن يكون رمز ISO من حرفين كبيرين (${p.country})`));
    for (const c of p.countries ?? []) if (!ISO2.test(c)) errors.push(where(`رمز دولة غير صحيح في countries: ${c}`));
    if (!p.fields?.length || p.fields.some((f) => !FIELDS.includes(f))) errors.push(where(`fields يجب أن تكون من: ${FIELDS.join("، ")}`));
    if (!p.roles?.length) errors.push(where("roles مفقودة"));
    if (p.gender !== undefined && p.gender !== "female") errors.push(where(`gender إمّا "female" أو يُحذف (${p.gender})`));
    // صفة مؤنّثة بلا gender: عناوين السيرة ستُكتب بالمذكّر («قصة حياته»)
    if (!p.gender && (p.roles ?? []).some((r) => /ة$/.test(r.split(" ")[0]) && !["راوية", "علّامة", "رحّالة", "خليفة"].includes(r.split(" ")[0])))
      warnings.push(where(`الأدوار مؤنّثة (${p.roles.join("، ")}): أضف "gender": "female"`));
    if (!p.born && !p.died) errors.push(where("يلزم تاريخ الميلاد أو الوفاة على الأقل"));
    checkDate(where, p.born, "الميلاد");
    checkDate(where, p.died, "الوفاة");
    for (const k of ["early", "life", "distinction"]) if (!p.bio?.[k]?.length) errors.push(where(`السيرة: القسم bio.${k} فارغ`));
    if (!Array.isArray(p.works)) errors.push(where("works مفقودة"));
    for (const w of p.works ?? []) {
      if (!w.title) errors.push(where("عمل بلا عنوان"));
      if (w.ref?.type === "book" && !bookSlugs.has(w.ref.slug)) errors.push(where(`العمل «${w.title}» يشير إلى كتاب غير موجود: ${w.ref.slug}`));
      if (w.ref?.type === "art" && !artSlugs.has(w.ref.slug)) errors.push(where(`العمل «${w.title}» يشير إلى لوحة غير موجودة: ${w.ref.slug}`));
    }
    (p.journeys ?? []).forEach((j, i) => checkPlace(where, j, `الرحلة ${i + 1}`));
    for (const s of p.schools ?? []) if (!schools.has(s)) warnings.push(where(`مدرسة غير موجودة بعد: ${s}`));
    for (const r of p.relations ?? []) {
      if (!REL.includes(r.type)) errors.push(where(`نوع علاقة غير معروف: ${r.type}`));
      if (r.to === slug) errors.push(where("علاقة بالنفس"));
      if (!r.note || !r.source?.name) errors.push(where(`العلاقة مع ${r.to} تحتاج note ومصدراً source`));
      if (!people.has(r.to)) warnings.push(where(`العلاقة مع «${r.to}» لن تظهر حتى يُضاف ملفه`));
    }
    for (const e of p.events ?? []) if (!/^-?\d{4}-\d{2}-\d{2}$/.test(e.date ?? "") || !e.title) errors.push(where("حدث يحتاج date بصيغة YYYY-MM-DD و title"));
    if (!p.sources?.length) errors.push(where("المصادر sources مفقودة"));
    if (p.wikidata && !/^Q\d+$/.test(p.wikidata)) errors.push(where(`معرّف ويكي بيانات غير صحيح: ${p.wikidata}`));
  }
  for (const [slug, s] of schools) {
    const where = (m) => `schools/${slug}: ${m}`;
    if (s.slug !== slug) errors.push(where(`slug (${s.slug}) لا يطابق اسم الملف`));
    for (const k of ["name", "summary", "description", "period", "sources"]) if (!s[k]) errors.push(where(`الحقل ${k} مفقود`));
    if (!s.fields?.length || s.fields.some((f) => !FIELDS.includes(f))) errors.push(where("fields غير صحيحة"));
  }
}

// ——— إعدادات الموقع: content/site/settings.json ———
try {
  const settings = await readJson(path.join(path.dirname(BOOKS_DIR), "site", "settings.json"));
  const m = settings.music ?? {};
  if (m.src && !(await exists(publicPath(m.src)))) errors.push(`الإعدادات: ملف الموسيقى غير موجود: ${m.src}`);
  if (m.volume != null && !(m.volume >= 0 && m.volume <= 100)) errors.push("الإعدادات: مستوى الموسيقى يجب أن يكون بين 0 و100");
} catch (e) { errors.push(`الإعدادات: content/site/settings.json غير صالح (${e.message})`); }

// ——— أقسام العلوم: content/sciences/<branch>/<slug>.json ———
{
  const SCI = path.join(path.dirname(BOOKS_DIR), "sciences");
  const PEOPLE = path.join(path.dirname(BOOKS_DIR), "people");
  // الأقسام الفرعية لكل فرع: يجب أن تطابق kinds في src/lib/sciences.ts
  const KINDS = {
    astronomy: ["solar-system", "stars", "galaxies", "black-holes", "nebulae", "cosmology", "motion", "names", "reckoning", "eclipses", "meteors"],
    medicine: ["history", "anatomy", "immunology", "diseases", "treatments", "surgery", "preventive"],
    chemistry: ["organic", "inorganic", "physical", "analytical", "biochemistry"],
    physics: ["mechanics", "electricity", "thermodynamics", "optics", "modern"],
    biology: ["zoology", "microbiology", "mycology", "human-biology", "genetics", "evolution", "cell-biology", "ecology"],
    earth: ["geology", "rocks-minerals", "fossils", "earthquakes-volcanoes", "atmosphere"],
    plants: ["plant-life", "desert", "medicinal", "trees", "botanists"],
    seas: ["oceans", "motion", "deep", "reefs", "arabia", "exploration"],
    psychology: ["cognitive", "behavioral", "social", "developmental", "clinical"],
    logic: ["classical", "fallacies", "symbolic"],
    ethics: ["virtue", "duty", "applied"],
    metaphysics: ["being", "causality", "mind"],
    epistemology: ["definition", "sources", "method"],
    aesthetics: ["beauty", "art"],
    linguistics: ["lexicography", "historical", "general"],
    "political-philosophy": ["concepts", "theories"],
    "philosophy-of-science": ["method", "progress"],
    "philosophy-of-language": ["meaning", "use"],
    pragmatics: ["speech-acts", "context"],
    prosody: ["meters", "rhyme"],
    phonetics: ["articulatory", "phonology"],
    "human-geography": ["environment", "population"],
    finance: ["institutions", "concepts"],
    semiotics: ["theory", "writing"],
    semantics: ["relations", "fields", "change"],
    rhetoric: ["arabic", "oratory"],
    grammar: ["nahw", "sarf", "schools"],
    sociology: ["umran", "theory"],
    anthropology: ["ethnography", "theory"],
    archaeology: ["methods", "discoveries", "arabia"],
    "cultural-studies": ["theory", "heritage"],
    geopolitics: ["theories", "chokepoints"],
    "international-relations": ["system", "diplomacy", "theory"],
    "political-thought": ["ancient", "islamic", "modern"],
    "strategic-studies": ["classics", "modern"],
    economics: ["markets", "money", "trade"],
    law: ["ancient", "islamic", "international"],
  };
  const person = async (s) => exists(path.join(PEOPLE, `${s}.json`));
  try {
    const info = await readJson(path.join(SCI, "branches.json"));
    for (const [b, v] of Object.entries(info)) for (const s of v.scientists ?? []) if (!(await person(s))) errors.push(`العلوم/${b}: العالِم غير موجود: ${s}`);
  } catch (e) { errors.push(`العلوم: branches.json غير صالح (${e.message})`); }
  for (const d of await readdir(SCI)) if (!d.endsWith(".json") && !KINDS[d]) errors.push(`العلوم: مجلد فرع غير معروف: ${d}`);
  // اختصاصات الأعلام الدقيقة: معرّفات فروع معروفة
  for (const f of (await readdir(PEOPLE)).filter((f) => f.endsWith(".json"))) {
    const p = await readJson(path.join(PEOPLE, f));
    for (const d of p.disciplines ?? []) if (!KINDS[d]) errors.push(`people/${f}: اختصاص غير معروف في disciplines: ${d}`);
  }
  for (const [branch, kinds] of Object.entries(KINDS)) {
    let files = [];
    try { files = (await readdir(path.join(SCI, branch))).filter((f) => f.endsWith(".json")); } catch { continue; }
    for (const f of files) {
      const where = (m) => `العلوم/${branch}/${f}: ${m}`;
      let e;
      try { e = await readJson(path.join(SCI, branch, f)); } catch (err) { errors.push(where(`JSON غير صالح (${err.message})`)); continue; }
      if (!kinds.includes(e.kind)) errors.push(where(`نوع غير معروف: ${e.kind}`));
      for (const k of ["title", "summary"]) if (!e[k]) errors.push(where(`الحقل ${k} مفقود`));
      if (!Array.isArray(e.body) || !e.body.length) errors.push(where("الحقل body مفقود"));
      if (!e.sources?.length) errors.push(where("لا مصادر"));
      if (e.uses !== undefined && (!Array.isArray(e.uses) || !e.uses.length || e.uses.some((u) => typeof u !== "string" || !u.trim()))) errors.push(where("الحقل uses يجب أن يكون قائمة جمل"));
      for (const sec of e.sections ?? []) if (!sec.title || !Array.isArray(sec.paras) || !sec.paras.length) errors.push(where("قسم بلا عنوان أو فقرات"));
      if (e.reviewed !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(e.reviewed)) errors.push(where("reviewed يجب أن يكون تاريخاً YYYY-MM-DD"));
      if (e.status !== undefined && !["fact", "theory", "hypothesis", "historical", "debated"].includes(e.status)) errors.push(where(`status غير معروف: ${e.status}`));
      for (const c of e.concepts ?? []) if (!c.term || !c.def) errors.push(where("مفهوم بلا term أو def"));
      for (const w of e.works ?? []) if (!w.title) errors.push(where("مؤلَّف بلا عنوان"));
      for (const r of e.related ?? []) if (!(await exists(path.join(SCI, `${r}.json`)))) errors.push(where(`related غير موجود: ${r}`));
      for (const s of e.sources) if (s.url && /^https?:\/\/[^/]+\/?$/.test(s.url)) warnings.push(where(`مصدر يشير إلى الصفحة الرئيسية: ${s.url}`));
      if (e.year === undefined && e.sortYear === undefined) errors.push(where("لا سنة للترتيب (year أو sortYear)"));
      for (const s of e.people ?? []) if (!(await person(s))) errors.push(where(`العالِم غير موجود: ${s}`));
      const text = JSON.stringify(e);
      if ((text.match(/\[\[/g) ?? []).length !== (text.match(/\]\]/g) ?? []).length) errors.push(where("أقواس [[ ]] غير متوازنة"));
      if (/…|\.\.\./.test(text.replace(/\+ …/g, ""))) warnings.push(where("فيه «…»"));
    }
  }
}

// ——— مدينة الأسبوع (content/city-of-week/reports) ———
{
  const CW = path.join(ROOT, "content", "city-of-week", "reports");
  const W0 = Date.parse("2026-12-06T00:00:00+03:00");
  const byYear = new Map();
  for (const f of (await readdir(CW).catch(() => [])).filter((f) => f.endsWith(".json"))) {
    const where = (m) => `مدينة الأسبوع ${f}: ${m}`;
    const r = await readJson(path.join(CW, f));
    for (const k of ["id", "city", "status", "from", "name", "country", "countryCode", "continent", "tagline", "hero", "coords", "sources", "reviewed"])
      if (r[k] === undefined) errors.push(where(`الحقل ${k} مفقود`));
    if (`${r.id}.json` !== f) errors.push(where("id لا يطابق اسم الملف"));
    const t = Date.parse(`${r.from}T00:00:00+03:00`);
    if (!Number.isFinite(t) || (t - W0) % (7 * 864e5) !== 0) errors.push(where(`from يجب أن يكون أحداً (بداية أسبوع): ${r.from}`));
    if (!["draft", "approved"].includes(r.status)) errors.push(where(`status غير معروف: ${r.status}`));
    if (r.status === "approved" && !(r.approval?.by && r.approval?.date)) errors.push(where("معتمد بلا approval {by, date}"));
    if (!r.hero?.commons || !r.hero?.author || !r.hero?.license) errors.push(where("صورة الغلاف تحتاج commons وauthor وlicense"));
    for (const g of r.gallery ?? []) if (!g.commons || !g.author || !g.license) errors.push(where(`صورة بلا توثيق: ${g.commons}`));
    const n = r.sources?.length ?? 0;
    for (const s of r.sources ?? []) {
      if (!s.url || !s.title || !s.publisher) errors.push(where("مصدر ناقص (title/publisher/url)"));
      if (/wikipedia\.org/.test(s.url ?? "")) errors.push(where(`ويكيبيديا ليست مصدراً: ${s.url}`));
      if (/[?&]utm_/.test(s.url ?? "")) errors.push(where(`رابط فيه utm: ${s.url}`));
    }
    const refs = JSON.stringify(r).match(/"refs":\[[^\]]*\]/g) ?? [];
    for (const m of refs) for (const x of JSON.parse(m.slice(7))) if (x < 1 || x > n) errors.push(where(`مرجع رقم ${x} خارج قائمة المصادر`));
    // لا تتكرّر مدينة في السنة نفسها إلا بقرار إداري (repeatApproved)
    const key = `${r.city}@${String(r.from).slice(0, 4)}`;
    if (byYear.has(key) && !r.repeatApproved) errors.push(where(`المدينة ${r.city} مكرّرة في سنة ${key.split("@")[1]} (مع ${byYear.get(key)})`));
    byYear.set(key, f);
    // ترتيب السحب في plan.json: المدينة رقم n تُعرض في الأسبوع n
    const plan = (await readJson(path.join(ROOT, "content", "city-of-week", "plan.json"))).plan.map((p) => p.slug);
    const wk = Math.round((t - W0) / (7 * 864e5));
    if (!r.repeatApproved && plan.indexOf(r.city) + 1 !== wk) errors.push(where(`from لا يطابق ترتيب السحب في plan.json (الأسبوع ${wk}، والمدينة رقم ${plan.indexOf(r.city) + 1})`));
  }
}

// ——— «التاريخ والحضارات» ———
{
  const { readFile } = await import("node:fs/promises");
  const H = path.join(ROOT, "content", "history");
  const SECTIONS = ["ages", "civilizations", "states", "cities", "wars", "revolutions", "landmarks", "peoples", "journeys", "sciences"];
  const keys = new Set();
  const entries = [];
  for (const sec of SECTIONS) {
    if (!(await exists(path.join(H, sec)))) continue;
    for (const f of (await readdir(path.join(H, sec))).filter((x) => x.endsWith(".json"))) {
      const e = JSON.parse(await readFile(path.join(H, sec, f), "utf8"));
      entries.push([sec, f, e]);
      keys.add(`${sec}/${e.slug}`);
    }
  }
  const hist = JSON.parse(await readFile(path.join(H, "events.json"), "utf8"));
  const eventIds = new Set(hist.map((e) => e.id));
  const person = (s) => exists(path.join(ROOT, "content", "people", `${s}.json`));
  for (const [sec, f, e] of entries) {
    const where = (m) => `history/${sec}/${f}: ${m}`;
    if (e.slug + ".json" !== f) errors.push(where("slug لا يطابق اسم الملف"));
    for (const k of ["name", "summary", "sections", "sources", "reviewed"]) if (!e[k]) errors.push(where(`الحقل ${k} مفقود`));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.reviewed ?? "")) errors.push(where("reviewed بصيغة YYYY-MM-DD"));
    for (const x of e.sources ?? []) {
      if (!x.title || !/^https:\/\//.test(x.url ?? "")) errors.push(where("كل مصدر يحتاج title ورابطاً مباشراً https"));
      if (/wikipedia\.org|utm_/.test(x.url ?? "")) errors.push(where(`مصدر غير مقبول (ويكيبيديا أو رابط تتبّع): ${x.url}`));
    }
    for (const s2 of e.people ?? []) if (!(await person(s2))) errors.push(where(`العلَم غير موجود: ${s2}`));
    for (const [k, list] of [["cities", e.cities], ["civilizations", e.civilizations], ["states", e.states]])
      for (const s2 of list ?? []) if (!keys.has(`${k}/${s2}`)) warnings.push(where(`${k}/${s2} غير موجود بعد`));
    for (const r of e.related ?? []) if (!keys.has(r)) errors.push(where(`related غير موجود: ${r}`));
    for (const id of e.events ?? []) if (!eventIds.has(id)) errors.push(where(`حدث غير موجود: ${id}`));
    for (const w of e.works ?? []) {
      const ok = w.type === "book" ? await exists(path.join(ROOT, "content", "books", w.slug, "book.json")) : await exists(path.join(ROOT, "content", "art", `${w.slug}.json`));
      if (!ok) errors.push(where(`عمل غير موجود: ${w.type}/${w.slug}`));
    }
    for (const r of e.sciences ?? []) if (!(await exists(path.join(ROOT, "content", "sciences", `${r}.json`)))) errors.push(where(`مادة علوم غير موجودة: ${r}`));
    for (const x of e.sections ?? []) if (!x.id || !Array.isArray(x.paras) || !x.paras.length) errors.push(where("قسم بلا id أو فقرات"));
    const text = JSON.stringify(e);
    if (/…|\.\.\./.test(text)) warnings.push(where("فيه «…»"));
  }
  const ids = new Set();
  const KINDS = ["conquest", "battle", "revolution", "state", "event"];
  for (const e of hist) {
    const where = (m) => `history/events/${e.id}: ${m}`;
    if (!e.id || ids.has(e.id)) errors.push(where("id مفقود أو مكرّر"));
    ids.add(e.id);
    if (!/^-?\d{4}(-\d{2}-\d{2})?$/.test(e.date ?? "")) errors.push(where(`تاريخ غير صحيح: ${e.date}`));
    if (!KINDS.includes(e.kind)) errors.push(where(`kind غير معروف: ${e.kind}`));
    if (!/^[A-Z]{2}$/.test(e.region ?? "")) errors.push(where("region يحتاج رمز بلد من حرفين"));
    if (!e.title) errors.push(where("title مفقود"));
    if (e.city && !keys.has(`cities/${e.city}`)) errors.push(where(`مدينة غير موجودة: ${e.city}`));
    for (const s2 of e.people ?? []) if (!(await person(s2))) errors.push(where(`العلَم غير موجود: ${s2}`));
    if (/…|\.\.\./.test(JSON.stringify(e))) warnings.push(where("فيه «…»"));
  }
}

// ——— تقرير الحقوق ———
console.log("\n⚖️  مراجعة الحقوق (لا يُنشر إلا المعتمد):");
for (const { slug, title, rights: r } of rightsReport) {
  const exp = r.expiry ? ` · ملك عام: ${r.expiry[50] ?? "؟"} (50) / ${r.expiry[70] ?? "؟"} (70)` : "";
  console.log(`  ${r.publishable ? "✓ منشور  " : "✗ محجوب "} ${title} [${slug}] — ${COLOR_LABELS[r.color]}${exp}`);
  if (!r.publishable) r.blockers.forEach((b) => console.log(`        · ${b}`));
}
if (rightsReport.length && !rightsReport.some((b) => b.rights.publishable))
  warnings.push("لا يوجد أي عمل معتمد الحقوق؛ الرفوف ستكون فارغة");
console.log("");

warnings.forEach((w) => console.warn("⚠", w));
if (errors.length) {
  errors.forEach((e) => console.error("✗", e));
  process.exit(1);
}
console.log("✓ المحتوى سليم");
