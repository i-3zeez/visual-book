#!/usr/bin/env python3
"""
يجهّز أبواباً مختارة من «المستطرف في كل فن مستظرف» للأبشيهي (ت 850هـ) من نسخة الشاملة في OpenITI
(0850ShihabDinIbshihi.Mustatraf.Shamela0023802-ara1) للتصفيح بـ extend_books.py.

الاختيار: أبواب الأدب والأخلاق والبلاغة والأخبار (انظر CHAPTERS). تُركت أبواب العبادات والعقائد،
وأبواب الكهانة والجان والمعادن وخواصها، والغناء والقيان والخمر، والعشق والنساء، والمزاح والنوادر،
والحيوان (لكثرة «الخواص» والوصفات فيه)، والعبيد والإماء. ويُذكر ذلك في ملاحظة الأمانة.

كل باب = قسم واحد؛ عناوين الفصول داخله تبقى فقرات من النص (لا يُحذف حرف من كلام المؤلف).
التنظيف: أرقام المحقق «5» في أول الفقرات، وأرقام الحواشي [1]، وأرقام الآيات بعد مقاطع القرآن، وعرض الأبيات (المفصولة بـ«...»)
صدراً وعجزاً في سطرين.

الاستخدام: python3 scripts/prepare_mustatraf.py <openiti-file> <out.json>
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from openiti_shamela_extract import extract

# (رقم الباب، أول نص في عنوانه) بترتيب المصدر
CHAPTERS = [
    ("الثاني", "الباب الثاني في العقل والذكاء"),
    ("الرابع", "الباب الرابع في العلم والأدب"),
    ("الخامس", "الباب الخامس في الآداب والحكم"),
    ("السابع", "الباب السابع في البيان والبلاغة"),
    ("الثامن", "الباب الثامن في الأجوبة المسكتة"),
    ("الثالث والعشرون", "الباب الثالث والعشرون في محاسن الأخلاق"),
    ("الرابع والعشرون", "الباب الرابع والعشرون في حسن المعاشرة"),
    ("الثالث والثلاثون", "الباب الثالث والثلاثون في الجود والسخاء"),
    ("الرابع والثلاثون", "الباب الرابع والثلاثون في البخل والشح"),
    ("السادس والثلاثون", "الباب السادس والثلاثون في العفو والحلم"),
    ("السابع والثلاثون", "الباب السابع والثلاثون في الوفاء بالوعد"),
    ("الحادي والأربعون", "الباب الحادي والأربعون في ذكر أسماء الشجعان"),
    ("الخمسون", "الباب الخمسون فيما جاء في الأسفار"),
    ("السادس والستون", "الباب السادس والستون في ذكر عجائب الأرض"),
]
HEAD = re.compile(r"^(?:# |### \| ?)\[?(?:ال)?باب (?:ال\S+)(?: (?:و|ال)\S+){0,2} (?:في|فى|فيما)")

def clean(p):
    p = re.sub(r"^«\d+»\s*", "", p)
    p = re.sub(r"\s*«\d+»\s*", " ", p)
    p = re.sub(r"\s*\[\d+\]", "", p)
    # أرقام الآيات التي أضافها المحقق بعد مقاطع القرآن (مثل «علم البيان 4»)
    p = re.sub(r"(?<=[\u0600-\u06FF]) \d{1,3}(?![\d])", "", p)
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

src = open(sys.argv[1], encoding="utf-8").read()
header, body = src.split("#META#Header#End#", 1)
lines = body.split("\n")
starts = [k for k, l in enumerate(lines) if HEAD.match(l)]
secs = []
for num, title_start in CHAPTERS:
    k = next(k for k in starts if title_start in lines[k])
    end = next((s for s in starts if s > k), len(lines))
    title_line = lines[k]
    chunk = lines[k + 1:end]
    # عنوان مصطنع يُلحق به ما قبل أول عنوان فصلي (ولا يدخل النص)
    sub = extract(header + "#META#Header#End#\n### | @@\n" + "\n".join(chunk))
    paras = []
    for s in sub:
        if s["title"] and s["title"] != "@@":
            paras.append(clean(s["title"]).strip("() :"))
        paras.extend(s["paras"])
    merged = []
    for q in (clean(p) for p in paras):
        if not q:
            continue
        # علامة وقف انفصلت عن آخر آية بعد حذف رقمها: تعود إلى الفقرة السابقة
        m = re.match(r"^([.،؛:!؟»]+)\s*", q)
        if merged and m:
            merged[-1] += m.group(1)
            q = q[m.end():]
        if q:
            merged.append(q)
    paras = group(merged)
    title = re.sub(r"^(?:#+ ?\|? ?)", "", title_line).strip()
    title = clean(re.sub(r"\bms\d+\b", "", title))
    secs.append({"title": title, "paras": paras})
json.dump(secs, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for s in secs:
    print(f"{sum(len(p) for p in s['paras']):>7,}  {s['title'][:70]}")
print(len(secs), "باباً،", f"{sum(len(p) for s in secs for p in s['paras']):,}", "حرفاً")
