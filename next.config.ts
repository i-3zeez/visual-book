import type { NextConfig } from "next";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

/**
 * إعدادات Next.js.
 * لتصدير موقع ثابت بالكامل (استضافة على أي خادم ملفات مثل Nginx أو GitHub Pages)
 * شغّل: STATIC_EXPORT=1 npm run build  — وسيُنتج مجلد out/.
 */
const isStaticExport = process.env.STATIC_EXPORT === "1";
const isDev = process.env.NODE_ENV !== "production";

/**
 * سياسة أمان المحتوى (CSP): تسمح فقط بما يحتاجه الموقع فعلاً.
 * - الصور: من الموقع نفسه + لوحات ويكيميديا كومنز (Special:FilePath يحوّل إلى thumb/upload.wikimedia.org).
 * - الخطوط والصوت والموسيقى: من الموقع نفسه فقط.
 * - 'unsafe-inline' للسكربت لازم لسكربتات Next.js المضمّنة وسكربت الوضع الليلي في layout.tsx.
 */
/** حسابات الزوّار (Supabase): المتصفّح يكلّمه مباشرة، وصور قوقل الشخصية تظهر كما هي */
const supabaseOrigin = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin; } catch { return ""; }
})();
const authConnect = supabaseOrigin ? ` ${supabaseOrigin} ${supabaseOrigin.replace(/^https:/, "wss:")}` : "";
const authImg = supabaseOrigin ? ` ${supabaseOrigin} https://*.googleusercontent.com` : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // بلاطات خريطة المدينة في «مدينة الأسبوع» من OpenStreetMap (تُحمَّل حين تظهر الخريطة فقط)
  `img-src 'self' data: blob: https://*.wikimedia.org https://tile.openstreetmap.org${authImg}`,
  "font-src 'self' data:",
  // تسجيلات الأعمال الموسيقية في صفحات الأعلام من ويكيميديا كومنز
  "media-src 'self' blob: https://upload.wikimedia.org",
  // تسجيلات كومنز تُجلب كاملة بطلب واحد قبل تشغيلها (src/lib/whole-audio.ts)، و
  // حالة الجو في لوحة الساعة: الموقع التقريبي (geojs) والطقس (Open-Meteo) من المتصفّح مباشرة
  `connect-src 'self' https://get.geojs.io https://api.open-meteo.com https://upload.wikimedia.org${authConnect}${isDev ? " ws:" : ""}`,
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/**
 * لوحة التحكم (/dashboard): Sveltia CMS يُحمَّل من unpkg بإصدار مثبّت، ويتحدث مع GitHub مباشرة
 * من المتصفح (الحفظ = commit على main ثم يعيد Netlify النشر). لها سياسة أمان خاصة بها.
 */
const dashboardCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://unpkg.com",
  "style-src 'self' 'unsafe-inline' https://unpkg.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://cdn.jsdelivr.net https://unpkg.com",
  "media-src 'self' data: blob: https:",
  "connect-src 'self' blob: data: https://unpkg.com https://cdn.jsdelivr.net https://api.github.com https://github.com https://*.githubusercontent.com https://www.githubstatus.com https://api.netlify.com",
  "frame-src 'self' blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://github.com https://api.netlify.com",
  "frame-ancestors 'none'",
].join("; ");

const dashboardHeaders = [
  { key: "Content-Security-Policy", value: dashboardCsp },
  // تسجيل الدخول عبر GitHub يفتح نافذة منبثقة تحتاج الرجوع إلى هذه الصفحة
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Cache-Control", value: "no-cache" },
];

/**
 * رقم النسخة: يُكتب في public/version.json ويُضمَّن في الصفحة، فيعرف التبويب المفتوح أن نسخة أحدث نُشرت
 * (VersionWatch). حماية اختلاف النسخ تُبقي التبويب القديم على نسخته ما دام يتنقّل داخلياً، فبدون هذا
 * لا يرى الزائر التحديثات حتى يغلق التبويب.
 */
const buildVersion = (() => {
  const fromEnv = process.env.COMMIT_REF;
  if (fromEnv) return fromEnv;
  try { return execSync("git rev-parse HEAD").toString().trim(); } catch { return "dev"; }
})();
try {
  mkdirSync("public", { recursive: true });
  writeFileSync("public/version.json", JSON.stringify({ v: buildVersion }));
} catch { /* القراءة فقط: لا شيء */ }

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_VERSION: buildVersion },
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isStaticExport
    ? { output: "export", trailingSlash: true }
    : {
        async headers() {
          return [
            { source: "/:path*", headers: securityHeaders },
            // تأتي بعد القاعدة العامة فتحلّ محلّ ترويساتها المتطابقة لمسارات اللوحة
            { source: "/dashboard", headers: dashboardHeaders },
            { source: "/dashboard/:path*", headers: dashboardHeaders },
          ];
        },
        // «سير ذاتية» دُمجت في «المتحف الثقافي»
        async redirects() {
          return [
            { source: "/people", destination: "/museum", permanent: true },
            // كلمة المؤسّس انتقلت إلى المسار الذي اختاره المؤسّس
            { source: "/owner-word", destination: "/founder", permanent: true },
            // قسم النبات دُمج في «الأحياء» (11 ديسمبر 2026)، ومعه ثلاث مواد من الطب
            { source: "/sciences/botany", destination: "/sciences/biology#botany", permanent: true },
            { source: "/sciences/botany/:slug", destination: "/sciences/biology/:slug", permanent: true },
            ...["leeuwenhoek-microbes", "jahiz-animals", "asmai-horses-camels"].map((slug) => ({
              source: `/sciences/medicine/${slug}`, destination: `/sciences/biology/${slug}`, permanent: true,
            })),
            // «مخارج الحروف» انتقلت إلى فرع «علم الأصوات» الجديد (13 ديسمبر 2026)
            { source: "/sciences/linguistics/makharij", destination: "/sciences/phonetics/makharij", permanent: true },
            { source: "/sciences/psychology/ibn-khaldun-asabiyya", destination: "/sciences/sociology/asabiyya", permanent: true },
            // فرعا «عالم النبات» و«البحار والمحيطات» الجديدان أخذا موادّهما من الأحياء وعلوم الأرض (18 ديسمبر 2026)
            { source: "/sciences/biology/arak-miswak", destination: "/sciences/plants/arak-miswak", permanent: true },
            { source: "/sciences/biology/arfaj", destination: "/sciences/plants/arfaj", permanent: true },
            { source: "/sciences/biology/date-palm", destination: "/sciences/plants/date-palm", permanent: true },
            { source: "/sciences/biology/ghada", destination: "/sciences/plants/ghada", permanent: true },
            { source: "/sciences/biology/khuzama", destination: "/sciences/plants/khuzama", permanent: true },
            { source: "/sciences/biology/samr", destination: "/sciences/plants/samr", permanent: true },
            { source: "/sciences/biology/sidr", destination: "/sciences/plants/sidr", permanent: true },
            { source: "/sciences/biology/frankincense", destination: "/sciences/plants/frankincense", permanent: true },
            { source: "/sciences/biology/myrrh", destination: "/sciences/plants/myrrh", permanent: true },
            { source: "/sciences/biology/aloe", destination: "/sciences/plants/aloe", permanent: true },
            { source: "/sciences/biology/black-seed", destination: "/sciences/plants/black-seed", permanent: true },
            { source: "/sciences/biology/chamomile", destination: "/sciences/plants/chamomile", permanent: true },
            { source: "/sciences/biology/cinchona", destination: "/sciences/plants/cinchona", permanent: true },
            { source: "/sciences/biology/clove", destination: "/sciences/plants/clove", permanent: true },
            { source: "/sciences/biology/fenugreek", destination: "/sciences/plants/fenugreek", permanent: true },
            { source: "/sciences/biology/foxglove", destination: "/sciences/plants/foxglove", permanent: true },
            { source: "/sciences/biology/ginger", destination: "/sciences/plants/ginger", permanent: true },
            { source: "/sciences/biology/henna", destination: "/sciences/plants/henna", permanent: true },
            { source: "/sciences/biology/olive", destination: "/sciences/plants/olive", permanent: true },
            { source: "/sciences/biology/peppermint", destination: "/sciences/plants/peppermint", permanent: true },
            { source: "/sciences/biology/sage", destination: "/sciences/plants/sage", permanent: true },
            { source: "/sciences/biology/senna", destination: "/sciences/plants/senna", permanent: true },
            { source: "/sciences/biology/thyme", destination: "/sciences/plants/thyme", permanent: true },
            { source: "/sciences/biology/turmeric", destination: "/sciences/plants/turmeric", permanent: true },
            { source: "/sciences/biology/willow-aspirin", destination: "/sciences/plants/willow-aspirin", permanent: true },
            { source: "/sciences/biology/asmai-nabat", destination: "/sciences/plants/asmai-nabat", permanent: true },
            { source: "/sciences/biology/dinawari-nabat", destination: "/sciences/plants/dinawari-nabat", permanent: true },
            { source: "/sciences/biology/dioscorides-hashaish", destination: "/sciences/plants/dioscorides-hashaish", permanent: true },
            { source: "/sciences/biology/ibn-al-baytar-jami", destination: "/sciences/plants/ibn-al-baytar-jami", permanent: true },
            { source: "/sciences/biology/linnaeus-binomial", destination: "/sciences/plants/linnaeus-binomial", permanent: true },
            { source: "/sciences/biology/challenger-expedition", destination: "/sciences/seas/challenger-expedition", permanent: true },
            { source: "/sciences/biology/red-sea-coral-reefs", destination: "/sciences/seas/red-sea-coral-reefs", permanent: true },
            { source: "/sciences/biology/red-sea-mangroves", destination: "/sciences/seas/red-sea-mangroves", permanent: true },
            { source: "/sciences/biology/whale-shark", destination: "/sciences/seas/whale-shark", permanent: true },
            { source: "/sciences/earth/challenger-deep", destination: "/sciences/seas/challenger-deep", permanent: true },
            { source: "/sciences/earth/gulf-stream", destination: "/sciences/seas/gulf-stream", permanent: true },
            { source: "/sciences/earth/tides", destination: "/sciences/seas/tides", permanent: true },
            // «رفّ الخواطر» صار قسماً تحت الكتب، ومشاركات الأعضاء انتقلت إلى «أقلام الأعضاء» (16 ديسمبر 2026)
            { source: "/shelves/reflections", destination: "/shelves/books/essays", permanent: true },
            { source: "/shelves/reflections/classics", destination: "/shelves/books/essays", permanent: true },
            { source: "/shelves/reflections/creators", destination: "/shelves/members/reflections", permanent: true },
            { source: "/shelves/poetry/creators", destination: "/shelves/members/poems", permanent: true },
          ];
        },
        async rewrites() {
          return [
            { source: "/dashboard", destination: "/dashboard/index.html" },
            { source: "/dashboard/", destination: "/dashboard/index.html" },
          ];
        },
      }),
};

export default nextConfig;
