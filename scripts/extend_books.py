#!/usr/bin/env python3
"""
يُكمل كتاباً إلى نصّه الكامل انطلاقاً من أقسام مستخرجة (openiti_extract.py أو openiti_shamela_extract.py)
وملف إعداد في scripts/extend/<slug>.json، مع الإبقاء على الصفحات الموجودة كما هي (نصّها وإلقاؤها وصورها).

ما يفعله:
  - يرتّب أقسام الكتاب بحسب ترتيب المصدر، ويتخطّى ما في "skip" (مع ذكر السبب في book.json).
  - "continue": الصفحات الموجودة تغطّي بداية قسم حتى عبارة seam.after، ويُكمَل الباقي بعدها.
  - "match": كل قسم له صفحات موجودة بنفس الفصل (chapter) تُستعمل صفحاته كما هي.
  - يقسّم بقية النص إلى صفحات بحجم مقارب (target/max حرفاً) عند حدود الفقرات، ثم الجمل إن طالت الفقرة.
    النص يُنقل حرفياً: لا يُحذف ولا يُضاف حرف (يُتحقق من ذلك في النهاية).
  - يكتب الصفحات بأرقام ثلاثية (001…) ويحذف ملفات الصفحات القديمة بعد نقلها، ويحدّث book.json.
  - لكل صفحة جديدة مشهد من "scenes" (المرساة anchor = أول نص يبدأ عنده المشهد داخل القسم).

الاستخدام: python3 scripts/extend_books.py <slug> <sections.json>
بعده: node scripts/generate-extended-assets.mjs <slug>
"""
import glob, json, os, re, sys, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
SENT = re.compile(r"(?<=[.؟!؛:»])\s+")

def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)

def dump(p, d):
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")

def paginate(paras, target, mx):
    """يقسّم قائمة فقرات إلى صفحات (كل صفحة قائمة فقرات)."""
    if sum(len(p) for p in paras) <= mx:  # القسم القصير يبقى في صفحة واحدة
        return ["\n\n".join(paras)]
    units = []  # (text, joiner_before) — joiner "\n\n" بين الفقرات و" " بين أجزاء الفقرة الواحدة
    for p in paras:
        if len(p) <= mx:
            units.append((p, "\n\n"))
            continue
        parts, cur = [], ""
        for s in SENT.split(p):
            if cur and len(cur) + 1 + len(s) > target:
                parts.append(cur); cur = s
            else:
                cur = f"{cur} {s}" if cur else s
        if cur:
            parts.append(cur)
        for k, part in enumerate(parts):
            units.append((part, "\n\n" if k == 0 else " "))
    pages, cur, size = [], [], 0
    for text, j in units:
        if cur and size + len(text) > target and not (size < target * 0.45 and size + len(text) <= mx) and size >= target * 0.25:
            pages.append(cur); cur, size = [], 0
        cur.append((text, j)); size += len(text)
    if cur:
        if pages and size < target * 0.4:
            both = pages.pop() + cur
            total = sum(len(t) for t, _ in both)
            if total <= mx * 1.1 or len(both) < 2:
                pages.append(both)
            else:  # إعادة توزيع آخر صفحتين بالتساوي تقريباً
                acc, cut, best = 0, 1, None
                for k in range(1, len(both)):
                    acc += len(both[k - 1][0])
                    if best is None or abs(acc - total / 2) < best:
                        best, cut = abs(acc - total / 2), k
                pages.extend([both[:cut], both[cut:]])
        else:
            pages.append(cur)
    out = []
    for pg in pages:
        s = pg[0][0]
        for text, j in pg[1:]:
            s += j + text
        out.append(s)
    return out

def motion(i):
    opts = [({"scale": 1.04, "x": 1, "y": 0}, {"scale": 1.12, "x": -1, "y": -1}, "50% 45%"),
            ({"scale": 1.10, "x": -1, "y": 1}, {"scale": 1.03, "x": 1, "y": 0}, "45% 50%"),
            ({"scale": 1.03, "x": 0, "y": 1}, {"scale": 1.11, "x": 0, "y": -1}, "50% 40%"),
            ({"scale": 1.06, "x": 1, "y": 1}, {"scale": 1.13, "x": -1, "y": 0}, "55% 45%")]
    a, b, o = opts[i % len(opts)]
    return {"from": a, "to": b, "origin": o}

def main(slug, sections_path):
    cfg = load(os.path.join(ROOT, "scripts", "extend", f"{slug}.json"))
    secs = load(sections_path)
    # عنوان قسم هو في الحقيقة جملة من النص (مثل خاتمة رسالة)، ودمج قسم في الذي قبله
    for k in cfg.get("titleAsText", []):
        sec = secs[int(k)]
        if sec["paras"] and re.fullmatch(r"[.،؛:!؟]+", sec["paras"][0]):
            sec["paras"][0] = sec["title"] + sec["paras"][0]
        else:
            sec["paras"].insert(0, sec["title"])
    for k, into in cfg.get("mergeInto", {}).items():
        secs[into]["paras"].extend(secs[int(k)]["paras"])
        secs[int(k)]["paras"] = []
    book_dir = os.path.join(ROOT, "content", "books", slug)
    book = load(os.path.join(book_dir, "book.json"))
    old_files = sorted(glob.glob(os.path.join(book_dir, "pages", "*.json")))
    old = {os.path.basename(f)[:-5]: load(f) for f in old_files}
    old_order = [i for i in book.get("pages", []) if i in old] + sorted(i for i in old if i not in book.get("pages", []))
    target, mx = cfg["target"], cfg["max"]
    scenes = cfg["scenes"]  # {sectionIndex: [{anchor?, title, kind, mood, description, prompt}]}
    skip = {int(k) for k in cfg.get("skip", {})}
    used_old = set()
    out = []  # (page dict | None, text, section, sceneDef)

    def chapter_of(i):
        return cfg.get("chapterTitles", {}).get(str(i), secs[i]["title"])

    for i, sec in enumerate(secs):
        if i in skip or i < cfg.get("from", 0) or not sec["paras"]:
            continue
        paras = list(sec["paras"])
        for _ in range(cfg.get("dropFirst", {}).get(str(i), 0)):
            paras.pop(0)
        full = "\n\n".join(paras)
        chap = chapter_of(i)
        sc = scenes.get(str(i), [])
        reuse_ids = []
        seam = cfg.get("seam")
        if cfg["mode"] == "continue" and seam and seam["section"] == i:
            reuse_ids = list(old_order)
        elif cfg["mode"] == "match":
            names = cfg.get("existingChapter", {}).get(str(i), [chap])
            reuse_ids = [pid for pid in old_order
                         if re.sub(r"\s*\(تتمّة\)$", "", old[pid].get("chapter", "")) in names]
        rest_paras = paras
        if reuse_ids:
            used_old.update(reuse_ids)
            for pid in reuse_ids:
                out.append((old[pid], old[pid]["text"], i, None))
            if cfg["mode"] == "continue":
                k = full.index(seam["after"]) + len(seam["after"])
                rest = full[k:].lstrip()
                rest_paras = [p for p in rest.split("\n\n") if p.strip()]
            else:
                rest_paras = []
        pages = paginate(rest_paras, target, mx) if rest_paras else []
        # موضع كل صفحة داخل القسم لاختيار مشهدها
        pos = 0
        first_seen = {}
        for n, text in enumerate(pages):
            start = full.find(text[:60], pos)
            if start < 0:
                start = pos
            end = start + len(text)
            pos = start + 1
            chosen, chosen_k = None, 0
            for d in sc:
                a = d.get("anchor")
                at = 0 if not a else full.find(a)
                if a and at < 0:
                    sys.exit(f"✗ المرساة غير موجودة في القسم {i}: {a}")
                if at < start + 0.4 * len(text):
                    chosen = d
            span = cfg.get("anchorSpan")
            if span and chosen is not None and chosen.get("anchor") and sc and not sc[0].get("anchor"):
                first = first_seen.setdefault(id(chosen), n)
                if n - first >= span:  # الحكاية المضمّنة انتهت غالباً: عودة إلى مشهد الباب
                    chosen = sc[0]
            if chosen is None:
                chosen = {"title": chap, "kind": cfg.get("defaultKind", "study"), "mood": "", "description": chap, "prompt": ""}
            out.append((None, text, i, chosen))

    missing = [pid for pid in old_order if pid not in used_old]
    if missing:
        sys.exit(f"✗ صفحات موجودة لم تُطابَق بأي قسم: {missing}")

    # ترقيم وكتابة
    width = 3
    seen_title = {}
    new_ids = []
    for f in old_files:
        os.remove(f)
    for n, (page, text, i, sd) in enumerate(out, start=1):
        pid = str(n).zfill(width)
        new_ids.append(pid)
        if page is not None:
            page = dict(page)
            page["number"] = n
            dump(os.path.join(book_dir, "pages", f"{pid}.json"), page)
            continue
        key = (i, sd["title"])
        seen_title[key] = seen_title.get(key, 0) + 1
        k = seen_title[key]
        title = sd["title"] if k == 1 else f"{sd['title']} ({str(k).translate(AR)})"
        page = {
            "schemaVersion": 1,
            "book": slug,
            "number": n,
            "chapter": chapter_of(i),
            "text": text,
            "scene": {"title": title, "description": sd["description"], "characters": sd.get("characters", []),
                      "setting": sd["kind"], "mood": sd.get("mood", "")},
            "image": {"src": f"/books/{slug}/images/{pid}.svg", "alt": sd["description"], "status": "placeholder",
                      "prompt": sd.get("prompt", ""), "motion": motion(n)},
            "narration": {"pronunciations": []},
            "editorialNotes": [],
        }
        if sd.get("moods"):
            page["moods"] = sd["moods"]
        dump(os.path.join(book_dir, "pages", f"{pid}.json"), page)

    # تحقّق من الأمانة: كل نص الأقسام المعتمدة موجود في الصفحات كما هو (بعد توحيد المسافات)
    norm = lambda s: re.sub(r"\s+", " ", s).strip()
    pages_new = norm(" ".join(t for p, t, _, _ in out if p is None))
    src_new = []
    for i, sec in enumerate(secs):
        if i in skip or i < cfg.get("from", 0) or not sec["paras"]:
            continue
        paras = list(sec["paras"])
        for _ in range(cfg.get("dropFirst", {}).get(str(i), 0)):
            paras.pop(0)
        full = "\n\n".join(paras)
        if cfg["mode"] == "continue" and cfg.get("seam", {}).get("section") == i:
            full = full[full.index(cfg["seam"]["after"]) + len(cfg["seam"]["after"]):]
        elif cfg["mode"] == "match" and any(out_i == i and p is not None for p, _, out_i, _ in out):
            continue
        src_new.append(full)
    if norm(" ".join(src_new)) != pages_new:
        sys.exit("✗ النص في الصفحات الجديدة لا يطابق المصدر حرفياً")

    book["pages"] = new_ids
    book["pageCount"] = len(new_ids)
    for k, v in cfg.get("book", {}).items():
        if isinstance(v, dict) and isinstance(book.get(k), dict):
            book[k].update(v)
        else:
            book[k] = v
    dump(os.path.join(book_dir, "book.json"), book)
    total = sum(len(t) for _, t, _, _ in out)
    new_count = sum(1 for p, *_ in out if p is None)
    print(f"✓ {slug}: {len(out)} صفحة ({new_count} جديدة)، {total:,} حرفاً، "
          f"sha256(المصدر الجديد)={hashlib.sha256(norm(' '.join(src_new)).encode()).hexdigest()[:16]}…")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
