#!/usr/bin/env python3
"""
يزيل أرقام صفحات الطبعة الورقية التي تظهر فقرات مستقلة («1»، «2»…) في بعض نسخ هنداوي بمدوّنة OpenITI
(مثل «المساكين» للرافعي و«الأدب الكبير» لابن المقفع)، ويصل ما قطعته من الجمل:
إن لم تنتهِ الفقرة السابقة بعلامة وقف (. ! ؟ : » …) وُصلت بالتالية بمسافة، وإلا بقيتا فقرتين.
لا يُغيَّر أي حرف آخر من النص.

الاستخدام: python3 scripts/prepare_hindawi_pagebreaks.py <sections.json> <out.json>
"""
import json, re, sys

END = re.compile(r"[.!؟?:»…\"]\s*$")

def clean(secs):
    out = []
    for sec in secs:
        paras, join_next = [], False
        for p in sec["paras"]:
            if re.fullmatch(r"\d{1,3}", p.strip()):
                join_next = bool(paras) and not END.search(paras[-1])
                continue
            if join_next and paras:
                paras[-1] = paras[-1] + " " + p
            else:
                paras.append(p)
            join_next = False
        out.append({"title": sec["title"], "paras": paras})
    return out

if __name__ == "__main__":
    secs = json.load(open(sys.argv[1], encoding="utf-8"))
    json.dump(clean(secs), open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
