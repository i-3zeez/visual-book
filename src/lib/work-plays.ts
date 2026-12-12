import "server-only";
import { commonsPage } from "@/lib/art";
import { commonsAudioSources } from "@/lib/commons-audio";
import { getPeopleMap } from "@/lib/people";
import type { Person } from "@/lib/people-types";
import { workTitle } from "@/lib/work-title";

/** ما يحتاجه المشغّل الصغير داخل السطر لمقطوعة لها تسجيل حرّ في works[].audio */
export interface WorkPlay {
  /** عنوان العمل كما في قائمة الأعمال */
  work: string;
  title: string;
  /** الاسم الإنجليزي للعمل */
  en?: string;
  sources: { src: string; type?: string }[];
  credit: string;
  creditHref?: string;
}

function playOf(person: Person, w: Person["works"][number]): WorkPlay | null {
  const au = w.audio ?? w.moreAudio?.[0];
  if (!au) return null;
  return {
    work: w.title,
    en: w.titleEn,
    title: `${person.name}: ${workTitle(w)}${au.part ? `، ${au.part}` : ""}`,
    sources: au.src ? [{ src: au.src, type: "audio/mpeg" }] : commonsAudioSources(au.commons!),
    credit: [au.part, au.performer, au.license].filter(Boolean).join(" · "),
    creditHref: au.commons ? commonsPage(au.commons) : undefined,
  };
}

/** كل أعمال العلَم المسموعة (لربطها حيث تُذكر في سيرته) */
export function personPlays(person: Person): WorkPlay[] {
  return person.works.map((w) => playOf(person, w)).filter((x): x is WorkPlay => !!x);
}

/** علامة مقطوعة في نص المجلّة: {♪ slug | عنوان العمل} */
export const PLAY_TOKEN = /\{♪\s*([a-z0-9-]+)\s*\|\s*([^}]+?)\s*\}/g;

/** يحلّ علامات المقطوعات في نص؛ يُفشل البناء إن لم يوجد العمل أو لا تسجيل له */
export async function resolvePlayTokens(text: string): Promise<Map<string, WorkPlay>> {
  const people = await getPeopleMap();
  const out = new Map<string, WorkPlay>();
  for (const m of text.matchAll(PLAY_TOKEN)) {
    const person = people.get(m[1]);
    const w = person?.works.find((x) => x.title === m[2]);
    const play = person && w ? playOf(person, w) : null;
    if (!play) throw new Error(`مقطوعة غير موجودة أو بلا تسجيل: ${m[0]}`);
    out.set(`${m[1]}|${m[2]}`, play);
  }
  return out;
}
