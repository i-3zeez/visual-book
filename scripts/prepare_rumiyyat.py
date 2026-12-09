#!/usr/bin/env python3
"""
يبني صفحات «من روميّات أبي فراس» من ديوانه (نسخة ShamAY في مدوّنة OpenITI):
كل قصيدة تبدأ بسطر «# البحر : …» وأبياتها «# صدر %~% عجز».
التنظيف: حذف أرقام الصفحات (PageV..P...) وعلامات المخطوط (msNN)، و' ' ← «»، وحذف المسافة قبل الترقيم.
التصحيحات والحذف موثّقة في fidelityNote في book.json.

الاستخدام: python3 scripts/prepare_rumiyyat.py <diwan-file>
"""
import json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "rumiyyat-abi-firas"
AR = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
# (أول الصدر، عنوان، [مشاهد: (من بيت، عنوان، وصف، prompt، moods، setting)])
POEMS = [
    ("أراك عصي الدمع", "أراك عصيّ الدمع", [
        (1, "عصيّ الدمع", "فارس عربي أسير يجلس ليلاً عند نافذة حصن بيزنطي على البحر، يكتم دمعه وينظر إلى النجوم.", "A captive Arab knight-poet sitting at night by the window of a Byzantine fortress over the sea, holding back tears", ["exile", "pride"], "night"),
        (21, "فلا تنكريني", "ابنة عمّ الفارس تقف بعيداً في حيّ عربي، والفارس يتذكّر مواقفه في الحرب.", "Memory of an Arab encampment at dusk, a veiled young woman standing at a tent, a knight on horseback in the distance", ["love", "pride"], "desert"),
        (35, "أسرت وما صحبي بعزل", "معركة على الحدود: فرسان عرب يحيط بهم جيش الروم، وفارس يقاتل حتى انكسر رمحه.", "A frontier battle, Arab horsemen surrounded by Byzantine cavalry, a knight fighting with a broken lance, no gore", ["pride"], "mountain"),
        (46, "وفي الليلة الظلماء يُفتقد البدر", "بدر مكتمل يطلع فوق حلب البعيدة وقلعتها.", "A full moon rising over distant Aleppo and its citadel", ["pride", "nostalgia"], "moon"),
    ]),
    ("لأيكمم أذكر", "لأيّكم أذكر", [
        (1, "ففي حلب عُدّتي", "حلب وقلعتها في ضوء الصباح، وأطفال صغار عند باب دار.", "Aleppo and its citadel in morning light, little children at the door of a house", ["nostalgia", "tenderness"], "city"),
    ]),
    ("مصابي جليل", "مصابي جليل والعزاء جميل", [
        (1, "مصابي جليل", "أسير جريح في زنزانة حجرية تطلّ نافذتها على نجوم الليل.", "A wounded captive in a stone cell, a small window onto the night stars", ["patience", "loss"], "night"),
        (13, "يا أمّتا", "أمّ عربية تنتظر عند باب دارها في حلب، وتنظر إلى الطريق.", "An Arab mother waiting at the door of her house in Aleppo, looking down the road", ["tenderness", "patience"], "dusk"),
    ]),
    ("أقول وقد ناحت بقربي حمامة", "أقول وقد ناحت بقربي حمامة", [
        (1, "أيا جارتا", "حمامة تنوح على غصن عالٍ قرب نافذة سجن، والأسير يحادثها.", "A dove cooing on a high branch near a prison window, the captive speaking to it", ["exile", "sorrow"], "garden"),
    ]),
    ("ولله عندي في الإسار", "ولله عندي في الإسار", [
        (1, "مواهب في الإسار", "الأسير مكرّماً في قاعة بيزنطية، يُقدَّم له الطعام والكتب.", "The captive treated with honour in a Byzantine hall, offered food and books", ["pride", "patience"], "palace"),
    ]),
]
DROP = {"ولا خير في دفع الردى بمذلة"}  # يعرّض بصحابي؛ موثّق في fidelityNote
FIX = [("ولا بات يثنيني عن الكرم ", "ولا بات يثنيني عن الكرم الفقر "), ("است من أهلها", "لست من أهلها"), ("أوالردى", "أو الردى")]
PER_PAGE = 10

def clean(s):
    s = re.sub(r"\s*PageV\d+P\d+\s*", " ", s)
    s = re.sub(r"\s*\bms\d+\b\s*", " ", s)
    s = re.sub(r"'\s*([^']+?)\s*'", r"«\1»", s)
    s = re.sub(r"\s+([،؛:!؟,])", r"\1", s)
    return re.sub(r"\s+", " ", s).strip()

def main(src_path):
    src = open(src_path, encoding="utf-8").read().split("#META#Header#End#", 1)[1]
    poems, cur = [], None
    for ln in src.split("\n"):
        s = ln.strip()
        if s.startswith("# البحر :"):
            cur = []; poems.append(cur); continue
        if s.startswith("# ") and "%~%" in s and cur is not None:
            cur.append(s[2:])
        elif s.startswith("#") and cur is not None:
            cur = None
    book_dir = os.path.join(ROOT, "content", "books", SLUG)
    pages_dir = os.path.join(book_dir, "pages")
    for f in os.listdir(pages_dir):
        os.remove(os.path.join(pages_dir, f))
    n = 0; ids = []
    for first, title, scenes in POEMS:
        verses = next(p for p in poems if p and p[0].startswith(first))
        bayts = []
        for v in verses:
            if any(d in v for d in DROP):
                continue
            for a, b in FIX:
                v = v.replace(a, b)
            sadr, ajuz = [clean(x) for x in v.split("%~%")]
            bayts.append(f"{sadr}\n{ajuz}")
        starts = list(range(0, len(bayts), PER_PAGE))
        if len(starts) > 1 and len(bayts) - starts[-1] < 5:
            starts.pop()  # بقية قصيرة تُضمّ إلى الصفحة السابقة
        for k, start in enumerate(starts):
            end = starts[k + 1] if k + 1 < len(starts) else len(bayts)
            chunk = bayts[start:end]
            n += 1; pid = f"{n:02d}"; ids.append(pid)
            sc = [s for s in scenes if s[0] - 1 <= start + 3][-1]
            lo, hi = start + 1, start + len(chunk)
            chap = title if len(bayts) <= PER_PAGE else f"{title} (الأبيات {lo}–{hi})".translate(AR)
            page = {"schemaVersion": 1, "book": SLUG, "number": n, "chapter": chap, "form": "verse",
                    "text": "\n\n".join(chunk),
                    "scene": {"title": sc[1], "description": sc[2], "characters": [], "setting": sc[5], "mood": ""},
                    "image": {"src": f"/books/{SLUG}/images/{pid}.svg", "alt": sc[2], "status": "placeholder", "prompt": sc[3],
                              "motion": {"from": {"scale": 1.1, "x": -1, "y": 1}, "to": {"scale": 1.03, "x": 1, "y": 0}, "origin": "45% 50%"}},
                    "narration": {"pronunciations": []}, "editorialNotes": [], "moods": sc[4]}
            with open(os.path.join(pages_dir, f"{pid}.json"), "w", encoding="utf-8") as f:
                json.dump(page, f, ensure_ascii=False, indent=2); f.write("\n")
    bp = os.path.join(book_dir, "book.json")
    book = json.load(open(bp, encoding="utf-8"))
    book["pages"] = ids; book["pageCount"] = len(ids)
    with open(bp, "w", encoding="utf-8") as f:
        json.dump(book, f, ensure_ascii=False, indent=2); f.write("\n")
    print(f"✓ {SLUG}: {len(ids)} صفحة")

if __name__ == "__main__":
    main(sys.argv[1])
