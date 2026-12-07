# حماية موقع مرقوم

## ما هو مفعّل في الكود (`next.config.ts`)
ترويسات أمان على كل صفحات الموقع:
- **Content-Security-Policy**: لا يُحمَّل إلا ما يحتاجه الموقع: ملفاته نفسها، ولوحات ويكيميديا كومنز (`commons.wikimedia.org` و`upload.wikimedia.org`)، و`challenges.cloudflare.com` لاختبار «لست روبوتاً». يمنع تضمين الموقع داخل مواقع أخرى (`frame-ancestors 'none'`).
- **Strict-Transport-Security**: HTTPS إلزامي لمدة سنة.
- **X-Frame-Options: DENY**، **X-Content-Type-Options: nosniff**، **Referrer-Policy**، **Permissions-Policy** (لا كاميرا ولا ميكروفون ولا موقع جغرافي)، **Cross-Origin-Opener-Policy**.

عند إضافة مصدر خارجي جديد (صور، خطوط، خدمة) أضِفه إلى السياسة في `next.config.ts` وإلا سيحجبه المتصفح.

## نقاط استقبال مشاركات الزوار (Netlify Functions)
كل دالة تستقبل مشاركات يجب أن تجمع ثلاث طبقات:
1. **تحديد المعدّل** في `config` الدالة (لا يُضبط في `netlify.toml`):
   ```ts
   export const config: Config = {
     path: "/api/submit",
     rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
   };
   ```
   الخطة المجانية تسمح بقاعدتين فقط لكل مشروع، فاجمع نقاط الإرسال تحت دالة واحدة أو قاعدة واحدة.
2. **حقل مصيدة (honeypot)** مخفي في النموذج؛ إن امتلأ تُرفض المشاركة بصمت.
3. **Cloudflare Turnstile** («لست روبوتاً»): ودجت في النموذج (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) وتحقّق في الخادم عبر
   `https://challenges.cloudflare.com/turnstile/v0/siteverify` بالمفتاح السري `TURNSTILE_SECRET_KEY` (متغير بيئة في Netlify، لا يُرفع إلى المستودع).

## ما لا يمكن ضبطه من الكود
- **Firewall traffic rules** في Netlify (حجب دول أو عناوين IP): من لوحة Netlify ← Project configuration ← Security ← Firewall traffic rules. الخطة المجانية: قاعدتان.
- حماية DDoS مفعّلة تلقائياً على شبكة Netlify.
- لا نوصي بتفعيل بروكسي Cloudflare (السحابة البرتقالية) أمام Netlify: Netlify لا تنصح به ويعطّل جزءاً من التخزين المؤقت وشهادة TLS.
