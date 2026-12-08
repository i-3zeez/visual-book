import "server-only";
import { commonsImage } from "./art";
import { lifeSpan, type Person } from "./people-types";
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
    portrait: p.portrait ? commonsImage(p.portrait.commons, 320) : undefined,
    born: p.born?.year ?? p.died?.year,
  };
}
