import "server-only";
import { commonsImage } from "./art";
import { lifeSpan, type Person } from "./people-types";

/** رابط صورة العلَم بالعرض المطلوب (كومنز أو ملف محلي) */
export function portraitUrl(p: Person, width: number) {
  if (!p.portrait) return undefined;
  if (p.portrait.src) return p.portrait.src;
  return p.portrait.commons ? commonsImage(p.portrait.commons, width) : undefined;
}
import type { PersonCardData } from "@/components/people/PersonCard";

export function toCard(p: Person): PersonCardData {
  return {
    slug: p.slug,
    name: p.name,
    epithet: p.epithet,
    span: lifeSpan(p),
    roles: p.roles,
    fields: p.fields,
    era: p.era,
    country: p.country,
    portrait: portraitUrl(p, 320),
    imagined: p.portrait?.imagined,
    focus: p.portrait?.focus,
    born: p.born?.year ?? p.died?.year,
  };
}
