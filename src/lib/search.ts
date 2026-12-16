/**
 * البحث في مَرقوم: أنواع الفهرس ومطابقة عربية ذكية تعمل في المتصفح.
 * الفهرس يُبنى مرة واحدة وقت البناء (src/lib/search-index.ts → /search-index.json)
 * ويُحمَّل عند أول فتح لنافذة البحث فقط، ثم تُطابَق الحروف فور كتابتها بلا خادم.
 *
 * المطابقة تتجاهل التشكيل والتطويل، وتوحّد الألف (أ إ آ ٱ → ا) والياء (ى ئ → ي)
 * والتاء المربوطة (ة → ه) والهمزة على الواو (ؤ → و)، وحالة الحروف اللاتينية.
 */

/** أقسام البحث: تظهر رقائق تصفية في النافذة بهذا الترتيب */
export const SEARCH_SCOPES = [
  { id: "all", name: "الكل" },
  { id: "books", name: "الكتب" },
  { id: "poetry", name: "الشعر" },
  { id: "essays", name: "الخواطر والمقالات" },
  { id: "art", name: "اللوحات الفنية" },
  { id: "people", name: "الأعلام" },
  { id: "music", name: "الموسيقى" },
  { id: "science", name: "العلماء" },
  { id: "history", name: "التاريخ" },
  { id: "magazine", name: "المجلّة" },
  { id: "places", name: "البلدان" },
  { id: "schools", name: "المدارس" },
  { id: "pages", name: "الأقسام" },
] as const;

export type SearchScope = (typeof SEARCH_SCOPES)[number]["id"];

/** نوع النتيجة: يحدّد الوسم الصغير بجوارها */
export type SearchKind =
  | "book" | "chapter" | "artwork" | "person" | "work" | "school"
  | "issue" | "article" | "country" | "section" | "topic" | "civ" | "city" | "event";

export const KIND_LABELS: Record<SearchKind, string> = {
  book: "كتاب",
  chapter: "باب",
  artwork: "لوحة",
  person: "علَم",
  work: "عمل",
  school: "مدرسة",
  issue: "عدد",
  article: "مقال",
  country: "بلد",
  section: "قسم",
  topic: "مادة علمية",
  civ: "حضارة",
  city: "مدينة",
  event: "حدث تاريخي",
};

/** مدخل واحد في الفهرس (مفاتيح قصيرة لتصغير الملف) */
export interface SearchEntry {
  /** العنوان الظاهر */
  t: string;
  /** سطر ثانٍ: المؤلف، الرسّام، صاحب العمل… */
  d?: string;
  /** الرابط */
  h: string;
  k: SearchKind;
  /** الأقسام التي يظهر فيها */
  s: Exclude<SearchScope, "all">[];
  /** كلمات إضافية للمطابقة لا تُعرض (الاسم الكامل، اللاتيني، الأدوار…) */
  x?: string;
  /** رمز دولة العلَم لعرض علمها بجوار اسمه */
  f?: string;
  /** أولوية بين النتائج المتقاربة: الأعلى أولاً */
  w?: number;
}

const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/;
const FOLD: Record<string, string> = {
  "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ة": "ه", "ؤ": "و",
  "ـ": "",
};

/**
 * يطبّع النص ويعيد معه خريطة: لكل حرف في الناتج موضعه في الأصل،
 * لنُبرز الجزء المطابق في العنوان الأصلي بتشكيله كما هو.
 */
export function normalizeWithMap(input: string): { text: string; map: number[] } {
  let text = "";
  const map: number[] = [];
  let lastSpace = true;
  for (let i = 0; i < input.length; i++) {
    let ch = input[i];
    if (TASHKEEL.test(ch)) continue;
    ch = FOLD[ch] ?? ch;
    if (!ch) continue;
    ch = ch.toLowerCase();
    // كل ما ليس حرفاً أو رقماً يصير مسافة واحدة
    if (!/[\p{L}\p{N}]/u.test(ch)) {
      if (lastSpace) continue;
      ch = " ";
      lastSpace = true;
    } else lastSpace = false;
    text += ch;
    map.push(i);
  }
  if (text.endsWith(" ")) { text = text.slice(0, -1); map.pop(); }
  return { text, map };
}

const TASHKEEL_G = new RegExp(TASHKEEL.source, "g");
/** التطبيع السريع (بلا خريطة): يعطي النص نفسه الذي يعطيه normalizeWithMap، أسرع بأضعاف */
export const normalize = (s: string) =>
  s.replace(TASHKEEL_G, "")
    .replace(/[أإآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** مدخل جاهز للمطابقة: النصوص مطبّعة مسبقاً مرة واحدة */
export interface PreparedEntry {
  e: SearchEntry;
  title: string;
  /** خريطة مواضع العنوان المطبّع في الأصل؛ تُحسب عند الحاجة فقط (لإبراز المطابقة) */
  readonly titleMap: number[];
  rest: string;
}

export function prepare(entries: SearchEntry[]): PreparedEntry[] {
  return entries.map((e) => {
    let map: number[] | undefined;
    return {
      e,
      title: normalize(e.t),
      get titleMap() { return (map ??= normalizeWithMap(e.t).map); },
      rest: normalize(`${e.d ?? ""} ${e.x ?? ""}`),
    };
  });
}

/** مسافة التحرير بين كلمتين (إدراج/حذف/استبدال)، تتوقّف مبكراً إذا تجاوزت الحدّ */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** الأخطاء المسموحة في كلمة بطولها: لا شيء لأقل من ٤ أحرف، حرف لـ٤–٦، حرفان لما فوقها */
const allowed = (len: number) => (len < 4 ? 0 : len < 7 ? 1 : 2);

/**
 * مطابقة قريبة (طلب أبو سعود 12 ديسمبر 2026): هل في النص كلمة تشبه الجزء المكتوب ولو بخطأ إملائي يسير؟
 * تُقارن بأول الكلمة بطول المكتوب (فالكلمة قيد الكتابة تطابق) وبعد حذف «ال» وحروف العطف والجر.
 */
function fuzzyWord(word: string, token: string, k: number): boolean {
  // الكلمة كما هي، وبلا «ال» وحروف العطف والجر في أولها
  for (const w of new Set([word, word.replace(/^(و|ف|ب|ل|ك)?(ال|لل)/, ""), word.replace(/^(و|ف)/, "")])) {
    if (w.length < token.length - k) continue;
    // تصفية سريعة: لا بد أن يوجد في أول الكلمة معظم حروف المكتوب (كلها إلا k)
    const head = w.slice(0, token.length + k);
    let common = 0;
    for (const c of token) if (head.includes(c)) common++;
    if (common < token.length - k) continue;
    // أول الكلمة بأطوال قريبة من طول المكتوب (حرف زائد أو ناقص)
    for (let len = token.length - k; len <= token.length + k; len++) {
      if (len > 0 && len <= w.length && editDistance(w.slice(0, len), token, k) <= k) return true;
    }
  }
  return false;
}

/**
 * ذاكرة للسرعة: الكلمات تتكرّر آلاف المرات في الفهرس وبين البطاقات، فنحسب «هل تشبه الكلمةُ المكتوبَ؟»
 * مرة واحدة لكل كلمة، ونقسّم كل نص إلى كلماته مرة واحدة. (كان البحث يعيد آلاف حسابات مسافة التحرير مع كل حرف)
 */
const tokenCache = new Map<string, Map<string, boolean>>();
const wordsCache = new Map<string, string[]>();
function wordsOf(text: string): string[] {
  let w = wordsCache.get(text);
  if (!w) {
    if (wordsCache.size > 30000) wordsCache.clear();
    w = [...new Set(text.split(" "))];
    wordsCache.set(text, w);
  }
  return w;
}

export function fuzzyHas(text: string, token: string): boolean {
  const k = allowed(token.length);
  if (!k) return false;
  let memo = tokenCache.get(token);
  if (!memo) {
    if (tokenCache.size > 64) tokenCache.clear();
    memo = new Map();
    tokenCache.set(token, memo);
  }
  for (const word of wordsOf(text)) {
    let hit = memo.get(word);
    if (hit === undefined) { hit = fuzzyWord(word, token, k); memo.set(word, hit); }
    if (hit) return true;
  }
  return false;
}

/** يطابق المكتوب حرفياً أو بقرب: كل كلمة من الاستعلام موجودة أو قريبة من كلمة في النص */
export function matchesQuery(hay: string, tokens: string[]): boolean {
  return tokens.every((t) => hay.includes(t) || fuzzyHas(hay, t));
}

export interface SearchHit {
  entry: SearchEntry;
  /** مدى الجزء المطابق في العنوان الأصلي [من، إلى) إن وُجد */
  mark?: [number, number];
  score: number;
}

/** هل تبدأ كلمةٌ ما في النص بهذا الجزء؟ (مع تجاهل «ال» و«و» و«ب» في أولها) */
function wordStart(text: string, token: string): number {
  let from = 0;
  while (true) {
    const i = text.indexOf(token, from);
    if (i === -1) return -1;
    if (i === 0 || text[i - 1] === " ") return i;
    // «متنبي» تطابق «المتنبي» و«والمتنبي»
    const before = text.slice(Math.max(0, text.lastIndexOf(" ", i - 1) + 1), i);
    if (/^(و|ف|ب|ل|ك)?(ال|لل)?$/.test(before)) return i;
    from = i + 1;
  }
}

function scoreEntry(p: PreparedEntry, q: string, tokens: string[], fuzzy: boolean): SearchHit | null {
  let score = 0;
  let mark: [number, number] | undefined;
  const t = p.title;

  // العنوان كاملاً
  const at = t.indexOf(q);
  if (t === q) score += 1000;
  else if (at === 0) score += 600;
  else if (at > 0 && wordStart(t, q) !== -1) score += t.indexOf(" ") === -1 || wordStart(t, q) < t.indexOf(" ") ? 550 : 400;
  else if (at > 0) score += 150;
  if (at !== -1) {
    const ws = wordStart(t, q);
    const i = ws !== -1 ? ws : at;
    mark = [p.titleMap[i], p.titleMap[i + q.length - 1] + 1];
  }

  // كل كلمة من الاستعلام يجب أن تُوجد في العنوان أو في الحقول الأخرى
  if (score === 0) {
    for (const tok of tokens) {
      const inTitle = wordStart(t, tok);
      if (inTitle !== -1) { score += 120; continue; }
      if (t.includes(tok)) { score += 60; continue; }
      const inRest = wordStart(p.rest, tok);
      if (inRest !== -1) { score += 40; continue; }
      if (p.rest.includes(tok)) { score += 15; continue; }
      // نتائج شبيهة: خطأ إملائي يسير، أقل ترتيباً من المطابقة الحرفية
      if (fuzzy && fuzzyHas(t, tok)) { score += 30; continue; }
      if (fuzzy && fuzzyHas(p.rest, tok)) { score += 8; continue; }
      return null;
    }
    // نُبرز أول كلمة وُجدت في العنوان
    for (const tok of tokens) {
      const ws = wordStart(t, tok);
      const i = ws !== -1 ? ws : t.indexOf(tok);
      if (i !== -1) { mark = [p.titleMap[i], p.titleMap[i + tok.length - 1] + 1]; break; }
    }
  }

  score += (p.e.w ?? 0) * 10;
  // العناوين الأقصر أقرب لما يُقصد غالباً
  score -= Math.min(t.length, 60) * 0.5;
  return { entry: p.e, mark, score };
}

export function search(index: PreparedEntry[], query: string, scope: SearchScope, limit = 12): SearchHit[] {
  const q = normalize(query);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);
  const hits: SearchHit[] = [];
  const seen = new Set<string>();
  const pool = scope === "all" ? index : index.filter((p) => p.e.s.includes(scope));
  // الجولة الأولى حرفية فقط وهي سريعة جداً؛ المطابقة القريبة (الأبطأ) لا تعمل إلا إذا قلّت النتائج
  for (const p of pool) {
    const hit = scoreEntry(p, q, tokens, false);
    if (hit) hits.push(hit);
  }
  if (hits.length < limit) {
    hits.length = 0;
    for (const p of pool) {
      const hit = scoreEntry(p, q, tokens, true);
      if (hit) hits.push(hit);
    }
  }
  hits.sort((a, b) => b.score - a.score);
  const out: SearchHit[] = [];
  for (const h of hits) {
    // رابط واحد لا يتكرر (العلَم قد يكون في الأعلام والموسيقى معاً)
    const key = `${h.entry.h}|${h.entry.t}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(h);
    if (out.length >= limit) break;
  }
  return out;
}

/** القسم الافتراضي للبحث بحسب الصفحة الحالية */
export function scopeForPath(pathname: string): SearchScope {
  const seg = pathname.split("/").filter(Boolean);
  switch (seg[0]) {
    case "shelves":
      if (seg[1] === "books" && seg[2] === "essays") return "essays";
      return (["books", "poetry", "art"] as const).find((s) => s === seg[1]) ?? "all";
    case "art": return "art";
    case "people": case "museum": case "network": case "atlas": case "on-this-day": return "people";
    case "music": return "music";
    case "science": return "science";
    case "magazine": return "magazine";
    case "map": return "places";
    case "schools": return "schools";
    default: return "all";
  }
}
