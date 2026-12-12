import type { ReactNode } from "react";
import { WorkPlayer } from "@/components/people/WorkPlayer";
import type { WorkPlay } from "@/lib/work-plays";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const core = (t: string) => t.replace(/[«»]/g, "").trim();

/**
 * يضع مشغّلاً صغيراً بعد أول ذكر لكل مقطوعة مسموعة في نص وصفي (سيرة الموسيقي).
 * العنوان المفرد (كلمة واحدة مثل «البحر» أو «وطني») لا يُطابَق إلا بين «»، كي لا تُخلط بمعناها العادي.
 */
export function withPlays(nodes: ReactNode[], plays: WorkPlay[], seen: Set<string>): ReactNode[] {
  const todo = plays.filter((p) => !seen.has(p.work));
  if (!todo.length) return nodes;
  const alts = todo
    .map((p) => {
      const c = core(p.work);
      return { p, re: c.includes(" ") ? `«?${esc(c)}»?` : `«${esc(c)}»` };
    })
    .sort((a, b) => b.re.length - a.re.length);
  const re = new RegExp(`(?<![\\p{L}\\p{M}])(?:${alts.map((a) => `(${a.re})`).join("|")})(?![\\p{L}\\p{M}])(?: · \u2068[^\u2069]*\u2069)?`, "gu");
  const out: ReactNode[] = [];
  nodes.forEach((n, ni) => {
    if (typeof n !== "string") { out.push(n); return; }
    let last = 0;
    for (const m of n.matchAll(re)) {
      const k = m.slice(1).findIndex((g) => g !== undefined);
      const p = alts[k].p;
      if (seen.has(p.work)) continue;
      seen.add(p.work);
      const end = m.index! + m[0].length;
      out.push(n.slice(last, end), <WorkPlayer key={`play-${ni}-${end}`} inline sources={p.sources} title={p.title} credit={p.credit} creditHref={p.creditHref} />);
      last = end;
    }
    out.push(n.slice(last));
  });
  return out;
}
