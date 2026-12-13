import Link from "next/link";

const PAGES = [
  { href: "/network", name: "شبكة العلاقات الثقافية" },
  { href: "/map", name: "الخريطة الثقافية" },
  { href: "/atlas", name: "الأطلس الزمني للثقافة" },
  { href: "/history", name: "التاريخ" },
  { href: "/cities", name: "مدن ومدنيّات" },
];

/** تنقّل سريع بين صفحات «استكشف» بترتيب القائمة، والحالية مميّزة */
export function ExploreSwitch({ current, className = "atlas-links" }: { current: string; className?: string }) {
  return (
    <nav className={className} aria-label="انتقال سريع">
      {PAGES.map((p) => p.href === current
        ? <Link key={p.href} href={p.href} className="btn btn-primary" aria-current="page" scroll={false}>{p.name}</Link>
        : <Link key={p.href} href={p.href} className="btn" scroll={false}>{p.name}</Link>)}
    </nav>
  );
}
