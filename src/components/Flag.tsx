/**
 * علم الدولة بجوار اسم العلَم: جنسيته، أو للأعلام القدامى الدولة الحديثة لموطنهم الذي عُرفوا به
 * (الحقل country في content/people). الأعلام صور SVG محلية في public/flags (مكتبة flag-icons، MIT)
 * لأن رموز الأعلام التعبيرية تظهر حروفاً على ويندوز.
 */
const names = new Intl.DisplayNames(["ar"], { type: "region" });

export function countryName(code?: string) {
  try { return code ? names.of(code.toUpperCase()) ?? "" : ""; } catch { return ""; }
}

/** مسار صورة العلم، أو "" لرمز غير صالح */
export function flagSrc(code?: string) {
  return code && /^[A-Za-z]{2}$/.test(code) ? `/flags/${code.toLowerCase()}.svg` : "";
}

export function Flag({ code, className }: { code?: string; className?: string }) {
  const src = flagSrc(code);
  if (!src) return null;
  const name = countryName(code);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} title={name} className={`flag${className ? ` ${className}` : ""}`} width={20} height={15} loading="lazy" decoding="async" />
  );
}
