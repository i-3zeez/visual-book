"use client";

import { memo, useMemo, type ReactNode } from "react";
import type { WordTiming } from "@/lib/types";
import { buildParagraphs } from "@/lib/text";

interface Props {
  text: string;
  timings?: WordTiming[];
  activeIndex: number;
  onWordClick?: (index: number) => void;
  /** عنصر يُلحق بنهاية آخر سطر من النص (مثل الفاصل) */
  tail?: ReactNode;
}

/**
 * يعرض النص الأصلي مقسّماً إلى كلمات قابلة للتظليل.
 * كل كلمة تُقصّ من النص الأصلي بمواضعها، والمسافات بينها تُنسخ كما هي، فلا يتغير شيء من النص.
 */
export const PageText = memo(function PageText({ text, timings, activeIndex, onWordClick, tail }: Props) {
  const paragraphs = useMemo(() => buildParagraphs(text, timings), [text, timings]);
  const clickable = !!onWordClick && !!timings?.length;
  return (
    <div className="text" lang="ar" data-i18n-skip="">
      {paragraphs.map((words, pi) => (
        <p key={pi} className={words.length > 1 && /\n/.test(text.slice(words[0].from, words.at(-1)!.to)) ? "verse" : undefined}>
          {words.map((w, k) => {
            const cls = w.i === activeIndex ? "w active" : w.i < activeIndex ? "w read" : "w";
            const gap = k < words.length - 1 ? text.slice(w.to, words[k + 1].from) : "";
            return (
              <span key={w.i}>
                <span
                  className={cls}
                  data-i={w.i}
                  onClick={clickable ? () => onWordClick!(w.i) : undefined}
                >
                  {text.slice(w.from, w.to)}
                </span>
                {gap}
              </span>
            );
          })}
          {tail && pi === paragraphs.length - 1 ? tail : null}
        </p>
      ))}
    </div>
  );
});
