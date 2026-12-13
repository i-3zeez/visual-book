"use client";

import { useEffect } from "react";

/**
 * وضع الإنجليزية (طلبه 13 ديسمبر 2026): بعد أن تكتمل الصفحة يترجم كل نص يطابق القاموس
 * (public/i18n/en.json) مطابقة تامة، فلا تُمسّ نصوص الكتب ولا ما ليس له ترجمة.
 * - النص الذي تقسّمه الروابط (اسم مربوط داخل جملة) يُطابَق على مستوى العنصر كاملاً.
 * - الأنماط (p) لنصوص فيها متغيّر: «لوحات بيكاسو» ← «Paintings by Picasso».
 * - الأرقام العربية الهندية تصير 0-9، وما يُضاف لاحقاً (تنقّل، قوائم) يُترجم عند ظهوره.
 * لا يعمل شيء منه في العربية، ولا يُحمَّل القاموس إلا في وضع الإنجليزية.
 */

type Dict = { d: Record<string, string>; p: [string, string][] };

const AR = /[؀-ۿ]/;
const DIA = /[ً-ٰٟـ‌-‏⁦-⁩]/g;
const INDIC = /[٠-٩۰-۹]/g;
const HAS_INDIC = /[\u0660-\u0669\u06F0-\u06F9]/;
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "svg", "SVG"]);
const ATTRS = ["aria-label", "title", "placeholder", "alt"];

const westDigits = (s: string) => s.replace(INDIC, (c) => String((c.charCodeAt(0) & 0xf) % 10));
export const i18nKey = (s: string) => westDigits(s.replace(DIA, "")).replace(/\s+/g, " ").trim();

let dict: Map<string, string> | null = null;
let pats: [RegExp, string][] = [];

/** ترجمة كلمة كلمة للنصوص القصيرة (تواريخ، «1881م · نيويورك»، «نحو 570 ق.م»): تُقبل فقط إن غطّى القاموس كل كلمة عربية فيها */
const SEP = /(\s*[·–—/(),،:؛]+\s*|\s+)/;
function byWords(k: string): string | null {
  const parts = k.split(SEP);
  const words = parts.filter((_, i) => i % 2 === 0);
  if (words.length > 12) return null;
  const out: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    const w = parts[i];
    const sep = (parts[i + 1] ?? "").replace(/،/g, ",");
    if (!w || !AR.test(w)) { out.push(w + sep); continue; }
    // أطول عبارة متصلة بمسافات (حتى ٥ كلمات) موجودة في القاموس
    let done = false;
    for (let n = Math.min(5, (parts.length - i + 1) >> 1); n >= 1 && !done; n--) {
      const seps = parts.slice(i + 1, i + 2 * n - 1).filter((_, j) => j % 2 === 0);
      if (seps.some((x) => x.trim())) continue;
      const phrase = parts.slice(i, i + 2 * n - 1).join("");
      const hit = dict!.get(phrase) ?? dict!.get(`w|${phrase}`) ?? unit(phrase);
      if (hit !== undefined && hit !== null) {
        out.push(hit + (parts[i + 2 * n - 1] ?? "").replace(/،/g, ","));
        i += 2 * (n - 1);
        done = true;
      }
    }
    if (!done) return null;
  }
  return out.join("").replace(/\s+,/g, ",").trim();
}
/** «1881م» «574هـ» «64 عاماً» */
function unit(w: string): string | null {
  const m = w.match(/^(\d+)(م|هـ|ه)$/);
  if (m) return m[2] === "م" ? m[1] : `${m[1]} AH`;
  return null;
}

function tr(s: string, depth = 0, scope?: string | null): string | null {
  const k = i18nKey(s);
  if (!k || !AR.test(k) || !dict) return null;
  if (scope) { const sh = dict.get(`${scope}|${k}`); if (sh !== undefined) return sh; }
  const hit = dict.get(k);
  if (hit !== undefined) return hit;
  if (depth > 2) return null;
  for (const [re, rep] of pats) {
    const m = k.match(re);
    if (!m) continue;
    return rep.replace(/\$(\d)/g, (_, n) => {
      const g = m[Number(n)] ?? "";
      return tr(g, depth + 1) ?? westDigits(g);
    });
  }
  return k.length <= 120 ? byWords(k) : null;
}

const scopeOf = (el: Element | null) => el?.closest("[data-i18n-scope]")?.getAttribute("data-i18n-scope") ?? null;

const skipped = (el: Element | null): boolean => {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.hasAttribute("data-i18n-skip") || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
};

function setText(node: Text, en: string) {
  const v = node.nodeValue ?? "";
  const lead = v.match(/^\s*/)![0], tail = v.match(/\s*$/)![0];
  const next = lead + en + tail;
  flipped.set(node, next);
  if (v !== next) node.nodeValue = next;
}

/** الأسهم تنعكس في الإنجليزي (طلبه 13 ديسمبر): ← ↔ → و‹ ↔ ›. النصوص المترجمة تأتي أسهمها معكوسة من القاموس،
 *  فالعكس هنا للعُقد التي لا عربي فيها (سهم وحده)؛ ونتذكّر ما كتبناه حتى لا يُعكس مرتين */
const FLIP: Record<string, string> = { "←": "→", "→": "←", "‹": "›", "›": "‹" };
const flipped = new WeakMap<Text, string>();
function arrows(node: Text): boolean {
  const v = node.nodeValue ?? "";
  if (!/[←→‹›]/.test(v) || AR.test(v) || flipped.get(node) === v) return false;
  const out = v.replace(/[←→‹›]/g, (c) => FLIP[c]);
  node.nodeValue = out;
  flipped.set(node, out);
  return true;
}

function textNode(node: Text) {
  const v = node.nodeValue;
  if (v && arrows(node)) return;
  if (!v || (!AR.test(v) && !HAS_INDIC.test(v))) return;
  const en = tr(v, 0, scopeOf(node.parentElement));
  if (en !== null) setText(node, en);
  else if (/[٠-٩۰-۹]/.test(v)) node.nodeValue = westDigits(v);
}

/** عناصر مضمَّنة داخل الفقرة لا تدخل في نصّها (مشغّل صوت، مقابل لاتيني) فتبقى كما هي */
const INLINE_WIDGET = ".pp-player, [data-twin], [data-i18n-skip], button, audio";

/** عنصر نصّه مقسوم بين عدّة عُقد (جملة فيها رابط): يُطابَق نصّه كاملاً */
function wholeElement(el: Element): boolean {
  const n = el.childNodes.length;
  if (n < 2 || n > 60) return false;
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (t) => (t.parentElement?.closest(INLINE_WIDGET) && el.contains(t.parentElement.closest(INLINE_WIDGET)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let t = walker.nextNode() as Text | null; t; t = walker.nextNode() as Text | null) nodes.push(t);
  const all = nodes.map((t) => t.nodeValue ?? "").join("");
  if (all.length > 4000 || !AR.test(all)) return false;
  const en = tr(all, 0, scopeOf(el));
  // لا يُدمج العنصر كاملاً إلا بترجمة حقيقية (قالب عامّ قد يمرّر النص العربي كما هو فيُسحق التنسيق)
  if (en === null || AR.test(en)) return false;
  let first: Text | null = null;
  for (const t of nodes) {
    if (!t.nodeValue?.trim()) continue;
    if (!first) { first = t; setText(t, en); } else t.nodeValue = "";
  }
  // العناصر الفارغة بعد النقل (روابط داخل الجملة) تختفي
  el.querySelectorAll("*").forEach((c) => {
    if (c.contains(first) || c.closest(INLINE_WIDGET)) return;
    if (!(c.textContent ?? "").trim() && c.childElementCount === 0 && c.tagName !== "IMG" && c.tagName !== "BR" && !(c instanceof SVGElement)) c.setAttribute("data-i18n-hide", "");
  });
  return true;
}

function attrs(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v || !AR.test(v)) continue;
    const en = tr(v) ?? tr(v.split(/[:،.]/)[0] ?? "");
    if (en !== null) el.setAttribute(a, en);
  }
  if (el instanceof HTMLInputElement && (el.type === "submit" || el.type === "button") && AR.test(el.value)) {
    const en = tr(el.value);
    if (en !== null) el.value = en;
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const p = root.parentElement;
    if (p && !skipped(p) && !wholeElement(p)) textNode(root as Text);
    return;
  }
  if (!(root instanceof Element) || skipped(root)) return;
  const stack: Element[] = [root];
  while (stack.length) {
    const el = stack.pop()!;
    if (SKIP.has(el.tagName) || el.hasAttribute("data-i18n-skip")) continue;
    attrs(el);
    if (wholeElement(el)) {
      // ما استُثني من نصّ العنصر (أزرار ومشغّلات داخله) يُترجم وحده، وكذلك سمات العناصر الداخلية (title…)
      el.querySelectorAll("*").forEach((c) => attrs(c));
      el.querySelectorAll(".pp-player, [data-twin], button").forEach((w) => stack.push(w));
      continue;
    }
    for (let c = el.lastChild; c; c = c.previousSibling) {
      if (c.nodeType === Node.TEXT_NODE) textNode(c as Text);
      else if (c instanceof Element) stack.push(c);
    }
  }
}

function title() {
  const t = document.title;
  if (!AR.test(t)) return;
  const parts = t.split(" · ");
  const en = parts.map((x) => tr(x) ?? x).join(" · ");
  if (en !== t) document.title = en;
}

/** القواميس الطويلة (السِيَر والعلوم واللوحات…) مقسّمة بالقسم: لا تُحمَّل إلا في صفحاته */
const SECTIONS: Record<string, string> = {
  people: "people", schools: "people", museum: "people", network: "people", atlas: "people", map: "people",
  sciences: "sciences", science: "sciences", art: "art", books: "books", shelves: "books",
  magazine: "magazine", "on-this-day": "onthisday", music: "people",
};
const sectionOf = (p: string) => SECTIONS[p.split("/")[1] ?? ""] ?? null;
// لوحة «في مثل هذا اليوم» تظهر في صفحات كثيرة خارج قسمها، فقاموسها يُحمَّل متى وُجدت
// والرئيسية وصفحات الرفوف تعرض بطاقات لوحات ومقالات مجلّة وكتب، فتُحمَّل قواميسها متى ظهرت روابطها في المحتوى
const neededSections = () => [
  sectionOf(location.pathname),
  document.querySelector(".day-panel") ? "onthisday" : null,
  document.querySelector('main a[href^="/art/"]') ? "art" : null,
  document.querySelector('main a[href^="/magazine/"]') ? "magazine" : null,
  document.querySelector('main a[href^="/books/"]') ? "books" : null,
];
const sections = new Map<string, Promise<void>>();
function loadSection(sec: string | null): Promise<void> {
  if (!sec) return Promise.resolve();
  let pr = sections.get(sec);
  if (!pr) {
    pr = fetch(`/i18n/en-${sec}.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: Record<string, string>) => { for (const [k, v] of Object.entries(d)) dict?.set(k, v); })
      .catch(() => undefined);
    sections.set(sec, pr);
  }
  return pr;
}

async function load(): Promise<boolean> {
  if (dict) return true;
  try {
    const r = await fetch("/i18n/en.json");
    const j = (await r.json()) as Dict;
    dict = new Map(Object.entries(j.d));
    pats = j.p.map(([re, rep]) => [new RegExp(re), rep]);
    return true;
  } catch {
    return false;
  }
}

export function Translator() {
  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.lang !== "en") return;
    let obs: MutationObserver | null = null;
    let cancelled = false;
    load().then(async (ok) => {
      if (ok) await Promise.all(neededSections().map(loadSection));
      if (cancelled) return;
      if (ok) {
        walk(document.body);
        title();
        const queue = new Set<Node>();
        let raf = 0;
        const flush = () => {
          raf = 0;
          // تنقّل داخل الموقع إلى قسم لم يُحمَّل قاموسه بعد: حمّله ثم أعد الترجمة
          const missing = neededSections().filter((x): x is string => !!x && !sections.has(x));
          if (missing.length) {
            Promise.all(missing.map(loadSection)).then(() => {
              if (cancelled) return;
              obs?.disconnect();
              walk(document.body);
              obs?.observe(document.body, OPTS);
              obs?.observe(document.head, { childList: true, subtree: true, characterData: true });
            });
          }
          obs?.disconnect();
          queue.forEach((n) => { if (n.isConnected) walk(n); });
          queue.clear();
          title();
          obs?.observe(document.body, OPTS);
          obs?.observe(document.head, { childList: true, subtree: true, characterData: true });
        };
        obs = new MutationObserver((list) => {
          for (const m of list) {
            if (m.type === "childList") m.addedNodes.forEach((n) => queue.add(n));
            else if (m.type === "characterData") queue.add(m.target.parentElement ?? m.target);
            else if (m.target instanceof Element) attrs(m.target);
          }
          if (!raf) raf = requestAnimationFrame(flush);
        });
        const OPTS: MutationObserverInit = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
        obs.observe(document.body, OPTS);
        obs.observe(document.head, { childList: true, subtree: true, characterData: true });
      }
      html.dataset.i18n = "done";
    });
    return () => { cancelled = true; obs?.disconnect(); };
  }, []);
  return null;
}
