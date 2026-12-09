# الأعلام — نموذج البيانات الموحّد

ملف JSON لكل علَم (أديب، شاعر، فيلسوف، عالم، رسّام، موسيقي) في `content/people/<slug>.json`،
ولكل مدرسة أدبية أو فنية أو موسيقية ملف في `content/schools/<slug>.json`.
الأنواع الكاملة مع الشرح: `src/lib/people-types.ts`. المحمّل: `src/lib/people.ts`. التحقق: `npm run validate`.

هذا هو المصدر الوحيد لبيانات المُبدعين في مَرقوم. تقرأ منه: سير ذاتية، المتحف الثقافي، الموسيقى،
شبكة العلاقات، الخريطة الثقافية، الأطلس الزمني، «في مثل هذا اليوم»، المزاج الثقافي، والمجلة.

## الحقول الأساسية

| الحقل | المعنى |
|---|---|
| `slug` | اسم الملف: لاتيني صغير بالتهجئة الإنجليزية الشائعة (`al-mutanabbi`, `dostoevsky`, `van-gogh`). الرابط `/people/<slug>` |
| `name` / `fullName` / `nameLatin` / `epithet` | الاسم المعروف، الكامل، باللاتينية، واللقب |
| `wikidata` | معرّف ويكي بيانات `Q…` (اختياري) |
| `fields` | من: `literature` `poetry` `philosophy` `science` `painting` `music` |
| `roles` | الأدوار بالعربية: شاعر، روائي، مؤلّف موسيقي… |
| `gender` | `"female"` للنساء فقط (يُحذف للرجال): تُؤنَّث به عناوين السيرة («قصة حياتها»، «ما تميّزت به») وتسميات العلاقات. التحقق ينبّه إن كانت الأدوار مؤنّثة بلا هذا الحقل |
| `country` / `countries` | رمز ISO 3166-1 alpha-2 للدولة **الحديثة** (`IQ`, `RU`, `FR`) |
| `born` / `died` | `{ year, date?: "YYYY-MM-DD", approx?, label?, place?: { name, country, lat, lon } }` — السنة ميلادية، سالبة قبل الميلاد |
| `era` / `schools` | الحقبة بالعربية، و slugs المدارس |
| `summary` | سطر واحد |
| `bio` | `early` المولد والنشأة · `life` قصة حياته · `death` وفاته · `distinction` ما تميّز به (فقرات) |
| `works` | قائمة أعماله: `{ title, titleOriginal?, year?, date?, kind?, note?, ref?: { type: "book"\|"art", slug }, imslp? }` |
| `journeys` | أماكن حياته ورحلاته بالترتيب: `{ name, country, lat, lon, from?, to?, note? }` |
| `commentaries` | شروح أبيات أو مقاطع: `{ text, work?, explanation }` |
| `relations` | `{ to, type, note, source: { name, url? } }` — تُكتب مرّة واحدة في ملف أحد الطرفين، والعكسية تُولَّد تلقائياً |
| `events` | أحداث بتاريخ: `{ date: "YYYY-MM-DD", title, kind? }` (صدور، عرض أول، معرض) |
| `sources` | المصادر (إلزامية) |

أنواع العلاقات: `influenced` أثّر في · `taught` أستاذه · `patron` رعاه · `inspired` ألهم عملاً لـ ·
`translated` ترجم له · `wrote-about` كتب عنه أو شرحه · `friend` · `rival` · `collaborated` · `met` · `family`.

## قواعد المحتوى
- السير عربية أصلية مكتوبة لمَرقوم بصياغتنا، لا منقولة من مصدر محفوظ الحقوق. اذكر المصادر في `sources`.
- كل علاقة لها مصدر يوثّقها.
- تجنّب ما يمسّ العقيدة بما قد يسيء إلى جمهور سعودي.
- الصور الشخصية من ويكيميديا كومنز في الملكية العامة فقط.
