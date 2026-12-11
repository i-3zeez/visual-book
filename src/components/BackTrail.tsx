"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * مسار الرجوع: يتذكّر الصفحات التي مرّ بها الزائر في هذه الجلسة (sessionStorage)
 * ويعرض أعلى كل صفحة مستطيلاً زجاجياً يرجعه خطوة أو خطوتين في الطريق الذي سلكه فعلاً،
 * مثل: «رجوع إلى تشايكوفسكي» ثم «رجوع إلى بمَ تشعر اليوم؟».
 * إن عاد إلى صفحة في المسار يُقصّ المسار عندها، فلا يدور في حلقة.
 */

type Step = { p: string; t: string };
const KEY = "marqom-trail";
const MAX = 12;

function read(): Step[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s) => s && typeof s.p === "string") : [];
  } catch {
    return [];
  }
}
function write(steps: Step[]) {
  try { sessionStorage.setItem(KEY, JSON.stringify(steps.slice(-MAX))); } catch { /* تصفّح خاص */ }
}

/** اسم الصفحة الحالية كما يراه الزائر */
function currentTitle(): string {
  const url = new URL(location.href);
  if (url.pathname === "/") return url.searchParams.get("mood") ? "بمَ تشعر اليوم؟" : "الرئيسية";
  const t = document.title.split(" · ")[0].split(" — ")[0].trim();
  return t || document.querySelector("main h1")?.textContent?.trim() || "الصفحة السابقة";
}
const here = () => location.pathname + location.search;
const samePage = (a: string, b: string) => a.split("?")[0] === b.split("?")[0];

export function BackTrail() {
  const pathname = usePathname();
  const [back, setBack] = useState<Step[]>([]);
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  // سجّل الصفحة الجديدة في المسار
  useEffect(() => {
    const now = here();
    let steps = read();
    const at = steps.findIndex((s) => samePage(s.p, now));
    if (at >= 0) steps = steps.slice(0, at + 1);
    else steps.push({ p: now, t: "" });
    steps[steps.length - 1].p = now;
    write(steps);
    setBack(steps.slice(0, -1).slice(-2).reverse());
    // العنوان يُحدَّث بعد التنقّل بلحظة
    const id = window.setTimeout(() => {
      const s = read();
      if (s.length && samePage(s[s.length - 1].p, here())) { s[s.length - 1].t = currentTitle(); write(s); }
    }, 400);
    return () => window.clearTimeout(id);
  }, [pathname]);

  // عند المغادرة: احفظ العنوان والرابط بحالته الأخيرة (مثل ?mood=… في «بمَ تشعر اليوم؟»)
  useEffect(() => {
    const save = () => {
      const s = read();
      if (s.length && samePage(s[s.length - 1].p, here())) {
        s[s.length - 1] = { p: here(), t: currentTitle() };
        write(s);
      }
    };
    document.addEventListener("click", save, true);
    window.addEventListener("pagehide", save);
    return () => { document.removeEventListener("click", save, true); window.removeEventListener("pagehide", save); };
  }, []);

  // ضع المستطيل أعلى المحتوى الرئيسي للصفحة
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) { setSlot(null); return; }
    // خارج <main> وقبله مباشرة: بعض الصفحات تجعل main شبكة أعمدة (مثل «عن مَرقوم»)، فلا يُضاف إليها عنصر
    const el = document.createElement("div");
    el.className = "back-trail-slot container";
    main.before(el);
    setSlot(el);
    return () => { el.remove(); };
  }, [pathname]);

  if (!slot || !back.length) return null;
  return createPortal(
    <nav className="back-trail" aria-label="مسار الرجوع">
      {back.map((s, i) => (
        <Link key={s.p} href={s.p} className="back-step" data-step={i + 1}>
          <span className="back-arrow" aria-hidden>→</span>
          <span className="back-label">{i === 0 ? "رجوع إلى" : "قبلها"}</span>
          <strong>{s.t || "الصفحة السابقة"}</strong>
        </Link>
      ))}
    </nav>,
    slot,
  );
}
