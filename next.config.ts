import type { NextConfig } from "next";

/**
 * إعدادات Next.js.
 * لتصدير موقع ثابت بالكامل (استضافة على أي خادم ملفات مثل Nginx أو GitHub Pages)
 * شغّل: STATIC_EXPORT=1 npm run build  — وسيُنتج مجلد out/.
 */
const isStaticExport = process.env.STATIC_EXPORT === "1";
const isDev = process.env.NODE_ENV !== "production";

/**
 * سياسة أمان المحتوى (CSP): تسمح فقط بما يحتاجه الموقع فعلاً.
 * - الصور: من الموقع نفسه + لوحات ويكيميديا كومنز (Special:FilePath يحوّل إلى upload.wikimedia.org).
 * - الخطوط والصوت والموسيقى: من الموقع نفسه فقط.
 * - challenges.cloudflare.com: لاختبار «لست روبوتاً» (Cloudflare Turnstile) في نماذج الزوار.
 * - 'unsafe-inline' للسكربت لازم لسكربتات Next.js المضمّنة وسكربت الوضع الليلي في layout.tsx.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://commons.wikimedia.org https://upload.wikimedia.org",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  `connect-src 'self'${isDev ? " ws:" : ""} https://challenges.cloudflare.com`,
  "frame-src https://challenges.cloudflare.com",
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

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isStaticExport
    ? { output: "export", trailingSlash: true }
    : {
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }),
};

export default nextConfig;
