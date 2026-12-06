import type { WordTiming } from "./types";

/** يجب أن تطابق tokenize في scripts/lib.mjs */
export function tokenize(text: string): [number, number][] {
  const out: [number, number][] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
  return out;
}

export interface Token {
  i: number;
  from: number;
  to: number;
  start?: number;
  end?: number;
}

/**
 * تقسيم النص إلى فقرات، وكل فقرة إلى كلمات مع ربط كل كلمة بتوقيتها إن وجد.
 * النص يُعرض دائماً بقصّ النص الأصلي بالمواضع، لذا لا يتغيّر حرف واحد منه.
 */
export function buildParagraphs(text: string, timings?: WordTiming[]): Token[][] {
  const words: Token[] = timings?.length
    ? timings.map(([from, to, start, end], i) => ({ i, from, to, start, end }))
    : tokenize(text).map(([from, to], i) => ({ i, from, to }));
  const paragraphs: Token[][] = [[]];
  let last = 0;
  for (const w of words) {
    if (/\n\s*\n/.test(text.slice(last, w.from)) && paragraphs.at(-1)!.length) paragraphs.push([]);
    paragraphs.at(-1)!.push(w);
    last = w.to;
  }
  return paragraphs;
}

/** بحث ثنائي عن الكلمة الجارية عند الزمن t */
export function findActiveWord(timings: WordTiming[], t: number): number {
  let lo = 0, hi = timings.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (timings[mid][2] <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

const nf = new Intl.NumberFormat("ar-u-nu-arab");
export const arabicNumber = (n: number) => nf.format(n);

export function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${arabicNumber(m)}:${arabicNumber(Math.floor(s / 10))}${arabicNumber(s % 10)}`;
}

export function formatDuration(sec: number): string {
  const min = Math.round(sec / 60);
  if (min < 1) return "أقل من دقيقة";
  if (min === 1) return "دقيقة واحدة";
  if (min === 2) return "دقيقتان";
  if (min <= 10) return `${arabicNumber(min)} دقائق`;
  return `${arabicNumber(min)} دقيقة`;
}
