"use client";

import { useEffect, useState } from "react";

/**
 * فهرس جانبي لصفحة «عن مَرقوم»: يُظلّل القسم الذي يقرؤه الزائر الآن، والضغط ينقل إليه مباشرة.
 * على الشاشات العريضة شريط ثابت على اليمين، وعلى الجوال شريط أفقي ثابت تحت الترويسة.
 */
export function AboutToc({ items, title }: { items: { id: string; label: string }[]; title?: string }) {
  const [active, setActive] = useState<string | undefined>(undefined);
  // اسم الصفحة أعلى الفهرس لا يظهر إلا بعد أن يتجاوز الزائر عنوانها الكبير (طلب المالك 11 ديسمبر)
  const [past, setPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current: string | undefined;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= line) current = it.id;
      }
      // آخر الصفحة: القسم الأخير
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = items[items.length - 1]?.id;
      setActive(current);
      const h1 = document.querySelector<HTMLElement>("main h1");
      setPast(!!h1 && h1.getBoundingClientRect().bottom < 0);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  // إبقاء العنصر المظلّل ظاهراً في الشريط الأفقي على الجوال
  useEffect(() => {
    const a = document.querySelector<HTMLElement>(`.about-spy a[data-active]`);
    const bar = a?.parentElement;
    if (a && bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.clientWidth) / 2, behavior: "smooth" });
    }
  }, [active]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    setActive(id);
    const top = el.getBoundingClientRect().top + window.scrollY - (window.innerWidth > 1100 ? 90 : 140);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav className="about-spy" aria-label="أقسام الصفحة">
      {title && <p className="about-spy-title" data-shown={past || undefined} aria-hidden={!past || undefined}>{title}</p>}
      <div className="about-spy-list">
        {items.map((it) => (
          <a
            key={it.id}
            href={`#${it.id}`}
            data-active={active === it.id || undefined}
            aria-current={active === it.id ? "location" : undefined}
            onClick={(e) => go(e, it.id)}
          >
            {it.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
