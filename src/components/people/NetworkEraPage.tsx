import Link from "next/link";
import { ExploreSwitch } from "@/components/ExploreSwitch";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { NetworkGraph, type NetNode, type OutNode } from "@/components/people/NetworkGraph";
import { getAllPeople, getAllRelations, lifeSpan, type PersonField } from "@/lib/people";
import { labelZooms, layoutNetwork, separateNodes } from "@/lib/network-layout";
import { NETWORK_ERAS, eraIndexOf } from "@/lib/network-eras";
import { arabicNumber } from "@/lib/text";
import "@/app/people.css";

const ORDER: PersonField[] = ["poetry", "literature", "philosophy", "science", "painting", "music"];

/** صفحة عصر واحد من شبكة العلاقات: تُرسم أعلامه وعلاقاتهم فيما بينهم، وتُذكر علاقاتهم بأعلام العصور الأخرى في اللوحة الجانبية */
export async function NetworkEraPage({ era }: { era: number }) {
  const [people, all] = await Promise.all([getAllPeople(), getAllRelations()]);
  const eraOf = new Map(people.map((p) => [p.slug, eraIndexOf(p)]));
  const linked = new Set(all.flatMap((e) => [e.from, e.to]));
  const counts = NETWORK_ERAS.map((_, i) => people.filter((p) => linked.has(p.slug) && eraOf.get(p.slug) === i).length);
  const list = people.filter((p) => linked.has(p.slug) && eraOf.get(p.slug) === era);
  const inEra = new Set(list.map((p) => p.slug));
  const edges = all.filter((e) => inEra.has(e.from) || inEra.has(e.to));
  const inner = edges.filter((e) => inEra.has(e.from) && inEra.has(e.to));
  const field = new Map(list.map((p) => [p.slug, p.fields[0]]));
  const layout = layoutNetwork(list.map((p) => p.slug), inner, (id) => ORDER.indexOf(field.get(id)!));
  const pos = new Map(separateNodes(layout, 40).map((n) => [n.id, n]));
  const degree = new Map<string, number>();
  for (const e of edges) { degree.set(e.from, (degree.get(e.from) ?? 0) + 1); degree.set(e.to, (degree.get(e.to) ?? 0) + 1); }
  const lz = labelZooms(list.map((p) => ({ id: p.slug, name: p.name, x: pos.get(p.slug)!.x, y: pos.get(p.slug)!.y, degree: degree.get(p.slug) ?? 0 })));
  const nodes: NetNode[] = list.map((p) => ({ id: p.slug, name: p.name, country: p.country, field: p.fields[0], roles: (p.roles ?? []).slice(0, 2), female: p.gender === "female" || undefined, span: lifeSpan(p), x: pos.get(p.slug)!.x, y: pos.get(p.slug)!.y, deg: degree.get(p.slug) ?? 0, lz: lz.get(p.slug) ?? 9 }));
  const outIds = new Set(edges.flatMap((e) => [e.from, e.to]).filter((id) => !inEra.has(id)));
  const outside: OutNode[] = people.filter((p) => outIds.has(p.slug)).map((p) => ({ id: p.slug, name: p.name, country: p.country, role: p.roles?.[0], era: eraOf.get(p.slug)! }));
  const fields = ORDER.filter((f) => nodes.some((n) => n.field === f));
  const cur = NETWORK_ERAS[era];
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="pp-intro">
          <div className="eyebrow">المتحف الثقافي</div>
          <h1>شبكة العلاقات الثقافية</h1>
          <p>المُلهِمون لا يَعيشون في جُزُرٍ فَقَط، بل في مُخَيِّلة أحدهم: فهُنالِك شاعر ألهَمَ رسَّاماً، وروائي ألهَمَ موسيقيًّا، وفَيلَسوف تَتَلمَذَ على يده طَبيب</p>
          <p>ابحث عن من تَرغَب في الأسفل، وسَتَجِد ما يُشبِع شَغَفك -بمشيئةِ الله-</p>
          <ExploreSwitch current="/network" className="pp-intro-links" />
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <nav className="nw-eras" aria-label="العصور">
          {NETWORK_ERAS.map((e, i) => (
            <Link key={e.id} href={e.href} className="nw-era" aria-current={i === era ? "page" : undefined} prefetch={false}>
              <strong>{e.title}</strong>
              <small>{e.range}، {arabicNumber(counts[i])} علَماً</small>
            </Link>
          ))}
        </nav>
        <h2 className="nw-era-title">{cur.title} <small>({cur.range})</small></h2>
        <NetworkGraph
          nodes={nodes} outside={outside} eras={NETWORK_ERAS.map(({ title, href }) => ({ title, href }))}
          edges={edges.map(({ from, to, type, note, source }) => ({ from, to, type, note, source }))} fields={fields} />
      </main>
      <SiteFooter />
    </>
  );
}
