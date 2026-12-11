import type { BookSummary } from "./types";

/** أجزاء العمل الواحد: الكتب التي slug لها «<أصل>-<رقم>» وتشترك في العنوان نفسه (الحرب والسلم 1–7، الجحيم…) */
export type PartRef = { slug: string; n: number };
export type ShelfBook = BookSummary & { parts?: PartRef[] };

export function partOf(slug: string): { base: string; n: number } | null {
  const m = /^(.*)-(\d+)$/.exec(slug);
  return m ? { base: m[1], n: Number(m[2]) } : null;
}

/** يضمّ أجزاء العمل الواحد في بطاقة واحدة (بيانات الجزء الأول، مع قائمة الأجزاء ومجموع الصفحات) — طلب المالك 11 ديسمبر */
export function groupParts(books: BookSummary[]): ShelfBook[] {
  const groups = new Map<string, BookSummary[]>();
  for (const b of books) {
    const p = partOf(b.slug);
    if (!p) continue;
    const key = `${p.base}\u0000${b.title}`;
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  const out: ShelfBook[] = [];
  const done = new Set<string>();
  for (const b of books) {
    const p = partOf(b.slug);
    const g = p ? groups.get(`${p.base}\u0000${b.title}`) : undefined;
    if (!g || g.length < 2) { out.push(b); continue; }
    const key = `${p!.base}\u0000${b.title}`;
    if (done.has(key)) continue;
    done.add(key);
    const sorted = [...g].sort((x, y) => partOf(x.slug)!.n - partOf(y.slug)!.n);
    out.push({
      ...sorted[0],
      pageCount: sorted.reduce((s, x) => s + x.pageCount, 0),
      parts: sorted.map((x) => ({ slug: x.slug, n: partOf(x.slug)!.n })),
    });
  }
  return out;
}
