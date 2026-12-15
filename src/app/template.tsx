import { SwipeScroll } from "@/components/SwipeScroll";

/**
 * لا تأثير انتقال بين الصفحات (أزاله المالك 15 ديسمبر في العربي والإنجليزي: «يبطّئ وفيه مشاكل»).
 * SwipeScroll يعيد موضع التمرير عند الرجوع لحظة تركيب الصفحة.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SwipeScroll />
      {children}
    </>
  );
}
