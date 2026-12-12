import "server-only";
import { commonsPage } from "@/lib/art";
import { commonsAudioSources } from "@/lib/commons-audio";
import { getAllPeople, personHref } from "@/lib/people";
import radio from "../../content/site/radio.json";

/** مقطوعة في إذاعة مَرقوم */
export interface RadioTrack {
  title: string;
  /** المؤلّف */
  by: string;
  /** صفحة المؤلّف في مَرقوم إن وُجدت */
  href?: string;
  /** الجزء المسجّل أو المؤدّي */
  note?: string;
  sources: { src: string; type?: string }[];
  creditHref?: string;
}

/** مقطوعة مضافة يدوياً: ملف من كومنز (commons) أو رابط MP3 خارجي (src) */
interface CustomTrack { title: string; by: string; src?: string; commons?: string; href?: string; note?: string }

function customTrack(t: CustomTrack): RadioTrack | null {
  if (t.commons) return { title: t.title, by: t.by, href: t.href, note: t.note, sources: commonsAudioSources(t.commons), creditHref: commonsPage(t.commons) };
  if (t.src && /^https:\/\//.test(t.src)) return { title: t.title, by: t.by, href: t.href, note: t.note, sources: [{ src: t.src }] };
  return null;
}

/**
 * قائمة الإذاعة قابلة للاستبدال من content/site/radio.json:
 * - source = "works": كل تسجيلات أعمال الموسيقيين (works[].audio و moreAudio) من كومنز مباشرة.
 *   التسجيلات المحلية في public/audio تُستبعد حتى لا يُحمَّل صوت من استضافة الموقع، والمقدّمات المنطوقة لا تُشغَّل.
 * - tracks: مقطوعات مضافة يدوياً (commons أو رابط https خارجي مثل Cloudflare R2)، تُضاف للقائمة.
 * - source = "custom": tracks وحدها بدل تسجيلات الأعمال.
 * - exclude: أسماء ملفات كومنز تُستبعد من الإذاعة (لاستبدال تسجيل بآخر).
 */
export async function getRadioTracks(): Promise<RadioTrack[]> {
  const custom = ((radio.tracks ?? []) as CustomTrack[]).map(customTrack).filter((x): x is RadioTrack => !!x);
  if (radio.source === "custom") return custom;
  const out: RadioTrack[] = [...custom];
  const seen = new Set<string>();
  const excluded = new Set<string>(((radio as { exclude?: string[] }).exclude ?? []));
  for (const p of await getAllPeople("music")) {
    for (const w of p.works) {
      for (const au of [w.audio, ...(w.moreAudio ?? [])]) {
        if (!au?.commons || seen.has(au.commons) || excluded.has(au.commons)) continue;
        seen.add(au.commons);
        out.push({
          title: w.title,
          by: p.name,
          href: personHref(p.slug),
          note: [au.part, au.performer].filter(Boolean).join(" · ") || undefined,
          sources: commonsAudioSources(au.commons),
          creditHref: commonsPage(au.commons),
        });
      }
    }
  }
  return out;
}

export const RADIO_ENABLED = radio.enabled !== false;
export const RADIO_NAME = radio.name || "إذاعة مَرقوم";
