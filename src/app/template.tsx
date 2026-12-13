import { ViewTransition } from "react";
import { SwipeScroll } from "@/components/SwipeScroll";

/**
 * تأثير التمرير بين الصفحات: الصفحة الجديدة تنزلق من جهة القراءة فوق القديمة،
 * والرجوع يعكس الحركة (QuickNav وSwipeScroll).
 * القالب (template) يُعاد تركيبه مع كل تنقّل، فتعمل حركتا الدخول والخروج.
 * الحركات نفسها في globals.css تحت ::view-transition-*.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <>
        <SwipeScroll />
        {children}
      </>
    </ViewTransition>
  );
}
