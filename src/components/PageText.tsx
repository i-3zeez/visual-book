"use client";

import { memo, useMemo } from "react";
import type { WordTiming } from "@/lib/types";
import { buildParagraphs } from "@/lib/text";

interface Props {
  text: string;
  timings?: WordTiming[];
  activeIndex: number;
  onWordClick?: (index: number) => void;
}

/**
 * يعرض النص الأصلي مقسّماً إلى كلمات قابلة للتظليل.
 * كل كلمة تُقصّ من النص الأصلي بمواضعها، والمسافات بينها تُنسخ كما هي، فلا يتغير شيء من النص.
 */
export const PageText = memo(function PageText({ text, timings, activeIndex, onWordClick }: Props) {
  const paragraphs = useMemo(() => buildParagraphs(text, timings), [text, timings]);
  const clickable = !!onWordClick && !!timings?.length;
  return (
    <div className="text" lang="ar">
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
        </p>
      ))}
    </div>
  );
});
