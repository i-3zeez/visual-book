# حماية موقع مرقوم

## ما هو مفعّل في الكود (`next.config.ts`)
ترويسات أمان على كل صفحات الموقع:
- **Content-Security-Policy**: لا يُحمَّل إلا ما يحتاجه الموقع: ملفاته نفسها، ولوحات ويكيميديا كومنز (`commons.wikimedia.org` و`upload.wikimedia.org`)، و`challenges.cloudflare.com` لاختبار «لست روبوتاً». يمنع تضمين الموقع داخل مواقع أخرى (`frame-ancestors 'none'`).
- **Strict-Transport-Security**: HTTPS إلزامي لمدة سنة.
- **X-Frame-Options: DENY**، **X-Content-Type-Options: nosniff**، **Referrer-Policy**، **Permissions-Policy** (لا كاميرا ولا ميكروفون ولا موقع جغرافي)، **Cross-Origin-Opener-Policy**.

عند إضافة مصدر خارجي جديد (صور، خطوط، خدمة) أضِفه إلى السياسة في `next.config.ts` وإلا سيحجبه المتصفح.

## مشاركات الزوّار (خواطر ورسمات)
النقطة: `POST /api/submissions` (دالة Next.js تعمل على Netlify)، والتخزين في Netlify Blobs. طبقات الحماية:
1. **المراجعة قبل النشر**: كل مشاركة تُحفظ «بانتظار المراجعة» ولا تظهر حتى تُعتمد من `/admin`.
2. **حقل مصيدة (honeypot)** مخفي في النموذج؛ إن امتلأ تُقبل المشاركة ظاهرياً ولا تُحفظ.
3. **حدّ المشاركات**: ٦ مشاركات في الساعة لكل عنوان (تُحفظ بصمة مجزّأة للعنوان لا العنوان نفسه).
4. **فحص الصور**: نوع الملف يُعرف من بايتاته (JPG/PNG/WebP فقط)، والحدّ ٤٫٥ م.ب؛ والمتصفّح يصغّر الصورة ويعيد ترميزها فتُحذف بيانات EXIF ومنها موقع التصوير.
5. صاحب المنصّة لا يريد اختبار «لست روبوتاً»، فلا يُستعمل Turnstile.

لوحة المراجعة `/admin` تعمل بكلمة مرور من متغيّر البيئة **`MARQOM_ADMIN_KEY`** (١٢ محرفاً فأكثر) في Netlify ← Project configuration ← Environment variables، ثم إعادة النشر. معاينات النشر (`deploy-preview-N--…`) تستعمل مخزناً منفصلاً فلا تختلط تجاربها بالموقع الحيّ.

## ما لا يمكن ضبطه من الكود
- **Firewall traffic rules** في Netlify (حجب دول أو عناوين IP): من لوحة Netlify ← Project configuration ← Security ← Firewall traffic rules. الخطة المجانية: قاعدتان.
- حماية DDoS مفعّلة تلقائياً على شبكة Netlify.
- لا نوصي بتفعيل بروكسي Cloudflare (السحابة البرتقالية) أمام Netlify: Netlify لا تنصح به ويعطّل جزءاً من التخزين المؤقت وشهادة TLS.
