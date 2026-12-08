/**
 * علم الدولة بجوار اسم العلَم: جنسيته، أو للأعلام القدامى الدولة الحديثة لموطنهم الذي عُرفوا به
 * (الحقل country في content/people). رموز ISO الثنائية تتحوّل إلى رمز العلم التعبيري.
 */
const names = new Intl.DisplayNames(["ar"], { type: "region" });

/** رمز العلم التعبيري من رمز ISO الثنائي (IQ → 🇮🇶) */
export function flagEmoji(code?: string) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function countryName(code?: string) {
  try { return code ? names.of(code.toUpperCase()) ?? "" : ""; } catch { return ""; }
}

export function Flag({ code, className }: { code?: string; className?: string }) {
  const flag = flagEmoji(code);
  if (!flag) return null;
  const name = countryName(code);
  return (
    <span className={`flag${className ? ` ${className}` : ""}`} role="img" aria-label={name} title={name}>
      {flag}
    </span>
  );
}
