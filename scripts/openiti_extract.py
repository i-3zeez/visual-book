#!/usr/bin/env python3
"""
يستخرج أقسام كتاب من ملف نصّي بصيغة OpenITI mARkdown (مثل طبعات هنداوي في مدوّنة OpenITI)
إلى JSON: [{"title": ..., "paras": [...]}, ...]
التنظيف يقتصر على: وصل أسطر الفقرة (~~)، وحذف علامات الصفحات (ms01…) وعلامة الاتجاه U+200F،
وإزالة المسافة قبل علامات الترقيم الناتجة عن حذف تلك العلامات. لا يُغيَّر أي حرف من النص.

الاستخدام: python3 scripts/openiti_extract.py <openiti-file> <out.json>
"""
import json, re, sys

def extract(src: str):
    body = src.split("#META#Header#End#", 1)[1]
    paras, cur = [], None
    for line in body.split("\n"):
        if line.startswith("# "):
            if cur is not None:
                paras.append(cur)
            cur = line[2:]
        elif line.startswith("~~") and cur is not None:
            cur += " " + line[2:]
        elif cur is not None:
            paras.append(cur)
            cur = None
    if cur is not None:
        paras.append(cur)

    def clean(p):
        p = re.sub(r"\s*\bms\d+\b\s*", " ", p).replace("‏", "")
        p = re.sub(r"[ \t]+", " ", p).strip()
        return re.sub(r" ([،.؛:!؟])", r"\1", p)

    secs = []
    for p in paras:
        if p.startswith("| "):
            secs.append({"title": clean(p[2:]), "paras": []})
        elif secs:
            secs[-1]["paras"].append(clean(p))
    return secs

if __name__ == "__main__":
    secs = extract(open(sys.argv[1], encoding="utf-8").read())
    json.dump(secs, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for i, s in enumerate(secs):
        print(i, s["title"], len(s["paras"]))
