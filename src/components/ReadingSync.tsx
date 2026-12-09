"use client";

import { useEffect } from "react";
import { hasStoredSession, useSession } from "@/lib/auth";
import { pushProgress, syncReading } from "@/lib/account";
import { localProgressSlugs, settleProgressStore } from "@/lib/preferences";

/**
 * للعضو المسجَّل فقط: يدمج مواضع القراءة والاستماع مع حسابه مرة في كل جلسة تصفّح، ويرفع كل موضع جديد بعد ثوانٍ.
 * للزائر: يمسح ما بقي على الجهاز من تقدّم قديم (التقدّم للأعضاء فقط).
 */
export function ReadingSync() {
  const { session } = useSession();

  useEffect(() => { settleProgressStore(hasStoredSession()); }, []);

  useEffect(() => {
    if (!session) return;
    settleProgressStore(true);
    try {
      if (!sessionStorage.getItem("vb:synced")) {
        syncReading(localProgressSlugs()).then(() => sessionStorage.setItem("vb:synced", "1")).catch(() => undefined);
      }
    } catch { /* ممنوع */ }
    const timers = new Map<string, number>();
    const onProgress = (e: Event) => {
      const slug = (e as CustomEvent<string>).detail;
      if (!slug || !hasStoredSession()) return;
      clearTimeout(timers.get(slug));
      timers.set(slug, window.setTimeout(() => { pushProgress(slug).catch(() => undefined); }, 4000));
    };
    window.addEventListener("vb:progress", onProgress);
    return () => {
      window.removeEventListener("vb:progress", onProgress);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [session]);

  return null;
}
