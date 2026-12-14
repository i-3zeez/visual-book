"use client";

import { useState } from "react";

/** مشاركة الصفحة: قائمة المشاركة في الجوال، ونسخ الرابط في الحاسب */
export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = location.href.split("#")[0];
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 2200);
    } catch { /* أُلغيت المشاركة */ }
  }
  return (
    <button type="button" className="btn share-btn" onClick={share} aria-live="polite">
      {done ? "نُسخ الرابط ✓" : "شارِك"}
    </button>
  );
}
