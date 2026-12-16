import "server-only";
import { cache } from "react";
import { getBook, getBookSlugs, getPage } from "./books";
import { artImageUrl, getAllArtworks } from "./art";
import { DEFAULT_SHELF } from "./shelves";
import { MOODS, isMoodId, type MoodId, type MoodPick, type MoodPools, type MoodSlot } from "./moods";
import type { Book, Page } from "./types";
import { getPerson, personHref } from "./people";
import { commonsAudioSources } from "./commons-audio";
import { commonsPage } from "./art";
import { MOOD_MUSIC } from "./mood-music";
import { workTitle } from "@/lib/work-title";

/**
 * مجمّع اقتراحات «المزاج الثقافي» من المحتوى الثابت، يُحسب وقت البناء.
 * الكتب غير المعتمدة الحقوق لا تمرّ أصلاً (getBook يعيد null لها)، ولا المخفيّة.
 */

const SLOT_OF_SHELF: Record<string, MoodSlot> = { books: "book", poetry: "poem" };

/** مقتطف نثري قصير يُقطع عند حدّ كلمة */
export function proseExcerpt(text: string, max = 230) {
  const first = text.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p.length > 40) ?? text.trim();
  const flat = first.replace(/\s+/g, " ");
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[،,؛:.]+$/, "")}…`;
}

/** أول بيتين من صفحة شعر: الشطران في سطرين، والبيت مفصول بسطر فارغ ← «صدر *** عجز» لكل بيت */
export function verseExcerpt(text: string, verses = 2) {
  return text
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").map((s) => s.trim()).filter(Boolean))
    .filter((b) => b.length)
    .slice(0, verses)
    .map((b) => (b.length === 2 ? `${b[0]} *** ${b[1]}` : b.join(" ")))
    .join("\n");
}

const moodsOf = (v: unknown): MoodId[] => (Array.isArray(v) ? v.filter(isMoodId) : []);

function pagePick(book: Book, id: string, page: Page, slot: MoodSlot): MoodPick {
  const verse = page.form === "verse";
  const scene = page.scene?.title;
  const base = { key: `${book.slug}/${id}`, slot, by: book.author, href: `/books/${book.slug}/read/${id}` };
  const excerpt = verse ? verseExcerpt(page.text) : proseExcerpt(page.text);
  if (slot === "book") {
    return {
      ...base, title: book.title, from: scene ? `مقطع مقترح: ${scene}` : undefined, excerpt,
      image: { src: book.cover.src, alt: book.cover.alt, overlayTitle: book.cover.overlayTitle },
    };
  }
  return {
    ...base,
    title: scene ?? page.chapter ?? book.title,
    from: slot === "poem" ? [book.title, page.chapter].filter(Boolean).join(" · ") : book.title,
    excerpt, verse,
    source: { title: book.title, author: book.author, cover: { src: book.cover.src, alt: book.cover.alt, overlayTitle: book.cover.overlayTitle } },
  };
}

export const getMoodPools = cache(async (): Promise<MoodPools> => {
  const pools = Object.fromEntries(
    MOODS.map((m) => [m.id, { poem: [], reflection: [], art: [], book: [], music: [] }]),
  ) as unknown as MoodPools;

  const books = (await Promise.all((await getBookSlugs()).map(getBook))).filter(
    (b): b is Book => !!b && b.status !== "hidden",
  );
  for (const book of books) {
    // كتب الخواطر والمقالات (قسم تحت الكتب منذ 16 ديسمبر) تبقى في خانة «خاطرة»
    const slot = book.section === "essays" ? "reflection" : SLOT_OF_SHELF[book.shelf ?? DEFAULT_SHELF];
    if (!slot) continue;
    const tagged = new Set<MoodId>();
    for (const id of book.pages) {
      const page = await getPage(book.slug, id);
      const moods = moodsOf(page?.moods);
      if (!page || !moods.length) continue;
      const pick = pagePick(book, id, page, slot);
      for (const m of moods) {
        pools[m][slot].push(pick);
        tagged.add(m);
      }
    }
    // وسم الكتاب كاملاً يُستعمل لمزاجٍ لم تُوسم له صفحة بعينها: يُقترح من أول صفحة
    for (const m of moodsOf(book.moods)) {
      if (tagged.has(m) || !book.pages.length) continue;
      const page = await getPage(book.slug, book.pages[0]);
      if (page) pools[m][slot].push(pagePick(book, book.pages[0], page, slot));
    }
  }

  for (const art of await getAllArtworks()) {
    const pick: MoodPick = {
      key: `art/${art.slug}`, slot: "art", title: art.title,
      by: art.artist.name, from: [art.date, art.movement].filter(Boolean).join(" · "),
      excerpt: art.summary, href: `/art/${art.slug}`,
      image: { src: artImageUrl(art.image, 640), alt: art.image.alt },
    };
    for (const m of moodsOf(art.moods)) pools[m].art.push(pick);
  }

  // اقتراح استماع: مقطوعات لها تسجيل حرّ في كومنز
  for (const [mood, list] of Object.entries(MOOD_MUSIC) as [MoodId, { person: string; work: string }[]][]) {
    for (const { person, work } of list) {
      const p = await getPerson(person);
      const w = p?.status === "hidden" ? undefined : p?.works.find((x) => x.title === work);
      if (!p || !w?.audio || (!w.audio.src && !w.audio.commons)) continue;
      pools[mood].music.push({
        key: `music/${person}/${work}`, slot: "music", title: workTitle(w), by: p.name,
        from: [w.kind, w.audio.part].filter(Boolean).join(" · "),
        excerpt: w.note, href: personHref(person),
        audio: {
          sources: w.audio.src ? [{ src: w.audio.src, type: "audio/mpeg" }] : commonsAudioSources(w.audio.commons!),
          credit: [w.audio.performer, w.audio.license].filter(Boolean).join(" · ") || "ويكيميديا كومنز",
          creditHref: w.audio.commons ? commonsPage(w.audio.commons) : undefined,
        },
      });
    }
  }
  return pools;
});

/** الأمزجة التي لها اقتراحات في ثلاث خانات على الأقل (تُعرض أزرارها في الرئيسية) */
export const getMoodEligible = cache(async (): Promise<MoodId[]> => {
  const pools = await getMoodPools();
  return MOODS.map((m) => m.id).filter((id) => Object.values(pools[id]).filter((l) => l.length > 0).length >= 3);
});
