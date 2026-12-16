import type { SubmissionKind } from "@/lib/submission-types";

/** نجمة رباعية صغيرة متمركزة على (0،0) */
const STAR = "M0 -4.6 Q0.5 -0.5 4.6 0 Q0.5 0.5 0 4.6 Q-0.5 0.5 -4.6 0 Q-0.5 -0.5 0 -4.6 Z";

/**
 * أيقونات متحرّكة بجانب دعوات المشاركة (CSS فقط، تحترم تقليل الحركة):
 * art: عصا سحرية تتمايل ونجوم تتلألأ من رأسها
 * reflection و article: قلم يكتب سطراً من اليمين إلى اليسار
 * poem: ريشة تخطّ صدر البيت ثم عجزه
 */
export function ShareGlyph({ kind, className = "" }: { kind: SubmissionKind; className?: string }) {
  const cls = `sg sg-${kind === "article" ? "reflection" : kind} ${className}`.trim();

  if (kind === "art") {
    return (
      <svg className={cls} viewBox="0 0 36 32" aria-hidden focusable="false">
        <g className="sg-wand">
          <line x1="7" y1="27" x2="21" y2="13" className="sg-stroke" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="19.2" y1="14.8" x2="22.2" y2="11.8" className="sg-tip" strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <g transform="translate(26 8)"><path className="sg-star s1" d={STAR} /></g>
        <g transform="translate(31 17) scale(0.7)"><path className="sg-star s2" d={STAR} /></g>
        <g transform="translate(18.5 5) scale(0.6)"><path className="sg-star s3" d={STAR} /></g>
        <g transform="translate(31.5 5) scale(0.5)"><path className="sg-star s4" d={STAR} /></g>
      </svg>
    );
  }

  if (kind === "reflection" || kind === "article") {
    return (
      <svg className={cls} viewBox="0 0 36 32" aria-hidden focusable="false">
        <path
          className="sg-ink"
          pathLength={1}
          d="M27 26 q-2 -2.6 -4 0 t-4 0 t-4 0 t-4 0 t-4 0"
          fill="none" strokeWidth="1.6" strokeLinecap="round"
        />
        <g transform="translate(27 26)">
          <g className="sg-pen-move">
            <g className="sg-pen-bob">
              <path className="sg-fill" d="M0 0 L0.6 -4.4 L3.6 -2.6 Z" />
              <line x1="2.4" y1="-4.6" x2="8.2" y2="-14.6" className="sg-stroke" strokeWidth="3.6" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg className={cls} viewBox="0 0 36 32" aria-hidden focusable="false">
      <line className="sg-ink sg-ink-a" pathLength={1} x1="28" y1="26" x2="19.5" y2="26" strokeWidth="1.6" strokeLinecap="round" />
      <g transform="translate(17 26) scale(0.42)"><path className="sg-star sg-gap" d={STAR} /></g>
      <line className="sg-ink sg-ink-b" pathLength={1} x1="14.5" y1="26" x2="6" y2="26" strokeWidth="1.6" strokeLinecap="round" />
      <g transform="translate(28 25)">
        <g className="sg-quill-move">
          <g className="sg-pen-bob">
            <path className="sg-fill" d="M0 0 C1.5 -5 5 -11.5 12.5 -17.5 C11.6 -11.8 8.4 -6.4 1.6 -1.6 Z" />
            <path className="sg-vane" d="M1.2 -1.4 C4 -6 7.6 -11 12 -16.6" fill="none" strokeWidth="0.7" />
          </g>
        </g>
      </g>
    </svg>
  );
}
