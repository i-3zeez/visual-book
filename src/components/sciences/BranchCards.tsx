import Link from "next/link";
import type { ReactNode } from "react";
import { getBranch, type BranchId, type Field } from "@/lib/sciences";

const ICONS: Partial<Record<BranchId, ReactNode>> = {
  logic: "∴", ethics: <ScalesIcon />, metaphysics: "∞", epistemology: "✧", aesthetics: "❀",
  linguistics: "ض", semiotics: "◈", semantics: "❝", rhetoric: <PenIcon />, grammar: "✎",
  psychology: "✺", sociology: "⌂", anthropology: "☉", archaeology: <HourglassIcon />, "cultural-studies": "❖",
  "political-philosophy": "♛", "philosophy-of-science": "⌬", "philosophy-of-language": "❡",
  pragmatics: "❞", prosody: "♫", phonetics: "◉", "human-geography": "⌖", finance: "¤",
  geopolitics: "⊕", "international-relations": "⚑", "political-thought": "♜", "strategic-studies": "♞", economics: "◎", law: "§",
  astronomy: <AstroIcon />, physics: <CradleIcon />, chemistry: <FlaskIcon />, biology: <DnaIcon />, plants: <LeafIcon />, earth: <MountainIcon />, seas: <WaveIcon />, medicine: <MedIcon />,
};

/** رموز خطّية ذهبيّة بلون النص (لا تتحوّل إلى رموز تعبيريّة ملوّنة في الجوال) */
function Line({ children }: { children: ReactNode }) {
  return (
    <svg className="sc-branch-svg" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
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



/** رموز العلوم الطبيعيّة (اختارها المالك 12 ديسمبر): الحيّة وكأس الصيدليّة، سلّم الحمض النووي، الهلال والنجمة، الجبل، مهد نيوتن، الدورق */
function MedIcon() {
  return <Line><path d="M8 11h24c0 7-5 11-12 11S8 18 8 11z"/><path d="M20 22v11M14 36h12M20 33l-4 3M20 33l4 3"/><path d="M20 33.5L20.47 33.4L20.94 33.29L21.39 33.18L21.83 33.06L22.25 32.93L22.65 32.8L23.01 32.67L23.34 32.53L23.64 32.39L23.9 32.25L24.11 32.1L24.28 31.95L24.4 31.8L24.48 31.65L24.5 31.5L24.48 31.35L24.4 31.2L24.28 31.05L24.11 30.9L23.9 30.75L23.64 30.61L23.34 30.47L23.01 30.33L22.65 30.2L22.25 30.07L21.83 29.94L21.39 29.82L20.94 29.71L20.47 29.6L20 29.5L19.53 29.4L19.06 29.31L18.61 29.22L18.17 29.14L17.75 29.07L17.35 29L16.99 28.93L16.66 28.87L16.36 28.81L16.1 28.75L15.89 28.7L15.72 28.65L15.6 28.6L15.52 28.55L15.5 28.5L15.52 28.45L15.6 28.4L15.72 28.35L15.89 28.3L16.1 28.25L16.36 28.19L16.66 28.13L16.99 28.07L17.35 28L17.75 27.93L18.17 27.86L18.61 27.78L19.06 27.69L19.53 27.6L20 27.5L20.47 27.4L20.94 27.29L21.39 27.18L21.83 27.06L22.25 26.93L22.65 26.8L23.01 26.67L23.34 26.53L23.64 26.39L23.9 26.25L24.11 26.1L24.28 25.95L24.4 25.8L24.48 25.65L24.5 25.5L24.48 25.35L24.4 25.2L24.28 25.05L24.11 24.9L23.9 24.75L23.64 24.61L23.34 24.47L23.01 24.33L22.65 24.2L22.25 24.07L21.83 23.94L21.39 23.82L20.94 23.71L20.47 23.6L20 23.5L26 21L32 16L33 9L29 6" strokeWidth="2"/><ellipse cx="26.5" cy="6.5" rx="2.8" ry="1.9" transform="rotate(15 26.5 6.5)" fill="currentColor" stroke="none"/></Line>;
}
function DnaIcon() {
  return <Line><line x1="23.06" y1="4.42" x2="16.94" y2="4.42" strokeWidth="1.5" opacity="0.8"/><line x1="27.39" y1="7.25" x2="12.61" y2="7.25" strokeWidth="1.5" opacity="0.8"/><line x1="27.39" y1="10.08" x2="12.61" y2="10.08" strokeWidth="1.5" opacity="0.8"/><line x1="23.06" y1="12.92" x2="16.94" y2="12.92" strokeWidth="1.5" opacity="0.8"/><line x1="16.94" y1="15.75" x2="23.06" y2="15.75" strokeWidth="1.5" opacity="0.8"/><line x1="12.61" y1="18.58" x2="27.39" y2="18.58" strokeWidth="1.5" opacity="0.8"/><line x1="12.61" y1="21.42" x2="27.39" y2="21.42" strokeWidth="1.5" opacity="0.8"/><line x1="16.94" y1="24.25" x2="23.06" y2="24.25" strokeWidth="1.5" opacity="0.8"/><line x1="23.06" y1="27.08" x2="16.94" y2="27.08" strokeWidth="1.5" opacity="0.8"/><line x1="27.39" y1="29.92" x2="12.61" y2="29.92" strokeWidth="1.5" opacity="0.8"/><line x1="27.39" y1="32.75" x2="12.61" y2="32.75" strokeWidth="1.5" opacity="0.8"/><line x1="23.06" y1="35.58" x2="16.94" y2="35.58" strokeWidth="1.5" opacity="0.8"/><path d="M20 3L20.94 3.42L21.87 3.85L22.77 4.28L23.63 4.7L24.44 5.13L25.2 5.55L25.87 5.97L26.47 6.4L26.98 6.83L27.39 7.25L27.7 7.68L27.9 8.1L27.99 8.53L27.98 8.95L27.85 9.38L27.61 9.8L27.27 10.22L26.82 10.65L26.28 11.07L25.66 11.5L24.95 11.93L24.18 12.35L23.35 12.77L22.47 13.2L21.56 13.63L20.63 14.05L19.69 14.48L18.75 14.9L17.83 15.32L16.94 15.75L16.09 16.18L15.3 16.6L14.57 17.02L13.92 17.45L13.35 17.88L12.87 18.3L12.49 18.73L12.22 19.15L12.06 19.57L12 20L12.06 20.42L12.22 20.85L12.49 21.27L12.87 21.7L13.35 22.13L13.92 22.55L14.57 22.98L15.3 23.4L16.09 23.83L16.94 24.25L17.83 24.67L18.75 25.1L19.69 25.52L20.63 25.95L21.56 26.38L22.47 26.8L23.35 27.23L24.18 27.65L24.95 28.08L25.66 28.5L26.28 28.92L26.82 29.35L27.27 29.77L27.61 30.2L27.85 30.63L27.98 31.05L27.99 31.48L27.9 31.9L27.7 32.33L27.39 32.75L26.98 33.17L26.47 33.6L25.87 34.02L25.2 34.45L24.44 34.88L23.63 35.3L22.77 35.73L21.87 36.15L20.94 36.58L20 37" strokeWidth="2.4"/><path d="M20 3L19.06 3.42L18.13 3.85L17.23 4.28L16.37 4.7L15.56 5.13L14.8 5.55L14.13 5.97L13.53 6.4L13.02 6.83L12.61 7.25L12.3 7.68L12.1 8.1L12.01 8.53L12.02 8.95L12.15 9.38L12.39 9.8L12.73 10.22L13.18 10.65L13.72 11.07L14.34 11.5L15.05 11.93L15.82 12.35L16.65 12.77L17.53 13.2L18.44 13.63L19.37 14.05L20.31 14.48L21.25 14.9L22.17 15.32L23.06 15.75L23.91 16.18L24.7 16.6L25.43 17.02L26.08 17.45L26.65 17.88L27.13 18.3L27.51 18.73L27.78 19.15L27.94 19.57L28 20L27.94 20.42L27.78 20.85L27.51 21.27L27.13 21.7L26.65 22.13L26.08 22.55L25.43 22.98L24.7 23.4L23.91 23.83L23.06 24.25L22.17 24.67L21.25 25.1L20.31 25.52L19.37 25.95L18.44 26.38L17.53 26.8L16.65 27.23L15.82 27.65L15.05 28.08L14.34 28.5L13.72 28.92L13.18 29.35L12.73 29.77L12.39 30.2L12.15 30.63L12.02 31.05L12.01 31.48L12.1 31.9L12.3 32.33L12.61 32.75L13.02 33.17L13.53 33.6L14.13 34.02L14.8 34.45L15.56 34.88L16.37 35.3L17.23 35.73L18.13 36.15L19.06 36.58L20 37" strokeWidth="2.4"/></Line>;
}
function AstroIcon() {
  return <Line><path d="M22 5a15 15 0 1 0 13 22a12 12 0 1 1 -13 -22z"/><path d="M30 8Q30.9 12.1 35 13Q30.9 13.9 30 18Q29.1 13.9 25 13Q29.1 12.1 30 8z"/></Line>;
}
/** فرعا «علم النبات» و«علم البحار والمحيطات» (18 ديسمبر 2026): ورقة بعروقها، وموجة فوق موجتين */
function LeafIcon() {
  return <Line><path d="M33 5C14 5 6 14 7 27c0 2 .5 4 1 5c14 1 25-8 25-27z"/><path d="M5 37L26 12M13 29l-1-7M18 23l-1-7M13 29l7 0M18 23l7-1" strokeWidth="1.6"/></Line>;
}
function WaveIcon() {
  return <Line><path d="M3 14c4-6 9-6 12-1c2 3 5 3 6 0c-3-1-3-6 1-7c5-1 9 3 11 8"/><path d="M3 24c3-3 6-3 8.5 0s5.5 3 8.5 0s6-3 8.5 0s5.5 3 8.5 0"/><path d="M3 32c3-3 6-3 8.5 0s5.5 3 8.5 0s6-3 8.5 0s5.5 3 8.5 0"/></Line>;
}
function MountainIcon() {
  return <Line><path d="M2 35L16 9l8 13l4-5l10 18z"/><path d="M11 18l3 2l2-3l3 3l2-1" strokeWidth="1.6"/></Line>;
}
function CradleIcon() {
  return <Line><path d="M6 5h30"/><path d="M8 5L3 24M14 5v22M20 5v22M26 5v22M32 5v22" strokeWidth="1.3"/><circle cx="3" cy="26" r="2.8" fill="currentColor"/><circle cx="14" cy="30" r="2.8" fill="currentColor"/><circle cx="20" cy="30" r="2.8" fill="currentColor"/><circle cx="26" cy="30" r="2.8" fill="currentColor"/><circle cx="32" cy="30" r="2.8" fill="currentColor"/></Line>;
}
function FlaskIcon() {
  return <Line><path d="M15 4h10M16.5 4v11L6 33a2.2 2.2 0 0 0 2 3h24a2.2 2.2 0 0 0 2-3L23.5 15V4"/><path d="M10.5 26h19" strokeWidth="1.6"/><circle cx="17" cy="31" r="1.6" fill="currentColor" stroke="none"/><circle cx="23" cy="29" r="1.3" fill="currentColor" stroke="none"/><circle cx="20" cy="22" r="1.2" fill="currentColor" stroke="none"/></Line>;
}

function iconOf(id: BranchId): ReactNode {
  const i = ICONS[id] ?? "✦";
  // محدّد العرض النصّي يمنع الجوال من رسم الرمز تعبيرياً ملوّناً
  return typeof i === "string" ? i + "\uFE0E" : i;
}

/** بطاقات فروع قسم من الأقسام الخمسة (صفحة العلوم وصفحة القسم) */
export async function BranchCards({ field }: { field: Field }) {
  const branches = field.branches.map((id) => getBranch(id)!);
  return (
    <div className="sc-branches">
      {branches.map((b) => (
        <Link key={b.id} href={`/sciences/${b.id}`} className="sc-branch">
          <span className="sc-branch-icon" data-i18n-scope="icon" aria-hidden>{iconOf(b.id)}</span>
          <strong>{b.name}</strong>
          <span className="sc-branch-tag">{b.tagline}</span>
          <span className="sc-branch-subs">{b.kinds.map((k) => k.name).join(" · ")}</span>
        </Link>
      ))}
    </div>
  );
}
