#!/usr/bin/env python3
"""
يحوّل ترجمة المنصة المكتوبة بصيغة Markdown (content/books/<slug>/translation/*.md) إلى أقسام JSON
يقرؤها scripts/extend_books.py.

الصيغة: «# العنوان» ثم سطر العنوان الفرعي (يُتجاهلان؛ مكانهما book.json)، وتصدير اختياري بأسطر تبدأ بـ «> »
يصير فقرة شعرية في أول قسم، و«## عنوان القسم» يبدأ كل قسم، والفقرات مفصولة بسطر فارغ.

الاستخدام: python3 scripts/prepare_translation_md.py <file.md> <out.json>
"""
import json, re, sys

raw = open(sys.argv[1], encoding="utf-8").read().replace("\r\n", "\n")
blocks = [b.strip() for b in re.split(r"\n\s*\n", raw) if b.strip()]
secs, epigraph = [], None
for b in blocks:
    if b.startswith("# "):
        continue
    if b.startswith(">"):
        epigraph = "\n".join(re.sub(r"^>\s?", "", x) for x in b.split("\n"))
        continue
    if b.startswith("## "):
        secs.append({"title": b[3:].strip(), "paras": []})
        if epigraph and len(secs) == 1:
            secs[0]["paras"].append(epigraph)
        continue
    if not secs:
        continue  # العنوان الفرعي
    secs[-1]["paras"].append(re.sub(r"[ \t]+", " ", b))
json.dump(secs, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for i, s in enumerate(secs):
    print(i, s["title"], len(s["paras"]), sum(len(p) for p in s["paras"]))
