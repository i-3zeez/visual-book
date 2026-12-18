import type { Metadata } from "next";
import { NetworkEraPage } from "@/components/people/NetworkEraPage";
import { shareMeta } from "@/lib/og";

export const metadata: Metadata = {
  title: "شبكة العلاقات الثقافية",
  description: "اكتشف من أثّر في من بين الأدباء والفلاسفة والرسّامين والموسيقيين عبر العصور والفنون، وكل علاقة موثّقة بمصدرها.",
  ...shareMeta({ title: "شبكة العلاقات الثقافية", description: "اكتشف من أثّر في من بين الأدباء والفلاسفة والرسّامين والموسيقيين عبر العصور والفنون، وكل علاقة موثّقة بمصدرها.", path: "/network" }),
};

export default function NetworkPage() {
  return <NetworkEraPage era={0} />;
}
