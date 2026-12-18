import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NetworkEraPage } from "@/components/people/NetworkEraPage";
import { NETWORK_ERAS } from "@/lib/network-eras";
import { shareMeta } from "@/lib/og";

export const dynamicParams = false;
export function generateStaticParams() {
  return NETWORK_ERAS.slice(1).map((e) => ({ era: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ era: string }> }): Promise<Metadata> {
  const { era } = await params;
  const e = NETWORK_ERAS.find((x) => x.id === era);
  if (!e) return {};
  const title = `شبكة العلاقات الثقافية: ${e.title}`;
  const description = `من أثّر في من بين أعلام ${e.title} (${e.range})، وكل علاقة موثّقة بمصدرها.`;
  return { title, description, ...shareMeta({ title, description, path: e.href }) };
}

export default async function NetworkEra({ params }: { params: Promise<{ era: string }> }) {
  const { era } = await params;
  const i = NETWORK_ERAS.findIndex((x) => x.id === era);
  if (i < 1) notFound();
  return <NetworkEraPage era={i} />;
}
