#!/usr/bin/env python3
"""
يجهّز أقسام «طوق الحمامة» المستخرجة من نسخة الشاملة في OpenITI (openiti_shamela_extract.py)
قبل تقسيمها إلى صفحات بـ extend_books.py.

ما يفعله (ولا يغيّر شيئاً من كلام ابن حزم):
  - يحذف أرقام حواشي المحقق «(1)» و«( 2 )»، ووسوم البحور التي أضافها المحقق «[من الطويل]»،
    وإحالات المحقق إلى كتب أخرى مثل «(الصلة: 146)».
  - يعيد علامتي الآيات القرآنية: «) نص الآية ((السورة: 12)» → «﴿نص الآية﴾ [السورة: 12]».
  - يفصل الشعر عن النثر: علامة الشطر في المدوّنة «%~%» تصير سطراً جديداً، وكل بيت في سطرين
    (الصدر ثم العجز)، والأبيات فقرة مستقلة. حدود الأبيات داخل السطر الواحد في المصدر غير محددة،
    فتُقدَّر بطول الشطر وحرف الروي (القافية) المشترك.
  - يحذف ملحقَي المحقق (PARATEXT) ويدمج عنوانَي «صدر الرسالة» و«أبواب الرسالة» في باب واحد.

الاستخدام: python3 scripts/prepare_tawq_hamama.py <sections.json> <out.json> scripts/extend/tawq-al-hamama.verses.txt

خريطة الأبيات (verses.txt): سطر لكل قصيدة/مقطوعة في ويكي مصدر، وأبياتها مفصولة بـ«;»، ولكل بيت
أول كلمة في الصدر وآخر كلمة في العجز بعد حذف التشكيل وتوحيد الألف والياء والتاء المربوطة.
"""
import json, re, sys

TASHKEEL = re.compile(r"[ً-ْٰـ]")
PUNCT = re.compile(r"[^ء-ي]")


def norm_end(word):
    w = PUNCT.sub("", TASHKEEL.sub("", word))
    w = w.replace("ة", "ه").replace("ى", "ا").replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    return w


def rhyme_key(word):
    """آخر حرف من الكلمة (بعد حذف التشكيل والترقيم): القافية تتكرر في نهاية كل بيت."""
    w = norm_end(word)
    return w[-1:] if w else ""


def clean_editor(p):
    # آيات: ") نص ((السورة: آية)"
    p = re.sub(r"\)\s*([^()]{2,400}?)\s*\(\(\s*([^()]*?:[^()]*?)\)", lambda m: f"﴿{m.group(1).strip()}﴾ [{m.group(2).strip()}]", p)
    p = re.sub(r"\((\s*[ء-ي ]+:\s*[\d٠-٩ ،,-]+)\)", lambda m: f"[{m.group(1).strip()}]" if not re.match(r"\s*الصلة", m.group(1)) else "", p)
    p = re.sub(r"\s*\[(?:من )?(?:مشطور |مجزوء |مخلع )?(?:الطويل|البسيط|الوافر|المتقارب|السريع|الخفيف|الكامل|المنسرح|المجتث|الهزج|الرمل|المديد|الرجز|المضارع|المقتضب|المتدارك)(?: المجزوء)?\]\s*", " ", p)
    p = re.sub(r"\s*\(\s*\d+\s*\)", "", p)
    p = p.replace("شطر ثاني", " ")  # عنصر نائب من المدوّنة في موضع شطر ناقص، ليس من النص
    p = re.sub(r"[ \t]+", " ", p).strip()
    return re.sub(r" ([،.؛:!؟])", r"\1", p)


def words_split(chunk, target, rhyme=None):
    """يقسم نصاً (عجز بيت + صدر البيت التالي) عند حدّ كلمة؛ يفضّل نهاية بحرف الروي وطولاً قريباً من target."""
    ws = chunk.split()
    best, best_score = 1, None
    acc = 0
    for k in range(1, len(ws)):
        acc += len(ws[k - 1]) + (1 if k > 1 else 0)
        rest = len(chunk) - acc - 1
        score = abs(acc - target) + 0.6 * abs(rest - target)
        if not 0.6 * target <= acc <= 1.6 * target:
            score += 1000
        if rhyme and rhyme_key(ws[k - 1]) == rhyme:
            score -= target * 0.35
        if best_score is None or score < best_score:
            best, best_score = k, score
    return " ".join(ws[:best]), " ".join(ws[best:])


def tail_by_len(text, target):
    """آخر جزء من نص بطول قريب من target عند حدّ كلمة (صدر البيت الأول بعد نثر)."""
    # بعد نقطتين أو «شعراً» إن قرُب الطول
    for m in reversed(list(re.finditer(r"[:؛]\s+", text))):
        tail = text[m.end():]
        if 0.55 * target <= len(tail) <= 1.6 * target:
            return text[:m.end()].rstrip(), tail
        break
    if len(text) <= 1.45 * target:
        return "", text
    ws = text.split()
    best, bs = len(ws) - 1, None
    acc = 0
    for k in range(len(ws) - 1, 0, -1):
        acc += len(ws[k]) + 1
        if bs is None or abs(acc - target) < bs:
            best, bs = k, abs(acc - target)
    return " ".join(ws[:best]), " ".join(ws[best:])


def head_by_len(text, target, rhyme):
    """أول جزء من نص (عجز البيت الأخير قبل عودة النثر)."""
    if len(text) <= 1.45 * target:
        return text, ""
    ws = text.split()
    best, bs, acc = 1, None, 0
    for k in range(1, len(ws) + 1):
        acc += len(ws[k - 1]) + (1 if k > 1 else 0)
        if acc > 1.8 * target:
            break
        score = abs(acc - target) - (target * 0.4 if rhyme and rhyme_key(ws[k - 1]) == rhyme else 0)
        if re.search(r"[.؟!]$", ws[k - 1]):
            score -= target * 0.2
        if bs is None or score < bs:
            best, bs = k, score
    return " ".join(ws[:best]), " ".join(ws[best:])


def N(w):
    w = TASHKEEL.sub("", w)
    w = re.sub("[أإآٱ]", "ا", w).replace("ى", "ي").replace("ة", "ه")
    return PUNCT.sub("", w)


def core(w):
    w = re.sub(r"^(وال|فال|بال|كال|لل|ال|و|ف)", "", w) if len(w) > 4 else w
    return re.sub(r"(ه|ا)$", "", w) if len(w) > 3 else w


def same(a, b):
    if not a or not b:
        return False
    if a == b or (len(a) > 2 and len(b) > 2 and core(a) == core(b)):
        return True
    if len(a) >= 4 and len(b) >= 4 and (a in b or b in a):
        return True
    if abs(len(a) - len(b)) > 1 or min(len(a), len(b)) < 4:
        return False
    # مسافة تحرير واحدة
    if len(a) == len(b):
        diff = [i for i, (x, y) in enumerate(zip(a, b)) if x != y]
        return len(diff) <= 1 or (len(diff) == 2 and diff[1] == diff[0] + 1 and a[diff[0]] == b[diff[1]] and a[diff[1]] == b[diff[0]])
    if len(a) > len(b):
        a, b = b, a
    return any(b[:i] + b[i + 1:] == a for i in range(len(b)))


class VerseMap:
    """خريطة الأبيات من ويكي مصدر: لكل بيت أول كلمة في صدره وآخر كلمة في عجزه، وحدود القصائد."""

    def __init__(self, path):
        self.v = []  # (sadrFirst, ajzLast, poemIndex)
        for pi, line in enumerate(open(path, encoding="utf-8").read().strip().split("\n")):
            for x in line.split(";"):
                a, b = x.split(" ")
                self.v.append((a, b, pi))
        self.k = 0
        self.stats = {"mapped": 0, "fallback": 0}

    def window(self):
        cur = self.v[self.k][2] if self.k < len(self.v) else 10**9
        ahead = [k for k in range(self.k, len(self.v)) if self.v[k][2] <= cur + 20]
        return ahead + list(range(max(0, self.k - 6), self.k))

    def find_ajz(self, words, L, sad):
        """موضع نهاية العجز (عدد الكلمات) في words. يُطابَق البيت بأول كلمة من صدره (sad) وآخر كلمة من عجزه."""
        first = N(sad.split()[0]) if sad.split() else ""
        lim = 2.2 * L if L else 999
        def hit(k):
            target = self.v[k][1]
            c = [i + 1 for i, w in enumerate(words) if same(N(w), target) and (0.5 * L if L else 0) <= len(" ".join(words[: i + 1])) <= lim]
            if not c:
                return None
            # الأقرب إلى طول الصدر (لا أول ظهور للكلمة، فقد تتكرر داخل العجز)
            return min(c, key=lambda e: abs(len(" ".join(words[:e])) - L)) if L else c[0]
        for k in self.window():
            if same(first, self.v[k][0]):
                c = hit(k)
                if c:
                    self.k = k
                    return c
        if self.k < len(self.v):  # البيت المتوقَّع تالياً (صدره في المصدر بلفظ مختلف قليلاً)
            return hit(self.k)
        return None

    def find_sadr_start(self, words, L, nxt_words):
        """موضع بداية صدر البيت التالي في words (الصدر في آخر الجزء)، مع إعادة المزامنة:
        يُقبل البيت k إذا وُجدت أول كلمة من صدره في words وآخر كلمة من عجزه في nxt_words."""
        for k in self.window():
            sf, al, _ = self.v[k]
            cands = [i for i, w in enumerate(words) if same(N(w), sf)]
            cands = [i for i in cands if len(" ".join(words[i:])) <= 75]
            if not cands or not any(same(N(w), al) for w in nxt_words[:14]):
                continue
            self.k = k
            if L:
                return min(cands, key=lambda i: abs(len(" ".join(words[i:])) - L))
            good = [i for i in cands if len(" ".join(words[i:])) >= 12]
            return (good or cands)[-1]
        return None


VMAP = None


def format_verse(p):
    """يعيد قائمة فقرات: نثر، أبيات (سطر لكل شطر)، نثر. حدود الأبيات من خريطة ويكي مصدر."""
    parts = [x.strip() for x in p.split("%~%")]
    n = len(parts) - 1
    if n == 0:
        return [p]
    vm = VMAP
    out, verses = [], []
    # تقدير احتياطي (حين لا يوجد البيت في الخريطة): طول الشطر الوسيط وحرف الروي الأكثر تكراراً
    mids = parts[1:-1]
    Lmed = sorted(len(x) for x in mids)[len(mids) // 2] / 2 if mids else None
    rhyme = None
    if Lmed:
        votes = {}
        for x in mids:
            ws_, acc = x.split(), 0
            for kk in range(1, len(ws_)):
                acc += len(ws_[kk - 1]) + 1
                if 0.7 * Lmed <= acc <= 1.3 * Lmed:
                    r = rhyme_key(ws_[kk - 1])
                    votes[r] = votes.get(r, 0) + 1
        rhyme = max(votes, key=votes.get) if votes else None

    def close():
        nonlocal verses
        if verses:
            out.append("\n".join(f"{s}\n{a}" for s, a in verses))
            verses = []

    # الصدر الأول
    w0 = parts[0].split()
    i = vm.find_sadr_start(w0, None, parts[1].split())
    if i is None:
        pre, sad = tail_by_len(parts[0], 34)
        vm.stats["fallback"] += 1
    else:
        pre, sad = " ".join(w0[:i]), " ".join(w0[i:])
    if pre:
        out.append(pre)
    for j in range(1, n + 1):
        x = parts[j]
        ws = x.split()
        L = len(sad) or 30
        c = vm.find_ajz(ws, L, sad)
        if c is None:
            vm.stats["fallback"] += 1
            Lf = Lmed or L
            if j < n:
                a, nxt = words_split(x, Lf, rhyme)
                verses.append((sad, a))
                sad = nxt
                continue
            a, post = head_by_len(x, Lf, rhyme)
            verses.append((sad, a))
            close()
            if post:
                out.append(post)
            break
        vm.stats["mapped"] += 1
        a, rest = " ".join(ws[:c]), ws[c:]
        verses.append((sad, a))
        cur_poem = vm.v[vm.k][2]
        vm.k += 1
        if j == n:
            close()
            if rest:
                out.append(" ".join(rest))
            break
        nxt_poem = vm.v[vm.k][2] if vm.k < len(vm.v) else -1
        if nxt_poem == cur_poem and rest and same(N(rest[0]), vm.v[vm.k][0]):
            sad = " ".join(rest)
            continue
        # قصيدة جديدة أو نثر بين الأبيات
        i = vm.find_sadr_start(rest, L, parts[j + 1].split())
        if i is None:
            if nxt_poem == cur_poem:
                sad = " ".join(rest)
                continue
            mid, sad = tail_by_len(" ".join(rest), L)
            vm.stats["fallback"] += 1
        else:
            mid, sad = " ".join(rest[:i]), " ".join(rest[i:])
        close()
        if mid:
            out.append(mid)
    return out


def main(src, dst, vmap):
    global VMAP
    VMAP = VerseMap(vmap)
    secs = json.load(open(src, encoding="utf-8"))
    secs = [s for s in secs if not s["title"].startswith("PARATEXT")]
    out = []
    for s in secs:
        title = re.sub(r"^[-\s\d()]*", "", s["title"]).strip("[] ").strip()
        title = re.sub(r"^-?\s*\d+\s*-\s*", "", title)
        paras = []
        for p in s["paras"]:
            for q in format_verse(clean_editor(p)):
                q = q.strip()
                if q:
                    paras.append(q)
        out.append({"title": title, "paras": paras})
    # 0: عنوان الباب الأول بلا نص، 1: صدر الرسالة، 2: أبواب الرسالة (تتمّة الباب الأول)
    print("الأبيات:", VMAP.stats, "موضع الخريطة", VMAP.k, "من", len(VMAP.v), file=sys.stderr)
    json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for i, s in enumerate(out):
        print(i, s["title"], len(s["paras"]), sum(len(p) for p in s["paras"]))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
