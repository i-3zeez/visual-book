"use client";

import { useEffect, useState } from "react";
import { HISTORY_ERAS, HISTORY_KINDS, type HistoryKind } from "@/lib/history-types";
import { matchesQuery, normalize } from "@/lib/search";
import { SearchPill } from "@/components/SearchPill";

/**
 * أزرار تصفية الخطّ الزمني: الحقبة ونوع الحدث والبحث.
 * الأحداث نفسها مرسومة من الخادم (بروابط الأعلام)، وهذا المكوّن يُخفي ما لا يطابق فقط.
 */
export function HistoryFilters({ counts }: { counts: Record<string, number> }) {
  const [era, setEra] = useState<string>("all");
  const [kinds, setKinds] = useState<Set<HistoryKind>>(new Set());
  const [q, setQ] = useState("");
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const e = p.get("era");
    if (e && HISTORY_ERAS.some((x) => x.id === e)) setEra(e);
    const k = p.get("k");
    if (k) setKinds(new Set(k.split(",").filter((x) => HISTORY_KINDS.some((y) => y.id === x)) as HistoryKind[]));
  }, []);

  useEffect(() => {
    const tokens = normalize(q.trim()).split(" ").filter(Boolean);
    let shown = 0;
    document.querySelectorAll<HTMLElement>(".hx-item").forEach((el) => {
      const ok = (era === "all" || el.dataset.era === era)
        && (!kinds.size || kinds.has(el.dataset.kind as HistoryKind))
        && (!tokens.length || matchesQuery(el.dataset.filterText ??= normalize(el.textContent ?? ""), tokens));
      el.hidden = !ok;
      if (ok) shown++;
    });
    document.querySelectorAll<HTMLElement>(".hx-era").forEach((g) => {
      g.hidden = !g.querySelector(".hx-item:not([hidden])");
    });
    const empty = document.querySelector<HTMLElement>(".hx-empty");
    if (empty) empty.hidden = shown > 0;
    setLeft(tokens.length ? shown : null);
    const url = new URL(window.location.href);
    if (era === "all") url.searchParams.delete("era"); else url.searchParams.set("era", era);
    if (kinds.size) url.searchParams.set("k", [...kinds].join(",")); else url.searchParams.delete("k");
    window.history.replaceState(window.history.state, "", url);
  }, [era, kinds, q]);

  const toggle = (k: HistoryKind) => setKinds((s) => {
    const n = new Set(s);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n;
  });

  return (
    <div className="hx-filters" role="search">
      <label className="hx-era-pick">
        <span className="sr-only">الحقبة</span>
        <select value={era} onChange={(e) => setEra(e.target.value)}>
          <option value="all">كل العصور</option>
          {HISTORY_ERAS.map((e) => <option key={e.id} value={e.id}>{e.name} ({counts[e.id] ?? 0})</option>)}
        </select>
      </label>
      <div className="hx-kinds" aria-label="نوع الحدث">
        {HISTORY_KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kinds.has(k.id)} data-kind={k.id} onClick={() => toggle(k.id)}>
            <span className="hx-dot" aria-hidden />{k.name}<small>{counts[k.id] ?? 0}</small>
          </button>
        ))}
      </div>
      <SearchPill inline value={q} onChange={setQ} placeholder="ابحث عن حدث أو مدينة أو عَلَم" label="ابحث في الأحداث" count={left} />
    </div>
  );
}
