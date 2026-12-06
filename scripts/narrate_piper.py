#!/usr/bin/env python3
"""
يولّد إلقاءً صوتياً حقيقياً لكل صفحة باستخدام محرك Piper المحلي (بلا إنترنت)،
مع توقيت دقيق لكل كلمة مأخوذ مباشرة من النموذج (phoneme alignments)،
فيتزامن تظليل النص مع الصوت دون أداة محاذاة خارجية.

- النص المعروض لا يُمسّ. الإلقاء يستخدم:
  * narration.pronunciations (ضبط نطق الأسماء والكلمات المشكلة)
  * editorialNotes (تصويب أخطاء النسخ صوتياً فقط)
- يُقرأ كل مقطع (حتى علامة الترقيم) على حدة، ثم تُضاف وقفات بحسب الترقيم.

المتطلبات:
  pip install "piper-tts[alignment]"   (يتضمن onnx)
  ffmpeg
  نموذج الصوت: ar_JO-kareem-medium.onnx + .onnx.json

الاستخدام:
  python3 scripts/narrate_piper.py <book-slug> --model path/to/ar_JO-kareem-medium.onnx [--pages 01,02] [--rate 1.12]
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
BOOKS = ROOT / "content" / "books"
PUBLIC = ROOT / "public"

PUNCT_TRAIL = "،,.:؛;؟?!»\"'()«"
PAUSES = {".": 0.75, "؟": 0.75, "?": 0.75, "!": 0.75, "؛": 0.5, ";": 0.5, ":": 0.45, "،": 0.28, ",": 0.28}
LEAD_IN = 0.6
TAIL = 1.2
PREFIXES = ("", "و", "ف", "ب", "ل", "ك", "وب", "ول", "فل", "فب", "وك")
DIAC = re.compile(r"[ً-ْٰـ]")


def strip_diac(s):
    return DIAC.sub("", s)


def tokenize(text):
    return [(m.start(), m.end()) for m in re.finditer(r"\S+", text)]


def spoken_tokens(text, tokens, page):
    """يعيد لكل كلمة معروضة نصّها المنطوق (قد يكون أكثر من كلمة أو فارغاً)."""
    words = [text[a:b] for a, b in tokens]
    voc = page.get("narration", {}).get("vocalized")
    if voc and len(voc) == len(words):
        return list(voc)
    spoken = list(words)

    # 1) تصويبات النسخ (قد تمتد على أكثر من كلمة)
    for note in page.get("editorialNotes", []):
        orig = note["original"].split()
        sugg = note["suggested"]
        n = len(orig)
        for i in range(len(words) - n + 1):
            core = [w.strip(PUNCT_TRAIL) for w in words[i:i + n]]
            if core == orig:
                trail = words[i + n - 1][len(words[i + n - 1].rstrip(PUNCT_TRAIL)):]
                lead = words[i][: len(words[i]) - len(words[i].lstrip(PUNCT_TRAIL))]
                sw = sugg.split()
                if len(sw) == n:
                    # نفس عدد الكلمات: كلمة مقابل كلمة ليبقى التظليل دقيقاً
                    for j in range(n):
                        w = words[i + j]
                        spoken[i + j] = w[: len(w) - len(w.lstrip(PUNCT_TRAIL))] + sw[j] + w[len(w.rstrip(PUNCT_TRAIL)):]
                else:
                    spoken[i] = lead + sugg + trail
                    for j in range(i + 1, i + n):
                        spoken[j] = ""

    # 2) ضبط النطق
    prons = sorted(page.get("narration", {}).get("pronunciations", []), key=lambda p: -len(p["word"]))
    for i, w in enumerate(spoken):
        if not w:
            continue
        lead = w[: len(w) - len(w.lstrip(PUNCT_TRAIL))]
        trail = w[len(w.rstrip(PUNCT_TRAIL)):]
        core = w[len(lead): len(w) - len(trail)] if trail else w[len(lead):]
        bare = strip_diac(core)
        for p in prons:
            target = strip_diac(p["word"])
            for pre in PREFIXES:
                if bare == pre + target:
                    core = pre + p["spoken"]
                    break
            else:
                continue
            break
        spoken[i] = lead + core + trail
    return spoken


def clause_groups(words):
    """تقسيم الكلمات إلى مقاطع تنتهي بعلامة ترقيم."""
    groups, cur = [], []
    for i, w in enumerate(words):
        cur.append(i)
        last = w.rstrip("»\"')")[-1:] if w else ""
        if last in PAUSES:
            groups.append((cur, last))
            cur = []
    if cur:
        groups.append((cur, "."))
    return groups


def synth_clause(voice, text, cfg):
    """يعيد (صوت int16، [(بداية، نهاية) لكل كلمة منطوقة بالعيّنات] أو None)."""
    audio, spans = [], []
    offset = 0
    ok = True
    for ch in voice.synthesize(text, cfg, include_alignments=True):
        arr = ch.audio_int16_array
        audio.append(arr)
        al = ch.phoneme_alignments
        if not al:
            ok = False
        else:
            t = offset
            word_start = None
            for a in al:
                n = int(a.num_samples)
                ph = a.phoneme
                if ph == " ":
                    if word_start is not None:
                        spans.append((word_start, t))
                        word_start = None
                elif ph in ("^", "$", "_") or ph in PAUSES or ph in ",.:;!?":
                    pass
                else:
                    if word_start is None:
                        word_start = t
                t += n
            if word_start is not None:
                spans.append((word_start, t))
        offset += len(arr)
    return np.concatenate(audio) if audio else np.zeros(0, np.int16), (spans if ok else None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--model", required=True)
    ap.add_argument("--pages", default="")
    ap.add_argument("--rate", type=float, default=1.12, help="length_scale: أكبر = أبطأ")
    ap.add_argument("--vocalize", action="store_true",
                    help="يكتب narration.vocalized (نص مشكول للإلقاء، كلمة مقابل كلمة) للمراجعة اليدوية ثم يتوقف")
    ap.add_argument("--pitch", type=float, default=0.95, help="معامل خفض طبقة الصوت (1 = بلا تغيير)")
    args = ap.parse_args()

    book_dir = BOOKS / args.slug
    book = json.loads((book_dir / "book.json").read_text("utf8"))
    pages = args.pages.split(",") if args.pages else book["pages"]
    voice = PiperVoice.load(args.model, include_alignments=True)
    sr = voice.config.sample_rate
    cfg = SynthesisConfig(length_scale=args.rate, noise_scale=0.6, noise_w_scale=0.7)

    for pid in pages:
        pfile = book_dir / "pages" / f"{pid}.json"
        page = json.loads(pfile.read_text("utf8"))
        text = page["text"]
        tokens = tokenize(text)
        words = [text[a:b] for a, b in tokens]
        spoken = spoken_tokens(text, tokens, page)
        if args.vocalize:
            from piper_tts.tashkeel import TashkeelDiacritizer
            tk = TashkeelDiacritizer()
            voc = []
            for idxs, _ in clause_groups(words):
                for i in idxs:
                    parts = spoken[i].split()
                    voc.append(" ".join(tk(w) if not DIAC.search(w) else w for w in parts))
            # التشكيل كلمةً كلمة أضعف من تشكيل الجملة؛ نجرب الجملة كاملة ونقبلها إن حافظت على عدد الكلمات
            out = []
            for idxs, _ in clause_groups(words):
                sp = [spoken[i] for i in idxs]
                joined = tk(" ".join(w for w in sp if w))
                flat = joined.split()
                if len(flat) == sum(len(w.split()) for w in sp):
                    k = 0
                    for w in sp:
                        n = len(w.split())
                        out.append(" ".join(flat[k:k + n]))
                        k += n
                else:
                    out.extend(voc[len(out):len(out) + len(idxs)])
            page.setdefault("narration", {})["vocalized"] = out
            pfile.write_text(json.dumps(page, ensure_ascii=False, indent=2) + "\n", "utf8")
            print(f"✓ {pid}: شُكّل {len(out)} كلمة", flush=True)
            continue

        pcm = [np.zeros(int(LEAD_IN * sr), np.int16)]
        pos = len(pcm[0])
        times = [None] * len(tokens)
        exact = fallback = 0
        for idxs, punct in clause_groups(words):
            parts = [(i, spoken[i].split()) for i in idxs]
            clause_text = " ".join(" ".join(p) for _, p in parts if p)
            n_spoken = sum(len(p) for _, p in parts)
            audio, spans = synth_clause(voice, clause_text, cfg)
            if spans is not None and len(spans) == n_spoken:
                exact += 1
                k = 0
                for i, p in parts:
                    if p:
                        s, e = spans[k][0], spans[k + len(p) - 1][1]
                        times[i] = [(pos + s) / sr, (pos + e) / sr]
                        k += len(p)
            else:
                fallback += 1
                # توزيع تناسبي داخل المقطع بحسب عدد الحروف
                lens = [max(1, len(strip_diac("".join(p)))) for _, p in parts]
                tot = sum(lens)
                dur = len(audio)
                t = 0
                for (i, p), L in zip(parts, lens):
                    span = dur * L / tot
                    times[i] = [(pos + t) / sr, (pos + t + span * 0.92) / sr]
                    t += span
            # الكلمات المدمجة في تصويب (نص منطوق فارغ) تأخذ زمن الكلمة السابقة
            for i, p in parts:
                if not p and i > 0 and times[i - 1]:
                    times[i] = list(times[i - 1])
            pcm.append(audio)
            pos += len(audio)
            gap = np.zeros(int(PAUSES.get(punct, 0.4) * sr), np.int16)
            pcm.append(gap)
            pos += len(gap)
        pcm.append(np.zeros(int(TAIL * sr), np.int16))
        full = np.concatenate(pcm)
        duration = len(full) / sr

        out = PUBLIC / "books" / args.slug / "audio" / f"{pid}.mp3"
        with tempfile.TemporaryDirectory() as td:
            wav = Path(td) / "a.wav"
            with wave.open(str(wav), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(sr)
                w.writeframes(full.tobytes())
            af = []
            if args.pitch != 1:
                af.append(f"asetrate={sr}*{args.pitch},aresample={sr},atempo={1/args.pitch:.5f}")
            af.append("highpass=f=60,loudnorm=I=-18:TP=-1.5:LRA=11")
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", ",".join(af),
                 "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "64k", str(out)],
                check=True,
            )
        dur = float(subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)],
            capture_output=True, text=True, check=True).stdout.strip())

        page["audio"] = {"src": f"/books/{args.slug}/audio/{pid}.mp3", "duration": round(dur, 2), "status": "draft"}
        page["timing"] = {
            "source": "tts",
            "granularity": "word",
            "words": [[a, b, round(t[0], 3), round(t[1], 3)] for (a, b), t in zip(tokens, times)],
        }
        pfile.write_text(json.dumps(page, ensure_ascii=False, indent=2) + "\n", "utf8")
        print(f"✓ {pid}: {len(tokens)} كلمة، {dur:.1f} ث، مقاطع دقيقة {exact}/{exact + fallback}", flush=True)


if __name__ == "__main__":
    sys.exit(main())
