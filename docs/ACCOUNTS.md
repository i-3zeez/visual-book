# حسابات الزوّار (Supabase)

الدخول بلا كلمة مرور: رابط (ورمز من ٦ أرقام) يصل للإيميل، أو قوقل، أو آبل. صفحة «حسابي» في `/account`.

## كيف يعمل
- المتصفّح يكلّم Supabase مباشرة (الدخول، الملف الشخصي، المفضّلة، موضع القراءة، الصورة). لا تُستهلك دوالّ Netlify في ذلك.
- المكتبة تُحمَّل فقط في صفحة «حسابي» أو إذا كان في الجهاز جلسة محفوظة.
- الرسمات والمراجعات تبقى في Netlify Blobs كما هي، ويُضاف لها `userId` إذا أرسلها عضو (يتحقّق الخادم من الرمز عند Supabase: `src/lib/auth-server.ts`). فهرس كل عضو في `user/<id>`. مراجعة واحدة لكل عضو في كل كتاب: الجديدة تحلّ محلّ السابقة وتعود للمراجعة.
- إن لم تُضبط متغيّرات البيئة يختفي كل ما يخصّ الحسابات من الموقع.

## متغيّرات البيئة
محفوظة في `.env.production` في المستودع (قيم عامة). متغيّر بنفس الاسم في Netlify يتقدّم عليها.
| المتغيّر | القيمة |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | المفتاح العامّ (publishable / anon). **ليس** مفتاح service_role |
| `NEXT_PUBLIC_AUTH_PROVIDERS` | `google` أو `google,apple` (ما فُعّل في Supabase فقط) |

بعد إضافتها: Deploys ← Trigger deploy (تُقرأ وقت البناء، وتدخل في سياسة الأمان CSP تلقائياً).

## إعداد Supabase مرة واحدة
1. SQL Editor: الصق `supabase/setup.sql` كاملاً ثم Run.
2. Authentication ← URL Configuration:
   - Site URL: `https://marqom.net`
   - Redirect URLs: `https://marqom.net/account` و `https://visual-book.netlify.app/account` و `https://*--visual-book.netlify.app/account`
3. البريد: خادم Supabase الافتراضي لا يرسل إلا لأعضاء فريق المشروع، فيلزم SMTP خاص (Resend مجاني حتى ٣٠٠٠ رسالة شهرياً):
   Authentication ← Emails ← SMTP Settings: host `smtp.resend.com`، port `465`، user `resend`، password = مفتاح Resend، المرسل `noreply@marqom.net` باسم «مَرقوم».
   ثم Authentication ← Rate Limits: ارفع حدّ الرسائل في الساعة (مثلاً ١٠٠).
4. قالب رسالة الدخول (Authentication ← Emails ← Templates ← Magic Link)، الموضوع: `رابط دخولك إلى مَرقوم`، والمحتوى:

```html
<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#f6f1e7;padding:32px;text-align:center;color:#1b2233">
  <h2 style="color:#1f3a6b;margin:0 0 12px">مَرقوم</h2>
  <p style="font-size:16px">اضغط الزرّ لتدخل إلى حسابك:</p>
  <p><a href="{{ .SiteURL }}/account?token_hash={{ .TokenHash }}&type=email" style="display:inline-block;background:#1f3a6b;color:#fff;padding:12px 28px;border-radius:999px;text-decoration:none;font-size:16px">ادخل إلى مَرقوم</a></p>
  <p style="font-size:14px;color:#6b6250">أو اكتب هذا الرمز في الصفحة:</p>
  <p style="font-size:28px;letter-spacing:6px;color:#9c7a35;font-weight:bold" dir="ltr">{{ .Token }}</p>
  <p style="font-size:12px;color:#8a8170">إن لم تطلب الدخول فتجاهل هذه الرسالة.</p>
</div>
```
   ضع القالب نفسه في **Confirm signup** أيضاً (أول دخول لعضو جديد يستعمله).
   الرابط يشير إلى marqom.net نفسه لا إلى نطاق supabase.co: اختلاف نطاق الرابط عن نطاق المرسل يُنزل الرسالة في البريد غير الهام (خاصة Outlook). صفحة /account تتحقّق من `token_hash` بنفسها.
   ولوصول الرسائل إلى الوارد أضف في Cloudflare سجلّ TXT باسم `_dmarc` وقيمته `v=DMARC1; p=none;`.
5. قوقل: Google Cloud Console ← APIs & Services ← Credentials ← OAuth client ID (Web application)، Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`. انسخ Client ID و Client secret إلى Supabase ← Authentication ← Sign In / Providers ← Google.
6. آبل (اختياري): يحتاج عضوية Apple Developer (٩٩$ سنوياً)، ومفتاح Supabase لآبل على الويب يلزم تجديده كل ٦ أشهر. التفاصيل: https://supabase.com/docs/guides/auth/social-login/auth-apple?platform=web

## ملاحظات
- المشروع المجاني في Supabase يتوقّف إن لم يُستعمل أسبوعاً؛ زيارات الأعضاء تكفي لإبقائه حيّاً.
- حذف الحساب من «حسابي»: يحذف الصورة، ثم مشاركاته في Blobs (`DELETE /api/me`)، ثم المستخدم عبر `delete_own_account()`.
