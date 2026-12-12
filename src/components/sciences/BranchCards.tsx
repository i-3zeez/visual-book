import Link from "next/link";
import type { ReactNode } from "react";
import { getBranch, getBranchEntries, type BranchId, type Field } from "@/lib/sciences";
import { arabicNumber } from "@/lib/text";

const ICONS: Partial<Record<BranchId, ReactNode>> = {
  logic: "∴", ethics: <ScalesIcon />, metaphysics: "∞", epistemology: "✧", aesthetics: "❀",
  linguistics: "ض", semiotics: "◈", semantics: "❝", rhetoric: <PenIcon />, grammar: "✎",
  psychology: "✺", sociology: "⌂", anthropology: "☉", archaeology: <HourglassIcon />, "cultural-studies": "❖",
  geopolitics: "⊕", "international-relations": "⚑", "political-thought": "♜", "strategic-studies": "♞", economics: "◎", law: "§",
  astronomy: "✷", physics: <AtomIcon />, chemistry: <HexaneIcon />, biology: <DnaIcon />, earth: <MountainIcon />, medicine: <RodIcon />,
};

/** رموز خطّية ذهبية بلون النص (لا تتحوّل إلى رموز تعبيرية ملوّنة في الجوال) */
function Line({ children }: { children: ReactNode }) {
  return (
    <svg className="sc-branch-svg" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}
function AtomIcon() {
  return (
    <Line>
      <ellipse cx="20" cy="20" rx="17" ry="6.5" />
      <ellipse cx="20" cy="20" rx="17" ry="6.5" transform="rotate(60 20 20)" />
      <ellipse cx="20" cy="20" rx="17" ry="6.5" transform="rotate(120 20 20)" />
      <circle cx="20" cy="20" r="2.6" fill="currentColor" stroke="none" />
    </Line>
  );
}
function RodIcon() {
  return (
    <Line>
      <path d="M20 3v34" />
      <path d="M17 3.5h6" />
      <path d="M24 8c-5 0-8 2.5-4 5.5s7 5.5 0 7.5s-7 4.5 0 7s4 5-0.5 5" strokeWidth="2" />
      <circle cx="25.3" cy="8" r="1.6" fill="currentColor" stroke="none" />
    </Line>
  );
}
function MountainIcon() {
  return (
    <Line>
      <path d="M2 34L15 11l7 11l5-7l11 19z" />
      <path d="M11 18l4 3l3-3" strokeWidth="1.8" />
    </Line>
  );
}
function ScalesIcon() {
  return (
    <Line>
      <path d="M20 5v29M13 34h14M7 10h26" />
      <circle cx="20" cy="5" r="1.6" fill="currentColor" stroke="none" />
      <path d="M7 10l-5 11h10zM33 10l-5 11h10z" />
      <path d="M2 21a5 3 0 0 0 10 0M28 21a5 3 0 0 0 10 0" />
    </Line>
  );
}
function HourglassIcon() {
  return (
    <Line>
      <path d="M9 4h22M9 36h22" />
      <path d="M12 4c0 9 7 11 7 16s-7 7-7 16M28 4c0 9-7 11-7 16s7 7 7 16" />
      <path d="M15 32c2-3 8-3 10 0z" fill="currentColor" strokeWidth="1" />
    </Line>
  );
}
function PenIcon() {
  return (
    <Line>
      <path d="M30 4l6 6l-20 20l-9 3l3-9z" />
      <path d="M26 8l6 6M10 24l6 6" strokeWidth="1.8" />
    </Line>
  );
}

/** شريط الحمض النووي المزدوج (الأحياء) */
function DnaIcon() {
  return (
    <svg className="sc-branch-svg" viewBox="0 0 28 40" fill="none" stroke="currentColor" strokeLinecap="round">
      <polyline points="14.0,2.0 15.8,2.8 17.4,3.5 19.0,4.2 20.4,5.0 21.5,5.8 22.3,6.5 22.8,7.2 23.0,8.0 22.8,8.8 22.3,9.5 21.5,10.2 20.4,11.0 19.0,11.8 17.4,12.5 15.8,13.2 14.0,14.0 12.2,14.8 10.6,15.5 9.0,16.2 7.6,17.0 6.5,17.8 5.7,18.5 5.2,19.2 5.0,20.0 5.2,20.8 5.7,21.5 6.5,22.2 7.6,23.0 9.0,23.8 10.6,24.5 12.2,25.2 14.0,26.0 15.8,26.8 17.4,27.5 19.0,28.2 20.4,29.0 21.5,29.8 22.3,30.5 22.8,31.2 23.0,32.0 22.8,32.8 22.3,33.5 21.5,34.2 20.4,35.0 19.0,35.8 17.4,36.5 15.8,37.2 14.0,38.0" strokeWidth="2.4"/>
      <polyline points="14.0,2.0 12.2,2.8 10.6,3.5 9.0,4.2 7.6,5.0 6.5,5.8 5.7,6.5 5.2,7.2 5.0,8.0 5.2,8.8 5.7,9.5 6.5,10.2 7.6,11.0 9.0,11.8 10.6,12.5 12.2,13.2 14.0,14.0 15.8,14.8 17.4,15.5 19.0,16.2 20.4,17.0 21.5,17.8 22.3,18.5 22.8,19.2 23.0,20.0 22.8,20.8 22.3,21.5 21.5,22.2 20.4,23.0 19.0,23.8 17.4,24.5 15.8,25.2 14.0,26.0 12.2,26.8 10.6,27.5 9.0,28.2 7.6,29.0 6.5,29.8 5.7,30.5 5.2,31.2 5.0,32.0 5.2,32.8 5.7,33.5 6.5,34.2 7.6,35.0 9.0,35.8 10.6,36.5 12.2,37.2 14.0,38.0" strokeWidth="2.4"/>
      <g strokeWidth="1.5" opacity="0.75"><line x1="17.4" y1="3.5" x2="10.6" y2="3.5"/><line x1="22.3" y1="6.5" x2="5.7" y2="6.5"/><line x1="22.3" y1="9.5" x2="5.7" y2="9.5"/><line x1="17.4" y1="12.5" x2="10.6" y2="12.5"/><line x1="10.6" y1="15.5" x2="17.4" y2="15.5"/><line x1="5.7" y1="18.5" x2="22.3" y2="18.5"/><line x1="5.7" y1="21.5" x2="22.3" y2="21.5"/><line x1="10.6" y1="24.5" x2="17.4" y2="24.5"/><line x1="17.4" y1="27.5" x2="10.6" y2="27.5"/><line x1="22.3" y1="30.5" x2="5.7" y2="30.5"/><line x1="22.3" y1="33.5" x2="5.7" y2="33.5"/><line x1="17.4" y1="36.5" x2="10.6" y2="36.5"/></g>
    </svg>
  );
}

/** جزيء الهكسان: سلسلة كربون (الكرات الكبيرة) يحيط بها الهيدروجين (الكرات الصغيرة) */
function HexaneIcon() {
  return (
    <svg className="sc-branch-svg sc-branch-svg-wide" viewBox="-5 5 76 34" fill="currentColor" stroke="currentColor" strokeLinecap="round">
      <g strokeWidth="1.4" opacity="0.8"><line x1="6.0" y1="26.0" x2="16.4" y2="18.0"/><line x1="16.4" y1="18.0" x2="26.8" y2="26.0"/><line x1="26.8" y1="26.0" x2="37.2" y2="18.0"/><line x1="37.2" y1="18.0" x2="47.6" y2="26.0"/><line x1="47.6" y1="26.0" x2="58.0" y2="18.0"/><line x1="6.0" y1="26.0" x2="2.0" y2="35.0"/><line x1="6.0" y1="26.0" x2="10.0" y2="35.0"/><line x1="6.0" y1="26.0" x2="-2.0" y2="23.0"/><line x1="16.4" y1="18.0" x2="12.4" y2="9.0"/><line x1="16.4" y1="18.0" x2="20.4" y2="9.0"/><line x1="26.8" y1="26.0" x2="22.8" y2="35.0"/><line x1="26.8" y1="26.0" x2="30.8" y2="35.0"/><line x1="37.2" y1="18.0" x2="33.2" y2="9.0"/><line x1="37.2" y1="18.0" x2="41.2" y2="9.0"/><line x1="47.6" y1="26.0" x2="43.6" y2="35.0"/><line x1="47.6" y1="26.0" x2="51.6" y2="35.0"/><line x1="58.0" y1="18.0" x2="54.0" y2="9.0"/><line x1="58.0" y1="18.0" x2="62.0" y2="9.0"/><line x1="58.0" y1="18.0" x2="66.0" y2="15.0"/></g>
      <g opacity="0.85"><circle cx="2.0" cy="35.0" r="2.1"/><circle cx="10.0" cy="35.0" r="2.1"/><circle cx="-2.0" cy="23.0" r="2.1"/><circle cx="12.4" cy="9.0" r="2.1"/><circle cx="20.4" cy="9.0" r="2.1"/><circle cx="22.8" cy="35.0" r="2.1"/><circle cx="30.8" cy="35.0" r="2.1"/><circle cx="33.2" cy="9.0" r="2.1"/><circle cx="41.2" cy="9.0" r="2.1"/><circle cx="43.6" cy="35.0" r="2.1"/><circle cx="51.6" cy="35.0" r="2.1"/><circle cx="54.0" cy="9.0" r="2.1"/><circle cx="62.0" cy="9.0" r="2.1"/><circle cx="66.0" cy="15.0" r="2.1"/></g>
      <g><circle cx="6.0" cy="26.0" r="3.6"/><circle cx="16.4" cy="18.0" r="3.6"/><circle cx="26.8" cy="26.0" r="3.6"/><circle cx="37.2" cy="18.0" r="3.6"/><circle cx="47.6" cy="26.0" r="3.6"/><circle cx="58.0" cy="18.0" r="3.6"/></g>
    </svg>
  );
}

function iconOf(id: BranchId): ReactNode {
  const i = ICONS[id] ?? "✦";
  // محدّد العرض النصّي يمنع الجوال من رسم الرمز تعبيرياً ملوّناً
  return typeof i === "string" ? i + "\uFE0E" : i;
}

/** بطاقات فروع قسم من الأقسام الخمسة (صفحة العلوم وصفحة القسم) */
export async function BranchCards({ field }: { field: Field }) {
  const branches = field.branches.map((id) => getBranch(id)!);
  const counts = await Promise.all(branches.map(async (b) => (await getBranchEntries(b.id)).length));
  return (
    <div className="sc-branches">
      {branches.map((b, i) => (
        <Link key={b.id} href={`/sciences/${b.id}`} className="sc-branch">
          <span className="sc-branch-icon" aria-hidden>{iconOf(b.id)}</span>
          <strong>{b.name}</strong>
          <span className="sc-branch-tag">{b.tagline}</span>
          <span className="sc-branch-subs">{b.kinds.map((k) => k.name).join(" · ")}</span>
          <span className="sc-branch-count">{arabicNumber(counts[i])} مادة</span>
        </Link>
      ))}
    </div>
  );
}
