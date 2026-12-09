import Link from "next/link";

/** صفحات التعريف والسياسات: فهرس جانبي بينها (بشكل فهرس «عن مَرقوم») يُظلّل الصفحة الحالية */
export const POLICY_PAGES = [
  { href: "/vision", label: "رؤية المنصّة" },
  { href: "/publishing-policy", label: "سياسة النشر" },
  { href: "/terms", label: "شروط الاستخدام" },
  { href: "/privacy", label: "سياسة الخصوصيّة" },
  { href: "/contact", label: "تواصل معنا" },
  { href: "/report", label: "الإبلاغ عن محتوى" },
] as const;

export function PolicyNav({ current }: { current: (typeof POLICY_PAGES)[number]["href"] }) {
  return (
    <nav className="about-spy" aria-label="صفحات المنصّة">
      <div className="about-spy-list">
        {POLICY_PAGES.map((p) => (
          <Link key={p.href} href={p.href} data-active={p.href === current || undefined} aria-current={p.href === current ? "page" : undefined}>
            {p.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** توقيع موحّد أسفل صفحات السياسات */
export function PolicySign({ text = "إدارة منصّة مَرقوم" }: { text?: string }) {
  return (
    <footer className="owner-sign">
      <p className="owner-name">{text}</p>
    </footer>
  );
}
