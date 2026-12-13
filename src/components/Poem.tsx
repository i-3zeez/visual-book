/**
 * عرض قصيدة زائر بتنسيق الشعر:
 * - كل سطر بيت، والسطر الفارغ يفصل بين المقاطع.
 * - إن فصل الشاعر بين الشطرين بـ *** أو | أو Tab أو مسافة طويلة، أو بـ … و... بين مسافتين،
 *   يُعرض البيت عمودياً: الصدر يميناً والعجز يساراً (ويتتابعان على الشاشات الضيّقة).
 * - غير ذلك (تفعيلة أو قصيدة نثر أو أشطر في أسطر منفصلة) تُعرض الأسطر متوسّطة.
 */

const SEP = /\s*(?:\*{2,}|\|+|\t+)\s*|\s+(?:\.{3,}|…+)\s+|\s{3,}/;

export type PoemLine = { kind: "bayt"; sadr: string; ajuz: string } | { kind: "line"; text: string } | { kind: "gap" };

export function parsePoem(text: string): PoemLine[] {
  const out: PoemLine[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      if (out.length && out.at(-1)!.kind !== "gap") out.push({ kind: "gap" });
      continue;
    }
    const m = SEP.exec(line);
    if (m && m.index > 0) {
      const sadr = line.slice(0, m.index).trim();
      const ajuz = line.slice(m.index + m[0].length).trim();
      if (sadr && ajuz) { out.push({ kind: "bayt", sadr, ajuz }); continue; }
    }
    out.push({ kind: "line", text: line });
  }
  while (out.at(-1)?.kind === "gap") out.pop();
  return out;
}

export function Poem({ text, limit, className }: { text: string; limit?: number; className?: string }) {
  let lines = parsePoem(text);
  const truncated = !!limit && lines.filter((l) => l.kind !== "gap").length > limit;
  if (limit) {
    const cut: PoemLine[] = [];
    let n = 0;
    for (const l of lines) {
      if (l.kind !== "gap" && ++n > limit) break;
      cut.push(l);
    }
    while (cut.at(-1)?.kind === "gap") cut.pop();
    lines = cut;
  }
  const classical = lines.some((l) => l.kind === "bayt");
  return (
    <div className={`poem${classical ? " poem-classical" : ""}${className ? ` ${className}` : ""}`} data-i18n-skip="">
      {lines.map((l, i) =>
        l.kind === "gap" ? (
          <div key={i} className="poem-gap" aria-hidden />
        ) : l.kind === "bayt" ? (
          <p key={i} className="poem-bayt">
            <span className="poem-sadr">{l.sadr}</span>
            <span className="poem-sep" aria-hidden />
            <span className="poem-ajuz">{l.ajuz}</span>
          </p>
        ) : (
          <p key={i} className="poem-line">{l.text}</p>
        ),
      )}
      {truncated && <p className="poem-more" aria-hidden>…</p>}
    </div>
  );
}
