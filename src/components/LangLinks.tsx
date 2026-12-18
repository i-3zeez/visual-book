"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentLang, enHref, LANG_EVENT } from "@/lib/lang";

/**
 * روابط اللغة في <head> لكل صفحة (18 ديسمبر 2026): الرابط المعتمد (canonical) بلغة الصفحة الظاهرة،
 * وروابط hreflang للعربية (المسار نفسه) والإنجليزية (?lang=en)، كي يفهرس قوقل النسختين ولا يعدّهما تكراراً.
 * لا يوضع canonical ثابت في metadata: الثابت عربيّ دائماً فيُسقط النسخة الإنجليزية، وقوقل يوصي حينها
 * بتركه من HTML ووضعه بالجافاسكربت وحدها. يعمل في كل الصفحات وبعد كل تنقّل وتبديل لغة.
 */
const SITE = "https://marqom.net";

function setLink(rel: string, href: string, hreflang?: string) {
  const sel = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(sel);
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    if (hreflang) el.hreflang = hreflang;
    el.dataset.vbLang = "";
    document.head.appendChild(el);
  }
  if (el.href !== href) el.href = href;
}

export function LangLinks() {
  const path = usePathname() || "/";
  const [gen, setGen] = useState(0);
  useEffect(() => {
    const on = () => setGen((g) => g + 1);
    window.addEventListener(LANG_EVENT, on);
    return () => window.removeEventListener(LANG_EVENT, on);
  }, []);
  useEffect(() => {
    const origin = location.hostname.endsWith("marqom.net") ? SITE : location.origin;
    const ar = origin + path;
    const en = origin + enHref(path);
    setLink("canonical", currentLang() === "en" ? en : ar);
    setLink("alternate", ar, "ar");
    setLink("alternate", en, "en");
    setLink("alternate", ar, "x-default");
  }, [path, gen]);
  return null;
}
