#!/usr/bin/env python3
"""
يستخرج أبواب كتاب من ملف OpenITI mARkdown مصدره «المكتبة الشاملة» (Shamela) إلى JSON:
[{"title": ..., "paras": [...]}, ...]

يختلف عن openiti_extract.py (طبعات هنداوي) في أن الشاملة تقطع الفقرة عند كل صفحة مطبوعة
(سطر "# PageVxxPyyy")، فتُوصل الفقرة المقطوعة بما بعدها إن لم تنتهِ بعلامة وقف.
التنظيف يقتصر على: وصل أسطر الفقرة (~~)، وحذف علامات الصفحات (PageV…، ms…) وعلامة الاتجاه U+200F،
وإزالة المسافة قبل علامات الترقيم الناتجة عن حذف تلك العلامات. لا يُغيَّر أي حرف من النص.

الاستخدام: python3 scripts/openiti_shamela_extract.py <openiti-file> <out.json>
"""
import json, re, sys

END = tuple(".؟!:»\"”)")

def clean(p):
    p = re.sub(r"\bPageV\d+P\d+\b", " ", p)
    p = re.sub(r"\s*\bms\d+\b\s*", " ", p).replace("‏", "")
    p = re.sub(r"[ \t]+", " ", p).strip()
    return re.sub(r" ([،.؛:!؟])", r"\1", p)

def extract(src: str):
    body = src.split("#META#Header#End#", 1)[1]
    items, cur, page_break = [], None, False  # items: ("h", title) | ("p", text, joined_after_break)
    def flush():
        nonlocal cur
        if cur is not None:
            items.append(["p", cur[0], cur[1]])
            cur = None
    for line in body.split("\n"):
        if line.startswith("### |"):
            flush(); items.append(["h", line.lstrip("#").strip().lstrip("|").strip()]); page_break = False
        elif re.match(r"^# PageV\d+P\d+\s*$", line):
            flush(); page_break = True
        elif line.startswith("# "):
            flush(); cur = [line[2:], page_break]; page_break = False
        elif line.startswith("~~") and cur is not None:
            cur[0] += " " + line[2:]
        else:
            flush()
    flush()
    secs = []
    for it in items:
        if it[0] == "h":
            secs.append({"title": clean(it[1]), "paras": []})
            continue
        text = clean(it[1])
        if not secs or not text:
            continue
        paras = secs[-1]["paras"]
        # فقرة قطعها حدّ الصفحة المطبوعة، أو بقية علامة ترقيم يتيمة
        if paras and ((it[2] and not paras[-1].endswith(END)) or re.fullmatch(r"[.،؛:!؟]+", text)):
            paras[-1] = paras[-1] + ("" if re.match(r"^[.،؛:!؟]", text) else " ") + text
        else:
            paras.append(text)
    return secs

if __name__ == "__main__":
    secs = extract(open(sys.argv[1], encoding="utf-8").read())
    json.dump(secs, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for i, s in enumerate(secs):
        print(i, s["title"], len(s["paras"]), sum(len(p) for p in s["paras"]))
