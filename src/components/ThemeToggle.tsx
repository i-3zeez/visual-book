"use client";

import { usePreferences, type Theme } from "@/lib/preferences";
import { MoonIcon, SunIcon } from "./Icons";

const ORDER: Theme[] = ["light", "sepia", "dark"];
const LABEL: Record<Theme, string> = { light: "الوضع النهاري", sepia: "الوضع الورقي", dark: "الوضع الليلي" };

/** زر تبديل السمة: نهاري ← ورقي ← ليلي */
export function ThemeToggle() {
  const [prefs, update] = usePreferences();
  const next = ORDER[(ORDER.indexOf(prefs.theme) + 1) % ORDER.length];
  return (
    <button
      type="button"
      className="icon-btn theme-btn"
      onClick={() => update({ theme: next })}
      aria-label={`السمة الحالية: ${LABEL[prefs.theme]}. التبديل إلى ${LABEL[next]}`}
      title={LABEL[next]}
    >
      {prefs.theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
