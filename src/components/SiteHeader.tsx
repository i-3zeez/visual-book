import Link from "next/link";
import { ViewTransition } from "react";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    // الترويسة لا تنزلق مع الصفحة (انظر globals.css)
    <ViewTransition name="site-header">
      <header className="site-header">
        <div className="container">
          <Link href="/" className="brand" aria-label="الكتاب المرئي — المكتبة">
            <span className="brand-mark">الكتاب المرئي</span>
            <span className="brand-sub">VISUAL BOOK</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>
    </ViewTransition>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        نموذج أولي — النصوص من الملكية العامة، والصور والأصوات الحالية مؤقتة لأغراض العرض.
      </div>
    </footer>
  );
}
