import type { NextConfig } from "next";

/**
 * إعدادات Next.js.
 * لتصدير موقع ثابت بالكامل (استضافة على أي خادم ملفات مثل Nginx أو GitHub Pages)
 * شغّل: STATIC_EXPORT=1 npm run build  — وسيُنتج مجلد out/.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(process.env.STATIC_EXPORT === "1" ? { output: "export", trailingSlash: true } : {}),
};

export default nextConfig;
