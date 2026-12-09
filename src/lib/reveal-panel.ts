/**
 * بعد اختيار عنصر (بلد في الخريطة، علَم في الشبكة): تُعرض النتيجة تلقائياً.
 * الشريط الجانبي يصعد إلى أعلاه حيث النتيجة، وإن لم يكن ظاهراً في الشاشة
 * (على الجوال تحت الخريطة) تنزل الصفحة إليه.
 */
export function revealPanel(panel: HTMLElement | null) {
  if (!panel) return;
  requestAnimationFrame(() => {
    panel.scrollTo({ top: 0, behavior: "smooth" });
    const r = panel.getBoundingClientRect();
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 64;
    if (r.top < header || r.top > window.innerHeight * 0.6) panel.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
