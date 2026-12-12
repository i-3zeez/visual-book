import Link from "next/link";
import { getBranch, type BranchId, type Field } from "@/lib/sciences";

const ICONS: Partial<Record<BranchId, string>> = {
  logic: "∴", ethics: "⚖", metaphysics: "∞", epistemology: "✧", aesthetics: "❀",
  linguistics: "ض", semiotics: "◈", semantics: "❝", rhetoric: "✒", grammar: "✎",
  psychology: "✺", sociology: "⌂", anthropology: "☉", archaeology: "⌛", "cultural-studies": "❖",
  geopolitics: "⊕", "international-relations": "⚑", "political-thought": "♜", "strategic-studies": "♞", economics: "◎", law: "§",
  astronomy: "✷", physics: "⚛", chemistry: "⚗", biology: "❦", earth: "⛰", medicine: "⚕",
};

/** بطاقات فروع قسم من الأقسام الخمسة (صفحة العلوم وصفحة القسم) */
export async function BranchCards({ field }: { field: Field }) {
  const branches = field.branches.map((id) => getBranch(id)!);
  return (
    <div className="sc-branches">
      {branches.map((b) => (
        <Link key={b.id} href={`/sciences/${b.id}`} className="sc-branch">
          <span className="sc-branch-icon" aria-hidden>{ICONS[b.id] ?? "✦"}</span>
          <strong>{b.name}</strong>
          <span className="sc-branch-tag">{b.tagline}</span>
          <span className="sc-branch-subs">{b.kinds.map((k) => k.name).join(" · ")}</span>
        </Link>
      ))}
    </div>
  );
}
