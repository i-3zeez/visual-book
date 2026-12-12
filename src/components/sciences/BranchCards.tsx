import Link from "next/link";
import { getBranch, getBranchEntries, type BranchId, type Field } from "@/lib/sciences";
import { arabicNumber } from "@/lib/text";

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
  const counts = await Promise.all(branches.map(async (b) => (await getBranchEntries(b.id)).length));
  return (
    <div className="sc-branches">
      {branches.map((b, i) => (
        <Link key={b.id} href={`/sciences/${b.id}`} className="sc-branch">
          <span className="sc-branch-icon" aria-hidden>{ICONS[b.id] ?? "✦"}</span>
          <strong>{b.name}</strong>
          <span className="sc-branch-tag">{b.tagline}</span>
          <span className="sc-branch-subs">{b.kinds.map((k) => k.name).join(" · ")}</span>
          <span className="sc-branch-count">{arabicNumber(counts[i])} مادة</span>
        </Link>
      ))}
    </div>
  );
}
