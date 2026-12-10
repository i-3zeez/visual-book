#!/usr/bin/env python3
"""
يجهّز أقسام كتب الدفعتين الأولى والثانية من «مؤلفات الفلاسفة والعلماء والرواة» (ديسمبر 2026) قبل تقسيمها إلى صفحات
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

HINDAWI = {"majdulin", "al-fadila", "al-shair", "fi-sabil-al-taj", "hamlet-mutran", "macbeth-mutran",
           "al-sid-mutran", "rasail-al-ahzan"}
PLAYS = {"hamlet-mutran", "macbeth-mutran", "al-sid-mutran"}
# مسرحية شعرية في نسخة هنداوي شطراً في كل فقرة («مجنون ليلى» لشوقي): verse_play()
VERSE_PLAYS = {"majnun-layla"}

# (رقم القسم في المصدر، بداية الفقرة أو جزء منها يميّزها) — تُحذف الفقرة كاملة
DROP = {
    "al-bukhala": [
        (0, "أن أكتب لك علة"),         # مسألة «نفي الغيرة» وبذل الزوجة في سياق مقالات الفرق
        (25, "وربما فعلت ذلك المرأة بفرجها"),
        (89, "وزادك أير الكلب"),
    ],
    "majnun-layla": [
        (6, "وننسى ما جناه الأنبياء"),    # الجن يشكون الأنبياء
    ],
    "rasail-al-ahzan": [
        (9, "ألا تعرف تينة الإنجيل"),     # حكاية «تينة الإنجيل» وتأويلها (أربع فقرات)
        (9, "هذه لعمري هي المعجزة"),
        (9, "اعلمي أن فيلسوفا يونانيا"),
        (9, "فهوى بعدها من لعنة الله"),
        (10, "حسناء صورها الهوى في صورة"),  # بيت «كادت تعيد عبادة الأصنام» (شطران)
        (10, "كادت تعيد عبادة الأصنام"),
    ],
}
# (رقم القسم، العبارة المحذوفة بنصّها)
CUT = {
    "al-bukhala": [
        (25, " وقرن أيره،"),
    ],
    "majnun-layla": [
        (6, "\nأجل لقد قبلتها\nمن رأسها إلى القدم"),
        (6, "\nمنى النفس ليلى قربي فاك من فمي\nكما لف منقاريهما غردان\nنذق قبلة لا يعرف البؤس بعدها\nولا السقم روحانا ولا الجسدان\nفكل نعيم في الحياة وغبطة\nعلى شفتينا حين يلتقيان\nويخفق صدرانا خفوقا كأنما\nمع القلب قلب في الجوانح ثان"),
    ],
    "rasail-al-ahzan": [
        (6, "إن إله المصارعة ينبض قلبه الآن... "),
        (9, "فهل أنت مسيح جديد؟ "),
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


def verse_play(paras):
    """اسم المتكلّم («ليلى:» أو «عبلة (هامسة إلى سعد):») يبدأ فقرة، وتليه أشطاره سطراً لكل شطر حتى المتكلّم التالي.
    الإرشاد المسرحي الطويل الذي يقوم وحده بين قوسين فقرةٌ مستقلة، والقصير يبقى سطراً في كلام المتكلّم. أرقام صفحات الطبعة (سطر رقمي، أو رقم يسبق الإرشاد) تُحذف."""
    out, cur = [], None
    for p in paras:
        p = re.sub(r"^\d{1,3}\s+(?=\()", "", p.strip())
        if not p or re.fullmatch(r"\d{1,3}", p):
            continue
        if p.endswith(":") and len(p) <= 70:
            if cur:
                out.append("\n".join(cur))
            cur = [p]
        elif p.startswith("(") and p.endswith(")") and (cur is None or len(p) > 60):
            if cur:
                out.append("\n".join(cur)); cur = None
            out.append(p)
        elif cur is None:
            out.append(p)
        else:
            cur.append(p)
    if cur:
        out.append("\n".join(cur))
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
# تصويب أخطاء إملائية في النسخة الرقمية (همزات) وأشطار ملتصقة: (الخطأ، الصواب) — يجب أن يقع كلٌّ مرة على الأقل
FIX = {
    "majnun-layla": [("إبن ذريح", "ابن ذريح"), ("ولو ان المتجني", "ولو أن المتجني"),
                     ("قيس:\nمجنون ليلى.\nليلى", "قيس:\nمجنون ليلى.\nليلى."), ("فتيات من بني عامر.\nرجال، قوافل، حداة، صبية، فتيات", "فتيات من بني عامر.\nرجال، قوافل، حداة، صبية، فتيات.")],
    "al-sid-mutran": [("إلا انه المعتدي", "إلا أنه المعتدي")],
    "rasail-al-ahzan": [("وكنت اتكلم", "وكنت أتكلم"),
                        ("هز صقالها من ثغرها؛ من منبع النور الذي", "هز صقالها\nمن ثغرها؛ من منبع النور الذي")],
}
# قصائد في نسخة هنداوي شطراً في كل فقرة داخل النثر: الفقرات القصيرة المتتالية تُجمع قصيدةً (سطر لكل شطر)، و«•••» فاصل مقاطع
HEMI = {"rasail-al-ahzan"}
# أقسام يُعاد ترتيب أسطرها يدوياً لاضطرابها في المصدر (الأشطار نفسها بلا تغيير)
SECFIX = {"rasail-al-ahzan": {5: ["يا رياض الغزال في سرجك الفيـ\nـنان يهفو بنا النحول غصونا\nما الذي يجعل المحب سعيدا\nغير من غادر المحب حزينا\nليتني في ثراك نبع ويأتي\nيتراءى الغزال في النبع حينا\nليتني في رباك ظل ظليل\nليلوذ الغزال بي ويلينا",
                                   "بعد ما كنت يا غزال وكنا\nما الذي تحسب الهوى أن يكونا؟"]}}


def hemistichs(paras, max_len=48):
    out, buf = [], []
    def flush():
        if buf:
            out.append("\n".join(buf)); buf.clear()
    for p in paras:
        sep = p.endswith("•••")
        core = p[:-3].strip() if sep else p.strip()
        if core and all(len(x) <= max_len for x in core.split("\n")) and not core.endswith((".", ":")):
            buf.append(core)
            if sep:
                flush()
        else:
            flush()
            out.append(p)
    flush()
    return out
# قصيدة في نسخة هنداوي شطراً في كل فقرة: (رقم القسم، أول فقرة من القصيدة) — تُجمع أبياتها سطراً لكل شطر
POEMS = {"al-fadila": [(32, 1)]}


def main(slug, src, dst):
    secs = json.load(open(src, encoding="utf-8"))
    if slug in HINDAWI:
        secs = hindawi_pagebreaks(secs)
    if slug in VERSE_PLAYS:
        secs = [{"title": x["title"], "paras": verse_play(x["paras"])} for x in secs]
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
        for k, (old, new) in enumerate(FIX.get(slug, [])):
            if any(old in p for p in paras):
                paras = [p.replace(old, new) for p in paras]
                used.add(("f", k))
        if slug in VERSE_PLAYS and sec["title"] == "تمهيد":  # زمن الرواية ومكانها وأشخاصها: سطر لكل شخص
            paras = [p.replace(":\n", ": ") for p in paras]
        if i in SECFIX.get(slug, {}):
            paras = SECFIX[slug][i]
        paras = verses(paras)
        if slug in HEMI:
            paras = hemistichs(paras)
        if slug in PLAYS:
            paras = speakers(paras)
        sec["paras"] = [re.sub(r"[ \t]+", " ", p).strip() for p in paras if p.strip()]
    for sec in secs:
        sec["title"] = re.sub(r"(?<=[^\d\s])\d{1,2}$", "", sec["title"]).rstrip(":： ").strip()
    if slug in GROUP:
        secs = group_small(secs)
    missing = [("d", k) for k in range(len(DROP.get(slug, [])))] + [("c", k) for k in range(len(CUT.get(slug, [])))]
    missing += [("f", k) for k in range(len(FIX.get(slug, [])))]
    missing = [m for m in missing if m not in used]
    if missing:
        sys.exit(f"✗ لم يُطبَّق: {missing}")
    json.dump(secs, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for i, s in enumerate(secs):
        print(i, s["title"], len(s["paras"]), sum(len(p) for p in s["paras"]))


if __name__ == "__main__":
    main(*sys.argv[1:4])
