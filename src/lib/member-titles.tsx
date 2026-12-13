/** ألقاب أعضاء مَرقوم: يختار العضو لقباً واحداً، ملوّناً بلونه أو «بلا تلوين» (اختيار أبو سعود، 12 ديسمبر) */

export type TitleId = "scholar" | "researcher" | "contemplative" | "connoisseur" | "passionate";

export const TITLES: { id: TitleId; label: string; color: string }[] = [
  { id: "scholar", label: "طالب العِلم", color: "كحلي وذهبي (لون الموقع)" },
  { id: "researcher", label: "باحِث", color: "سماوي مخضرّ" },
  { id: "contemplative", label: "مُتَأمِّل", color: "رمادي" },
  { id: "connoisseur", label: "مُتَذَوِّق", color: "فوشي" },
  { id: "passionate", label: "شَغوف", color: "أزرق سماوي" },
];

export const DEFAULT_TITLE: TitleId = "scholar";
export const isTitleId = (v: unknown): v is TitleId => TITLES.some((t) => t.id === v);
export const titleLabel = (id?: string | null) => (TITLES.find((t) => t.id === id) ?? TITLES[0]).label;

/** اللقب بلونه (أو بلون النص إن اختار «بلا تلوين») */
export function MemberTitle({ id, plain, className = "" }: { id?: string | null; plain?: boolean | null; className?: string }) {
  const t = isTitleId(id) ? id : DEFAULT_TITLE;
  return <span className={`mt ${titleColor(t, plain)}${className ? ` ${className}` : ""}`}>{titleLabel(t)}</span>;
}

/** صنف لون اللقب (أو «بلا تلوين») لتلوين اللقب واسم العضو معاً */
export function titleColor(id?: string | null, plain?: boolean | null) {
  return plain ? "mt-plain" : `mt-${isTitleId(id) ? id : DEFAULT_TITLE}`;
}
/** صنف اسم العضو بلون لقبه */
export const nameColor = (id?: string | null, plain?: boolean | null) => `mt-name ${titleColor(id, plain)}`;

/** اختيار اللقب: لكل لقب مربّع بلونه ومربّع أسود «بلا تلوين» */
export function TitlePicker({ id, plain, onChange }: { id?: string | null; plain?: boolean | null; onChange: (id: TitleId, plain: boolean) => void }) {
  const cur = isTitleId(id) ? id : DEFAULT_TITLE;
  return (
    <div className="tp" role="radiogroup" aria-label="شارَتك">
      {TITLES.map((t) => (
        // الضغط في أيّ مكان من المستطيل (عدا المربّعين) يختار الشارة كالضغط على اسمها
        <div key={t.id} className="tp-row" data-on={cur === t.id || undefined}
          onClick={(e) => { if (!(e.target as Element).closest(".tp-sw, .tp-label-btn")) onChange(t.id, false); }}>
          <button type="button" className="tp-label-btn" aria-label={`اختر شارة ${t.label}`} onClick={() => onChange(t.id, false)}>
            <MemberTitle id={t.id} plain={cur === t.id && !!plain} className="tp-label" />
          </button>
          <button type="button" role="radio" aria-checked={cur === t.id && !plain} className={`tp-sw tp-sw-${t.id}`}
            title={`${t.label} ملوّناً: ${t.color}`} aria-label={`${t.label} ملوّناً (${t.color})`} onClick={() => onChange(t.id, false)} />
          <button type="button" role="radio" aria-checked={cur === t.id && !!plain} className="tp-sw tp-sw-plain"
            title={`${t.label} بلا تلوين`} aria-label={`${t.label} بلا تلوين`} onClick={() => onChange(t.id, true)} />
          <span className="tp-plain-note">بلا تلوين</span>
        </div>
      ))}
    </div>
  );
}
