"use client";

import { useState } from "react";
import { MAX_MOODS, MOODS, type MoodId } from "@/lib/moods";

/**
 * اختيار المزاج الثقافي لعمل (حتى ثلاثة): خانات اختيار بشكل أزرار صغيرة.
 * في نموذج الزائر تُرسل باسم name (moods)، وفي لوحة المراجعة تُستعمل onChange.
 */
export function MoodChips({ name, value, onChange, disabled }: {
  name?: string;
  value?: MoodId[];
  onChange?: (next: MoodId[]) => void;
  disabled?: boolean;
}) {
  const [inner, setInner] = useState<MoodId[]>([]);
  const picked = value ?? inner;
  const toggle = (id: MoodId) => {
    const next = picked.includes(id) ? picked.filter((m) => m !== id) : [...picked, id].slice(-MAX_MOODS);
    if (!value) setInner(next);
    onChange?.(next);
  };
  return (
    <div className="mood-chips" role="group">
      {MOODS.map((m) => (
        <label key={m.id} className="mood-chip" data-on={picked.includes(m.id) || undefined}>
          <input
            type="checkbox" name={name} value={m.id} checked={picked.includes(m.id)}
            onChange={() => toggle(m.id)} disabled={disabled}
          />
          <span aria-hidden>{m.emoji}</span> {m.name}
        </label>
      ))}
    </div>
  );
}
