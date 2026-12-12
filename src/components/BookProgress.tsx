"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useProgress } from "@/lib/preferences";
import { arabicNumber } from "@/lib/text";

/** نسبة التقدّم حسب عدد الصفحات: الصفحة الحالية من أصل كل الصفحات */
export function progressPct(idx: number, total: number) {
  return Math.round(((idx + 1) / Math.max(1, total)) * 100);
}

/** شريط تقدّم القراءة أسفل بطاقة الكتاب أو القصيدة أو الخاطرة (يُقرأ من التخزين المحلي) */
export function BookProgress({ slug, pageIds }: { slug: string; pageIds: string[] }) {
  const progress = useProgress(slug);
  if (!progress) return null;
  const idx = pageIds.indexOf(progress.pageId);
  if (idx < 0) return null;
  const pct = progressPct(idx, pageIds.length);
  return (
    <div className="card-progress" aria-label={`قرأت ${arabicNumber(pct)}٪: صفحة ${arabicNumber(idx + 1)} من أصل ${arabicNumber(pageIds.length)}`}>
      <div className="progress-track" aria-hidden><span style={{ width: `${pct}%` }} /></div>
      <div className="card-progress-meta" aria-hidden>
        <span>صفحة {arabicNumber(idx + 1)} من أصل {arabicNumber(pageIds.length)}</span>
        <strong>{arabicNumber(pct)}٪</strong>
      </div>
    </div>
  );
}

/** أزرار "ابدأ القراءة" أو "تابع من حيث توقفت" */
export function ReadActions({ slug, pageIds, children }: { slug: string; pageIds: string[]; children?: ReactNode }) {
  const progress = useProgress(slug);
  const firstPage = pageIds[0];
  const valid = progress && pageIds.includes(progress.pageId) ? progress : null;
  const resume = valid && (valid.pageId !== firstPage || valid.time > 0) ? valid : null;
  if (!firstPage) return <div className="actions"><span className="badge">الصفحات قيد الإعداد</span>{children}</div>;
  return (
    <div className="actions">
      {resume ? (
        <>
          <Link className="btn btn-primary" href={`/books/${slug}/read/${resume.pageId}`}>
            تابع القراءة من صفحة {arabicNumber(pageIds.indexOf(resume.pageId) + 1)}
          </Link>
          <Link className="btn" href={`/books/${slug}/read/${firstPage}`}>من البداية</Link>
        </>
      ) : (
        <Link className="btn btn-primary" href={`/books/${slug}/read/${firstPage}`}>ابدأ القراءة</Link>
      )}
      {children}
    </div>
  );
}

/** علامة "هنا توقفت" في فهرس الصفحات */
export function CurrentMarker({ slug, pageId }: { slug: string; pageId: string }) {
  const progress = useProgress(slug);
  return progress?.pageId === pageId ? <span className="current">● هنا توقفت</span> : null;
}
