#!/usr/bin/env python3
"""
يجهّز أقسام كتب الدفعة الأولى من «مؤلفات الفلاسفة والعلماء والرواة» (ديسمبر 2026) قبل تقسيمها إلى صفحات
بـ extend_books.py. المصدر: ملفات OpenITI مستخرجة بـ openiti_extract.py (هنداوي) أو openiti_shamela_extract.py (الشاملة).

ما يفعله (ولا يغيّر شيئاً من كلام المؤلف إلا ما في DROP/CUT، وكلها مذكورة في fidelityNote بكل كتاب):
  - يحذف أرقام حواشي المحقق «1» و(1) في نسخ الشاملة.
  - يزيل أرقام صفحات الطبعة الورقية في نسخ هنداوي (prepare_hindawi_pagebreaks) ويصل الجملة المقطوعة.
  - الشعر: «صدر %~% عجز» يصير سطرين، والأبيات المتتالية فقرة واحدة (سطر لكل شطر)، كما في «طوق الحمامة».
  - المسرحيات: اسم المتكلّم في سطر وحده («ياجو:») يُوصل بكلامه في فقرة واحدة.
  - DROP: فقرات تُحذف كاملة (لفظ مكشوف أو ما يمسّ العقيدة)، CUT: عبارة تُحذف من داخل فقرة.

الاستخدام: python3 scripts/prepare_classics_wave1.py <slug> <sections.json> <out.json>
"""
import json, re, sys, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prepare_hindawi_pagebreaks import clean as hindawi_pagebreaks  # noqa: E402

HINDAWI = {"majdulin", "al-fadila", "al-shair", "fi-sabil-al-taj", "hamlet-mutran", "macbeth-mutran"}
PLAYS = {"hamlet-mutran", "macbeth-mutran"}

# (رقم القسم في المصدر، بداية الفقرة أو جزء منها يميّزها) — تُحذف الفقرة كاملة
DROP = {
    "al-bukhala": [
        (0, "أن أكتب لك علة"),         # مسألة «نفي الغيرة» وبذل الزوجة في سياق مقالات الفرق
        (25, "وربما فعلت ذلك المرأة بفرجها"),
        (89, "وزادك أير الكلب"),
    ],
}
# (رقم القسم، العبارة المحذوفة بنصّها)
CUT = {
    "al-bukhala": [
        (25, " وقرن أيره،"),
    ],
    "al-fadila": [
        (17, "، أو كأنهما إلهان من آلهة الحقول التي تعيش بينها وترعاها"),
    ],
}

FOOTNOTE = re.compile(r"\s*(?:«\s*\d+\s*»|\(\s*\d+\s*\))(?=[\s،.؛:!؟»\"]|$)")
SPEAKER = re.compile(r"^[^\s:]{1,3}(?:\s[^\s:]{1,20}){0,3}:$|^[^:]{1,30}:$")


def verses(paras):
    out, buf = [], []
    for p in paras:
        if "%~%" in p and len(p) < 260:
            buf.append("\n".join(x.strip() for x in p.split("%~%")))
            continue
        if buf:
            out.append("\n".join(buf)); buf = []
        out.append(p.replace(" %~% ", " ").replace("%~%", " "))
    if buf:
        out.append("\n".join(buf))
    return out


def speakers(paras):
    out, pending = [], None
    for p in paras:
        if SPEAKER.match(p.strip()) and len(p) <= 32:
            if pending:  # متكلّم بلا كلام (نادر): يبقى وحده
                out.append(pending)
            pending = p.strip()
            continue
        if pending:
            out.append(f"{pending} {p}"); pending = None
        else:
            out.append(p)
    if pending:
        out.append(pending)
    return out


def split_numbered(secs):
    """«ماجدولين» في نسخة هنداوي: عنوان كل فصل «(12) المكاشفة» ملتصق بآخر الفقرة التي قبله؛ يُفصل فصلاً مستقلاً."""
    out = []
    for sec in secs:
        cur = {"title": sec["title"], "paras": []}
        for p in sec["paras"]:
            m = re.search(r"\s*\((\d{1,3})\)\s*([^.،؛!؟()]{2,40})$", p)
            if m:
                head = p[: m.start()].strip()
                if head:
                    cur["paras"].append(head)
                out.append(cur)
                cur = {"title": m.group(2).strip(), "paras": []}
            else:
                cur["paras"].append(p)
        out.append(cur)
    return [s for s in out if s["paras"] or s is out[0]]


def group_small(secs, min_len=1400):
    """أقسام قصيرة متتالية (نوادر «البخلاء»، ورسائل «ماجدولين») تُجمع في قسم واحد حتى لا تصير كل نادرة صفحة من سطرين:
    عنوان القسم الأول يبقى عنوان الفصل، وعناوين التالية تُدرج سطراً مستقلاً قبل نصّها."""
    out = []
    for sec in secs:
        if not sec["paras"]:
            out.append(sec)
            continue
        size = lambda x: sum(len(p) for p in x["paras"])
        if out and out[-1]["paras"] and size(out[-1]) < min_len:
            out[-1]["paras"].append(sec["title"])
            out[-1]["paras"].extend(sec["paras"])
        else:
            out.append({"title": sec["title"], "paras": list(sec["paras"])})
    return out


GROUP = {"al-bukhala", "majdulin"}
# قصيدة في نسخة هنداوي شطراً في كل فقرة: (رقم القسم، أول فقرة من القصيدة) — تُجمع أبياتها سطراً لكل شطر
POEMS = {"al-fadila": [(32, 1)]}


def main(slug, src, dst):
    secs = json.load(open(src, encoding="utf-8"))
    if slug in HINDAWI:
        secs = hindawi_pagebreaks(secs)
    if slug == "majdulin":
        secs = split_numbered(secs)
    used = set()
    for i, sec in enumerate(secs):
        paras = sec["paras"]
        if slug not in HINDAWI:
            paras = [FOOTNOTE.sub("", p).strip() for p in paras]
        for k, (si, key) in enumerate(DROP.get(slug, [])):
            if si == i:
                n0 = len(paras)
                paras = [p for p in paras if key not in p]
                if len(paras) != n0 - 1:
                    sys.exit(f"✗ DROP {slug} {si} «{key}»: {n0 - len(paras)} فقرة")
                used.add(("d", k))
        for k, (si, frag) in enumerate(CUT.get(slug, [])):
            if si == i:
                hits = [j for j, p in enumerate(paras) if frag in p]
                if len(hits) != 1:
                    sys.exit(f"✗ CUT {slug} {si} «{frag}»: {len(hits)}")
                paras[hits[0]] = paras[hits[0]].replace(frag, "", 1)
                used.add(("c", k))
        for si, start in POEMS.get(slug, []):
            if si == i:
                paras = paras[:start] + ["\n".join(paras[start:])]
        paras = verses(paras)
        if slug in PLAYS:
            paras = speakers(paras)
        sec["paras"] = [re.sub(r"[ \t]+", " ", p).strip() for p in paras if p.strip()]
    for sec in secs:
        sec["title"] = sec["title"].rstrip(":： ").strip()
    if slug in GROUP:
        secs = group_small(secs)
    missing = [("d", k) for k in range(len(DROP.get(slug, [])))] + [("c", k) for k in range(len(CUT.get(slug, [])))]
    missing = [m for m in missing if m not in used]
    if missing:
        sys.exit(f"✗ لم يُطبَّق: {missing}")
    json.dump(secs, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for i, s in enumerate(secs):
        print(i, s["title"], len(s["paras"]), sum(len(p) for p in s["paras"]))


if __name__ == "__main__":
    main(*sys.argv[1:4])
