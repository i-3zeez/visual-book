import { ViewTransition } from "react";

/**
 * انتقال ناعم بين الصفحات: عند الضغط على أي رابط داخلي تنزلق الصفحة القديمة
 * وتتلاشى، وتدخل الجديدة من جهة القراءة (من اليسار في الواجهة العربية).
 * القالب (template) يُعاد تركيبه مع كل تنقّل، فتعمل حركتا الدخول والخروج.
 * الحركات نفسها في globals.css تحت ::view-transition-*.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
