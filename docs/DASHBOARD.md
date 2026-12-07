# لوحة التحكم (/dashboard)

لوحة تحكم مبنية على [Sveltia CMS](https://sveltiacms.app/) (بديل حديث لـ Decap/Netlify CMS) لإدارة محتوى الموقع دون برمجة.

- الرابط: https://marqom.net/dashboard
- الإعدادات: `public/dashboard/config.yml`، والصفحة: `public/dashboard/index.html` (إصدار مثبّت من unpkg مع بصمة integrity).
- كل حفظ = commit على `main` باسم صاحب الرمز، فيعيد Netlify النشر تلقائياً (دقيقتان تقريباً).
- سياسة أمان خاصة بمسار `/dashboard` في `next.config.ts` (unpkg وGitHub API وخطوط jsdelivr)، وهو `noindex`.

## الدخول
رمز وصول شخصي (fine-grained) من GitHub بصلاحية **Contents: Read and write** على مستودع `visual-book` فقط:
https://github.com/settings/personal-access-tokens/new?name=Marqom%20Dashboard&description=%D9%84%D9%88%D8%AD%D8%A9%20%D8%AA%D8%AD%D9%83%D9%85%20%D9%85%D8%B1%D9%82%D9%88%D9%85&expires_in=366&contents=write
(اختر Only select repositories ← visual-book). يُحفظ الرمز في متصفح الجهاز فقط.

اختياري لاحقاً: زر «الدخول عبر GitHub» يحتاج تطبيق GitHub OAuth مربوطاً في Netlify (Site configuration → Access & security → OAuth)، ثم إضافة `oauth` إلى `auth_methods`.

## ما الذي تديره اللوحة
| القسم | الملفات |
|---|---|
| الكتب والأعمال | `content/books/<slug>/book.json`، والصور في `public/books/<slug>/` |
| صفحات الأعمال | `content/books/<slug>/pages/<رقم>.json` (الحقل `book` يحدد العمل) |
| اللوحات | `content/art/<slug>.json`، والصور المرفوعة في `public/uploads/art/` |
| ⚖️ حقوق الملكية الفكرية | كتلة `rights` داخل `book.json`، والمستندات في `content/rights-documents/<slug>/` (لا تُنشر). التقرير: `/dashboard/rights`. التفاصيل في [RIGHTS.md](RIGHTS.md) |
| إعدادات الموقع | `content/site/settings.json` (الموسيقى الخلفية: تشغيل/ملف/مستوى 0–100) |

## تغييرات في الموقع لدعم اللوحة
- **الصفحات تُقرأ من المجلد:** ترتيب `book.json → pages` أولاً ثم أي ملف جديد بترتيب رقمي؛ و`pageCount` يُحسب تلقائياً. إضافة صفحة أو حذفها لا يحتاج تعديل `book.json`.
- **حماية التظليل:** إن عُدّل نص صفحة بعد توليد صوتها ولم تعد مواضع `timing.words` تطابق كلمات النص، يُسقط الموقع التوقيت (يبقى الصوت بلا تظليل) ويحذّر `npm run validate` بدل إيقاف البناء.
- **الترتيب اليدوي:** زر «إعادة الترتيب» في اللوحة يكتب الحقل `order` (الأصغر أولاً) للكتب واللوحات.
- **الإخفاء:** `status: "hidden"` يُخفي العمل عن الرفوف (مسودّة) مع بقاء رابطه.
- **اعتماد الحقوق:** أي عمل لم تُعتمد حقوقه يدوياً لا يُبنى إطلاقاً، مهما كانت حالته (انظر [RIGHTS.md](RIGHTS.md)).
- **لوحات مرفوعة:** `image.src` بديل عن `image.commons`، و`aspect` وبعض الحقول الوصفية صارت اختيارية.

حقول لا تظهر في اللوحة (`audio`، `timing`، `narration`، `editorialNotes`، `artDirection`، `characters`…) تُحفظ كما هي عند التعديل.
