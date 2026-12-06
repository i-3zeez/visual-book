#!/usr/bin/env python3
"""
يولّد الإلقاء الصوتي لكل صفحة بصوت من مكتبة ElevenLabs، مع توقيت دقيق لكل كلمة
من محاذاة الحروف التي تُرجعها ElevenLabs (with-timestamps).

- النص المنطوق: narration.vocalized في كل صفحة (مشكول ومراجَع يدوياً). النص المعروض لا يُمسّ.
- المفتاح يُقرأ من متغير البيئة ELEVENLABS_API_KEY ولا يُحفظ في أي ملف.

الاستخدام:
  ELEVENLABS_API_KEY=... python3 scripts/narrate_elevenlabs.py <book-slug> --voice-name "الفيلسوف" [--pages 01,02]
  ELEVENLABS_API_KEY=... python3 scripts/narrate_elevenlabs.py <book-slug> --list-voices
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOKS = ROOT / "content" / "books"
PUBLIC = ROOT / "public"
API = "https://api.elevenlabs.io"
SR = 44100
LEAD_IN = 0.6
TAIL = 1.2
PUNCT = "،,.:؛;؟?!»\"'()«"
# وقفات بعد نهاية الجملة (الفاصلة تُترك لأداء الصوت داخل الجملة)
SENT_PAUSE = {".": 0.85, "؟": 0.85, "?": 0.85, "!": 0.85, "؛": 0.6, ";": 0.6, ":": 0.55}


CACHE = Path(os.environ.get("ELEVENLABS_CACHE", "/tmp/elevenlabs-cache"))


def cached_tts(key, voice_id, body):
    """يحفظ كل استجابة محلياً حتى لا يُعاد احتساب الحروف عند إعادة التشغيل."""
    import hashlib
    h = hashlib.sha256(json.dumps([voice_id, body], ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    f = CACHE / f"{h}.json"
    if f.exists():
        return json.loads(f.read_text())
    res = api("POST", f"/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128", key, body)
    CACHE.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(res))
    return res


def silence(sec):
    return b"\x00\x00" * int(sec * SR)


def decode_mp3(data):
    return subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "-", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                          input=data, capture_output=True, check=True).stdout


def api(method, path, key, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method,
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:500]
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(5 * (attempt + 1))
                continue
            sys.exit(f"ElevenLabs {e.code}: {msg}")


def find_voice(key, name):
    voices = api("GET", "/v2/voices?page_size=100&search=" + urllib.parse.quote(name), key).get("voices", [])
    if not voices:
        voices = api("GET", "/v1/voices", key).get("voices", [])
    exact = [v for v in voices if v["name"].strip() == name.strip()]
    loose = [v for v in voices if name.strip() in v["name"]]
    hit = exact or loose
    if not hit:
        sys.exit("لم أجد الصوت. الأصوات المتاحة: " + "، ".join(v["name"] for v in voices))
    return hit[0]


def main():
    import urllib.parse  # noqa: F401
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--voice-name", default="الفيلسوف")
    ap.add_argument("--voice-id")
    ap.add_argument("--model", default="eleven_v3")
    ap.add_argument("--pages", default="")
    ap.add_argument("--stability", type=float, default=0.75)
    ap.add_argument("--similarity", type=float, default=0.8)
    ap.add_argument("--style", type=float, default=0.0)
    ap.add_argument("--speed", type=float, default=0.85)
    ap.add_argument("--list-voices", action="store_true")
    args = ap.parse_args()

    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        sys.exit("ELEVENLABS_API_KEY غير موجود")
    if args.list_voices:
        for v in api("GET", "/v1/voices", key)["voices"]:
            print(v["voice_id"], v["category"], v["name"])
        return

    voice_id = args.voice_id
    if not voice_id:
        v = find_voice(key, args.voice_name)
        voice_id = v["voice_id"]
        print(f"الصوت: {v['name']} ({voice_id})", flush=True)

    book_dir = BOOKS / args.slug
    book = json.loads((book_dir / "book.json").read_text("utf8"))
    pages = args.pages.split(",") if args.pages else book["pages"]
    for pid in pages:
        pfile = book_dir / "pages" / f"{pid}.json"
        page = json.loads(pfile.read_text("utf8"))
        text = page["text"]
        tokens = [(m.start(), m.end()) for m in re.finditer(r"\S+", text)]
        voc = page.get("narration", {}).get("vocalized")
        if not voc or len(voc) != len(tokens):
            sys.exit(f"{pid}: narration.vocalized مفقود أو لا يطابق عدد الكلمات")

        # تقسيم الإلقاء إلى جمل عند علامات الوقف، وتوليد كل جملة على حدة
        # مع وقفة صامتة مدروسة بعدها، ليُقرأ النص قراءةَ كتاب متأنية.
        sents, cur = [], []
        for i, w in enumerate(voc):
            cur.append(i)
            last = w.rstrip("»\"')")[-1:] if w else ""
            if last in SENT_PAUSE:
                sents.append((cur, SENT_PAUSE[last]))
                cur = []
        if cur:
            sents.append((cur, 0.6))
        sent_texts = [" ".join(voc[i] for i in idxs if voc[i]) for idxs, _ in sents]

        pcm = [silence(LEAD_IN)]
        t0 = LEAD_IN
        times = [None] * len(tokens)
        chars_used = 0
        for k, ((idxs, pause), speech) in enumerate(zip(sents, sent_texts)):
            if not speech:
                continue
            chars_used += len(speech)
            body = {
                "text": speech,
                "model_id": args.model,
                "language_code": "ar",
                "previous_text": " ".join(sent_texts[max(0, k - 2):k]) or None,
                "next_text": " ".join(sent_texts[k + 1:k + 2]) or None,
                "voice_settings": {"stability": args.stability, "similarity_boost": args.similarity,
                                   "style": args.style, "use_speaker_boost": True, "speed": args.speed},
            }
            if args.model == "eleven_v3":
                # v3: لا يدعم السياق المجاور ولا السرعة؛ الثبات من 0 أو 0.5 أو 1
                body.pop("previous_text", None)
                body.pop("next_text", None)
                body["voice_settings"] = {"stability": 0.5, "similarity_boost": args.similarity}
            body = {a: b for a, b in body.items() if b is not None}
            res = cached_tts(key, voice_id, body)
            audio = decode_mp3(base64.b64decode(res["audio_base64"]))
            al = res.get("alignment") or res.get("normalized_alignment")
            chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
            if "".join(chars) == speech:
                mapping = list(range(len(speech)))
            else:
                mapping, j = [], 0
                for ch in speech:
                    while j < len(chars) and chars[j] != ch:
                        j += 1
                    mapping.append(min(j, len(chars) - 1))
                    j += 1
            pos = 0
            for i in idxs:
                w = voc[i]
                if not w:
                    continue
                s_, e_ = pos, pos + len(w)
                pos = e_ + 1
                ce = e_
                while ce > s_ + 1 and speech[ce - 1] in PUNCT:
                    ce -= 1
                times[i] = [t0 + st[mapping[s_]], t0 + en[mapping[ce - 1]]]
            pcm.append(audio)
            t0 += len(audio) / (2 * SR)
            pcm.append(silence(pause))
            t0 += pause
            print(f"  {pid} جملة {k + 1}/{len(sents)}", end="\r", flush=True)
        pcm.append(silence(TAIL))
        full = b"".join(pcm)

        out = PUBLIC / "books" / args.slug / "audio" / f"{pid}.mp3"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", "loudnorm=I=-18:TP=-1.5:LRA=11", "-ar", str(SR), "-c:a", "libmp3lame", "-b:a", "96k", str(out)],
                       input=full, check=True)
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)],
                                   capture_output=True, text=True, check=True).stdout.strip())
        words, prev = [], None
        for (a, b), t in zip(tokens, times):
            t = t or prev or [0, 0]
            prev = t
            words.append([a, b, round(t[0], 3), round(max(t[1], t[0] + 0.05), 3)])
        page["audio"] = {"src": f"/books/{args.slug}/audio/{pid}.mp3", "duration": round(dur, 2), "status": "draft"}
        page["timing"] = {"source": "tts", "granularity": "word", "words": words}
        pfile.write_text(json.dumps(page, ensure_ascii=False, indent=2) + "\n", "utf8")
        print(f"✓ {pid}: {len(tokens)} كلمة، {dur:.1f} ث، {chars_used} حرفاً", flush=True)


if __name__ == "__main__":
    sys.exit(main())
