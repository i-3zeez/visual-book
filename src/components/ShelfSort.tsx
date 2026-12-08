"use client";

import { Fragment, useId } from "react";
import { useShelfSort } from "@/lib/preferences";
import { shelfSorts, sortByShelf, type SortKeys } from "@/lib/sort";

/** خانة «ترتيب حسب»: اختيار واحد يسري على كل الرفوف ويُحفظ على الجهاز */
export function ShelfSortBar({ className, shelf }: { className?: string; shelf?: string }) {
  const [sort, setSort] = useShelfSort();
  const id = useId();
  return (
    <div className={`sort-bar${className ? ` ${className}` : ""}`} role="radiogroup" aria-labelledby={id}>
      <span id={id} className="sort-label">ترتيب حسب:</span>
      <div className="sort-options">
        {shelfSorts(shelf).map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={sort === s.id}
            title={s.hint}
            onClick={() => setSort(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface SortableItem {
  id: string;
  keys: SortKeys;
  node: React.ReactNode;
}

/** يعرض عناصر جاهزة (تُرسم على الخادم) بالترتيب الذي اختاره القارئ */
export function SortedItems({ items, limit }: { items: SortableItem[]; limit?: number }) {
  const [sort] = useShelfSort();
  const sorted = sortByShelf(items, sort, (it) => it.keys);
  return <>{(limit ? sorted.slice(0, limit) : sorted).map((it) => <Fragment key={it.id}>{it.node}</Fragment>)}</>;
}
