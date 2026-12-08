#!/usr/bin/env python3
"""
يجهّز «مقدمة ابن خلدون» من أقسام الشاملة (openiti_shamela_extract.py) للتصفيح بـ extend_books.py.

التنظيف (لا يمسّ كلام المؤلف):
  - حذف أرقام حواشي المحقق [1] [2]… لأن الحواشي نفسها ليست في النص.
  - حذف إحالات الآيات التي أضافها المحقق بعد الآية، مثل «89: 6- 7».
  - الأبيات: الفقرات المتتالية التي فيها «...» بين الشطرين تُجمع في كتلة شعرية
    (صدر وعجز في سطرين)، بحدّ أقصى 8 أبيات للكتلة كي لا تنقسم بين الصفحات في منتصف بيت.

قبل الاستخراج: علامة صفحة مطبوعة في آخر سطر (PageVxxPyyy) يليها سطر فقرة جديدة «# »
تعني في الغالب أن الفقرة انقطعت بحدّ الصفحة، فتُنقل العلامة إلى سطر مستقل كي يصلها المستخرج
إن لم تنتهِ بعلامة وقف.

الاستخدام: python3 scripts/prepare_muqaddima.py <openiti-file-cut-before-book-2> <out.json>
"""
import json, re, sys

def clean(p):
    p = re.sub(r"\s*\[\d+\]", "", p)
    p = re.sub(r"\s*\b\d{1,3}:\s*\d{1,3}(?:\s*-\s*\d{1,3})?\b\.?", "", p)
    p = re.sub(r"\(\d+\)", "", p)
    p = re.sub(r"[ \t]+", " ", p).strip()
    return re.sub(r" ([،.؛:!؟»])", r"\1", p)

VERSE = re.compile(r"^(.{3,120}?)\s*\.\.\.\s*(.{3,120})$")

def group(paras, size=8):
    out, block = [], []
    def flush():
        while block:
            chunk = block[:size]; del block[:size]
            out.append("\n".join(f"{a}\n{b}" for a, b in chunk))
    for p in paras:
        m = VERSE.match(p)
        if m and "..." not in m.group(2):
            block.append((m.group(1).strip(), m.group(2).strip()))
        else:
            flush(); out.append(p)
    flush()
    return out

sys.path.insert(0, __import__("os").path.dirname(__file__))
from openiti_shamela_extract import extract
lines = open(sys.argv[1], encoding="utf-8").read().split("\n")
for k in range(len(lines) - 1):
    m = re.search(r"\s*(PageV\d+P\d+)\s*$", lines[k])
    if (m and lines[k + 1].startswith("# ") and not lines[k].startswith("#" * 3)
            and "..." not in lines[k] and "..." not in lines[k + 1]):
        lines[k] = lines[k][: m.start()] + "\n# " + m.group(1)
secs = extract("\n".join(lines))
for s in secs:
    s["title"] = clean(s["title"]).strip("() ")
    s["paras"] = group([q for q in (clean(p) for p in s["paras"]) if q])
json.dump(secs, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
n = sum(p.count("\n") // 2 + 1 for s in secs for p in s["paras"] if "\n" in p)
print(len(secs), "قسماً،", sum(len(p) for s in secs for p in s["paras"]), "حرفاً، أبيات≈", n)
