import Link from "next/link";
import type { ReactNode } from "react";
import { UNIT_NAMES, type PersonLinker } from "@/lib/person-links";
import { withWorkEn } from "@/lib/work-title";

export interface LinkCtx {
  linker: PersonLinker | null;
  /** صفحة العلَم الحالية: لا يُربط اسمه بنفسه */
  self?: string;
  /** من رُبط في هذه الكتلة: يُربط أول ذكر فقط */
  seen?: Set<string>;
  /** صنف إضافي للاسم (أسماء العلماء في العلوم بين تنصيص) */
  nameClass?: string;
  /** تمييز الأسماء غير المربوطة أيضاً بالصنف nameClass (منطق العلوم) */
  extra?: RegExp | null;
  /** خريطة عناوين بديلة لـlinker.workEn (صفحة العلَم: العامة + أعماله) */
  workEn?: Map<string, string>;
}

const UNIT_CTX = /[0-9٠-٩]|وحد/;
/** اسم صار وحدة قياس وسبقه رقم: «١٠ نيوتن» لا تُربط بنيوتن */
export const isUnitUse = (text: string, at: number, name: string) => UNIT_NAMES.has(name) && UNIT_CTX.test(text.slice(Math.max(0, at - 14), at));

/** يحوّل نصاً عادياً إلى عناصر تربط أسماء الأعلام بصفحاتهم */
export function linkPeople(text: string, ctx: LinkCtx): ReactNode[] {
  const { linker, self, nameClass } = ctx;
  if (!linker) return [text];
  const seen = ctx.seen ?? new Set<string>();
  // الاسم الإنجليزي بعد ذكر المقطوعة (طلب أبو سعود 12 ديسمبر)
  text = withWorkEn(text, ctx.workEn ?? linker.workEn, seen);
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(linker.re)) {
    const name = m[2];
    const slug = linker.slugOf.get(name);
    const at = m.index! + m[1].length;
    if (!slug || slug === self || seen.has(slug)) continue;
    if (isUnitUse(text, at, name)) continue;
    seen.add(slug);
    out.push(text.slice(last, at), <Link key={`${at}-${slug}`} href={`/people/${slug}`} className={nameClass ? `person-link ${nameClass}` : "person-link"}>{name}</Link>);
    last = at + name.length;
  }
  out.push(text.slice(last));
  return out;
}

/** نص بأسماء أعلام مربوطة؛ seen مشترك لربط أول ذكر فقط داخل الكتلة نفسها */
export function PeopleText({ text, ...ctx }: { text: string } & LinkCtx) {
  return <>{linkPeople(text, ctx)}</>;
}
