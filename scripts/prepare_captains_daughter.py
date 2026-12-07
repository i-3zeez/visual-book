#!/usr/bin/env python3
"""
يحوّل ترجمة «ابنة الضابط» (content/books/captains-daughter/translation/NN.txt) إلى أقسام JSON
يقرؤها scripts/extend_books.py.

صيغة كل ملف: السطر الأول «#عنوان الفصل»، ثم عبارة التصدير (أسطر متتالية، آخرها المصدر بين قوسين)،
ثم الفقرات مفصولة بسطر فارغ. الفقرة متعددة الأسطر (أغنية، قصيدة، تصدير) تُعرض شعراً في الموقع.

الاستخدام: python3 scripts/prepare_captains_daughter.py <out.json>
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
secs = []
for f in sorted(glob.glob(os.path.join(ROOT, "content/books/captains-daughter/translation/*.txt"))):
    raw = open(f, encoding="utf-8").read().replace("\r\n", "\n").strip()
    head, _, body = raw.partition("\n")
    assert head.startswith("#"), f
    paras = [re.sub(r"[ \t]+\n", "\n", p).strip() for p in re.split(r"\n\s*\n", body)]
    secs.append({"title": head[1:].strip(), "paras": [p for p in paras if p]})
json.dump(secs, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(secs), "فصلاً،", sum(len(p) for s in secs for p in s["paras"]), "حرفاً")
