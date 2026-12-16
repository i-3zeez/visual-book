import "server-only";
import { getAllBooks, getBook, getPage } from "./books";
import { getAllArtworks } from "./art";
import { getAllPeople, getAllSchools, personHref, schoolHref, FIELD_LABELS, type Person } from "./people";
import { getIssues, getIssueArticles, issueHref, articleHref } from "./magazine";
import { countryNames, getAtlasPeople } from "./atlas";
import { SHELVES, subHref, type ShelfDef } from "./shelves";
import { EXPLORE, HISTORY_LINKS, SCIENCE_LINKS } from "./explore";
import { getAllEntries, getHistoryEvents } from "./history";
import { HISTORY_DESC, historyHref, historySection } from "./history-types";
import { getAllScienceEntries, getBranch, scienceHref } from "./sciences";
import { arabicNumber } from "./text";
import type { SearchEntry, SearchScope } from "./search";

type Scope = Exclude<SearchScope, "all">;

/** أقسام العلَم في البحث: الأعلام دائماً، والموسيقى والعلماء والرسم والشعر بحسب مجالاته */
function personScopes(p: Person): Scope[] {
  const s: Scope[] = ["people"];
  if (p.fields.includes("music")) s.push("music");
  if (p.fields.includes("science")) s.push("science");
  if (p.fields.includes("painting")) s.push("art");
  if (p.fields.includes("poetry")) s.push("poetry");
  if (p.fields.includes("history")) s.push("history");
  return s;
}

/**
 * يبني فهرس البحث لكل أقسام مَرقوم من المحتوى المنشور فقط
 * (الكتب المعتمدة الحقوق، الأعلام غير المخفيين، أعداد المجلة غير المسودّة).
 */
export async function buildSearchIndex(): Promise<SearchEntry[]> {
  const out: SearchEntry[] = [];

  // الأقسام نفسها
  out.push({ t: "الرئيسية", h: "/", k: "section", s: ["pages"], x: "مَرقوم" });
  for (const shelf of SHELVES as readonly ShelfDef[]) {
    out.push({ t: shelf.name, d: shelf.description, h: `/shelves/${shelf.id}`, k: "section", s: ["pages"], x: shelf.short, w: 2 });
    for (const sub of shelf.subs ?? []) {
      out.push({ t: sub.name, d: shelf.short, h: subHref(shelf.id, sub.id), k: "section", s: ["pages"], x: sub.description, w: 1 });
    }
  }
  out.push({ t: "المجلّة الشهرية", h: "/magazine", k: "section", s: ["pages", "magazine"], w: 2 });
  out.push({ t: "المعارف والعلوم", d: "الفلسفة والفِكر، علوم اللغة والدلالة، العلوم الإنسانية والاجتماعية، العلوم السياسية والاقتصادية، العلوم الطبيعية والتطبيقية", h: "/sciences", k: "section", s: ["pages", "science"], w: 2 });
  for (const e of SCIENCE_LINKS) out.push({ t: e.name, d: e.description, h: e.href, k: "section", s: ["pages", "science"], w: 2 });
  out.push({ t: "التاريخ والحضارات", d: HISTORY_DESC, h: "/history", k: "section", s: ["pages", "history"], w: 2 });
  for (const e of HISTORY_LINKS) out.push({ t: e.name, d: e.description, h: e.href, k: "section", s: ["pages", "history"], w: 2 });
  for (const e of EXPLORE) out.push({ t: e.name, d: e.description, h: e.href, k: "section", s: ["pages"], w: 2 });

  // الكتب وأبوابها
  for (const b of await getAllBooks()) {
    // كتب الخواطر والمقالات لها رقاقتها في البحث وإن كانت تحت الكتب
    const shelf = (b.section === "essays" ? "essays" : b.shelf) as Scope;
    out.push({
      t: b.title, d: b.author, h: `/books/${b.slug}`, k: "book", s: [shelf],
      x: [b.subtitle, b.category, ...(b.tags ?? [])].filter(Boolean).join(" "), w: 5,
    });
    const book = await getBook(b.slug);
    if (!book) continue;
    const seen = new Set<string>();
    for (const id of book.pages) {
      const page = await getPage(b.slug, id);
      const chapter = page?.chapter?.trim();
      if (!chapter || seen.has(chapter) || chapter === b.title) continue;
      seen.add(chapter);
      out.push({ t: chapter, d: b.title, h: `/books/${b.slug}/read/${id}`, k: "chapter", s: [shelf] });
    }
  }

  // اللوحات
  for (const a of await getAllArtworks()) {
    out.push({
      t: a.title, d: a.artist.name, h: `/art/${a.slug}`, k: "artwork", s: ["art"],
      x: [a.originalTitle, a.artist.nameLatin, a.movement, a.location?.museum, ...(a.tags ?? [])].filter(Boolean).join(" "), w: 4,
    });
  }

  // الأعلام وأعمالهم
  for (const p of await getAllPeople()) {
    const s = personScopes(p);
    out.push({
      t: p.name, d: p.epithet ?? p.roles.slice(0, 2).join("، "), h: personHref(p.slug), k: "person", s, f: p.country,
      x: [p.fullName, p.nameLatin, p.era, ...p.roles, ...p.fields.map((f) => FIELD_LABELS[f])].filter(Boolean).join(" "), w: 4,
    });
    const seen = new Set<string>();
    for (const w of p.works ?? []) {
      if (seen.has(w.title)) continue;
      seen.add(w.title);
      const href = w.ref?.type === "book" ? `/books/${w.ref.slug}` : w.ref?.type === "art" ? `/art/${w.ref.slug}` : personHref(p.slug);
      out.push({ t: w.title, d: p.name, h: href, k: "work", s, x: [w.titleEn, w.titleOriginal, w.kind].filter(Boolean).join(" ") });
    }
  }
  for (const sc of await getAllSchools()) {
    out.push({
      t: sc.name, d: sc.period.label ?? String(sc.period.from), h: schoolHref(sc.slug), k: "school",
      s: ["schools", ...(sc.fields.includes("music") ? (["music"] as Scope[]) : [])], x: sc.nameLatin, w: 3,
    });
  }

  // أقسام العلوم: قوانين الفيزياء ومواد الفَلَك والطب
  for (const e of await getAllScienceEntries()) {
    out.push({ t: e.title, d: [getBranch(e.branch)?.name, getBranch(e.branch)?.kinds.find((k) => k.id === e.kind)?.name].filter(Boolean).join(" · "), h: scienceHref(e), k: "topic", s: ["science"], x: [e.titleLatin, e.summary].filter(Boolean).join(" "), w: 3 });
  }

  // التاريخ والحضارات: المداخل وأحداث الخطّ الزمني
  for (const e of getAllEntries()) {
    out.push({ t: e.name, d: historySection(e.section)?.name, h: historyHref(e.section, e.slug), k: e.section === "cities" ? "city" : "civ", s: ["history"], x: [e.nameLatin, ...(e.names ?? []), e.summary].filter(Boolean).join(" "), w: 3 });
  }
  for (const e of await getHistoryEvents()) {
    out.push({ t: e.title, d: e.dateLabel, h: `/history#e-${e.id}`, k: "event", s: ["history"], x: e.text, w: 1 });
  }

  // المجلة
  for (const issue of await getIssues()) {
    out.push({ t: issue.title, d: `العدد ${arabicNumber(issue.number)} · ${issue.month}`, h: issueHref(issue.slug), k: "issue", s: ["magazine"], x: issue.coverLine, w: 3 });
    for (const a of await getIssueArticles(issue.slug)) {
      out.push({ t: a.title, d: a.section, h: articleHref(issue.slug, a.slug), k: "article", s: ["magazine"], x: [a.kicker, a.dek, a.author].filter(Boolean).join(" "), w: 3 });
    }
  }

  // البلدان التي لها أعلام على الخريطة الثقافية
  const names = countryNames();
  const counts = new Map<string, number>();
  for (const p of await getAtlasPeople()) {
    if (p.country) counts.set(p.country, (counts.get(p.country) ?? 0) + 1);
  }
  for (const [code, n] of counts) {
    if (!names[code]) continue;
    out.push({ t: names[code], d: `${arabicNumber(n)} من الأعلام`, h: `/map?c=${code}`, k: "country", s: ["places"], w: 1 });
  }

  return out;
}
