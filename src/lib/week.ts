/**
 * أسابيع «مختارات مَرقوم الأسبوعيّة»: يبدأ الأسبوع السبت الساعة ٠٠:٠٠ بتوقيت الرياض (طلب أبو سعود 13 ديسمبر 2026).
 * الأسبوع 0 = السبت 5 ديسمبر 2026 (أول أسبوع لكتاب الأسبوع، كان يبدأ الأحد 6 ديسمبر فتقدّم يوماً بلا تغيير في الترتيب).
 * الصفحات تُبنى مرة، ويحسب المتصفح الأسبوع الحالي بنفسه، فيتبدّل الاختيار بلا إعادة نشر.
 */
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const WEEK0 = Date.parse("2026-12-05T00:00:00+03:00");

/** رقم الأسبوع منذ البداية */
export function weekIndex(now: number = Date.now()) {
  return Math.max(0, Math.floor((now - WEEK0) / WEEK_MS));
}

/** لحظة بداية أسبوع معيّن (السبت ٠٠:٠٠ بالرياض) */
export function weekStart(index: number) {
  return WEEK0 + index * WEEK_MS;
}

/** رقم الأسبوع الذي يبدأ في تاريخ «YYYY-MM-DD» (يجب أن يكون سبتاً) */
export function weekOfDate(date: string) {
  return Math.round((Date.parse(`${date}T00:00:00+03:00`) - WEEK0) / WEEK_MS);
}

/** تاريخ السبت «YYYY-MM-DD» لأسبوع معيّن (بتوقيت الرياض) */
export function weekDate(index: number) {
  return new Date(weekStart(index) + 3 * 3600_000).toISOString().slice(0, 10);
}

const fmt = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
const fmtY = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" });

/** «من ١٩ ديسمبر إلى ٢٥ ديسمبر ٢٠٢٦» */
export function weekRangeLabel(index: number) {
  const a = weekStart(index);
  const b = a + WEEK_MS - 24 * 3600_000;
  return `من ${fmt.format(a)} إلى ${fmtY.format(b)}`;
}
