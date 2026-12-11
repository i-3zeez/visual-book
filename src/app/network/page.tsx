import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { NetworkGraph, type NetNode } from "@/components/people/NetworkGraph";
import { getAllPeople, getAllRelations, lifeSpan, type PersonField } from "@/lib/people";
import { labelZooms, layoutNetwork, separateNodes } from "@/lib/network-layout";
import { arabicNumber } from "@/lib/text";
import "../people.css";

export const metadata: Metadata = {
  title: "شبكة العلاقات الثقافية",
  description: "اكتشف من أثّر في من بين الأدباء والفلاسفة والرسّامين والموسيقيين عبر العصور والفنون، وكل علاقة موثّقة بمصدرها.",
};

const ORDER: PersonField[] = ["poetry", "literature", "philosophy", "science", "painting", "music"];

export default async function NetworkPage() {
  const [people, edges] = await Promise.all([getAllPeople(), getAllRelations()]);
  const linked = new Set(edges.flatMap((e) => [e.from, e.to]));
  const list = people.filter((p) => linked.has(p.slug));
  const field = new Map(list.map((p) => [p.slug, p.fields[0]]));
  const layout = layoutNetwork(list.map((p) => p.slug), edges.map((e) => ({ from: e.from, to: e.to })), (id) => ORDER.indexOf(field.get(id)!));
  const pos = new Map(separateNodes(layout).map((n) => [n.id, n]));
  const degree = new Map<string, number>();
  for (const e of edges) { degree.set(e.from, (degree.get(e.from) ?? 0) + 1); degree.set(e.to, (degree.get(e.to) ?? 0) + 1); }
  const lz = labelZooms(list.map((p) => ({ id: p.slug, name: p.name, x: pos.get(p.slug)!.x, y: pos.get(p.slug)!.y, degree: degree.get(p.slug) ?? 0 })));
  const nodes: NetNode[] = list.map((p) => ({ id: p.slug, name: p.name, country: p.country, field: p.fields[0], roles: (p.roles ?? []).slice(0, 2), female: p.gender === "female" || undefined, span: lifeSpan(p), x: pos.get(p.slug)!.x, y: pos.get(p.slug)!.y, deg: degree.get(p.slug) ?? 0, lz: lz.get(p.slug) ?? 9 }));
  const fields = ORDER.filter((f) => nodes.some((n) => n.field === f));
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="pp-intro">
          <div className="eyebrow">المتحف الثقافي</div>
          <h1>شبكة العلاقات الثقافية</h1>
          <p>المبدعون لا يعيشون في جزر: شاعر يلهم رسّاماً، وروائي يُلهم موسيقياً، وفيلسوف يتتلمذ عليه طبيب. هنا {arabicNumber(edges.length)} علاقة بين {arabicNumber(nodes.length)} علَماً، كلّ منها موثّق بمصدره.</p>
          <div className="pp-intro-links">
            <Link href="/map" className="btn">الخريطة الثقافية: أعلام كل بلد</Link>
            <Link href="/atlas" className="btn">الأطلس الزمني للثقافة: مَن عاصر مَن؟</Link>
          </div>
          <div className="ornament" aria-hidden>✦</div>
        </section>
        <NetworkGraph nodes={nodes} edges={edges.map(({ from, to, type, note, source }) => ({ from, to, type, note, source }))} fields={fields} />
      </main>
      <SiteFooter />
    </>
  );
}
