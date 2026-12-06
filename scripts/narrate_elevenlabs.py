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
    ap.add_argument("--model", default="eleven_multilingual_v2")
    ap.add_argument("--pages", default="")
    ap.add_argument("--stability", type=float, default=0.55)
    ap.add_argument("--similarity", type=float, default=0.8)
    ap.add_argument("--style", type=float, default=0.15)
    ap.add_argument("--speed", type=float, default=0.95)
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

        # نص الإلقاء ومواضع كل كلمة معروضة داخله
        parts, spans, pos = [], [], 0
        for w in voc:
            if not w:
                spans.append(None)
                continue
            if parts:
                pos += 1
            spans.append((pos, pos + len(w)))
            parts.append(w)
            pos += len(w)
        speech = " ".join(parts)

        res = api("POST", f"/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128", key, {
            "text": speech,
            "model_id": args.model,
            "language_code": "ar",
            "voice_settings": {"stability": args.stability, "similarity_boost": args.similarity,
                               "style": args.style, "use_speaker_boost": True, "speed": args.speed},
        })
        al = res.get("alignment") or res.get("normalized_alignment")
        chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
        if "".join(chars) != speech:
            # مطابقة احتياطية: نمرّ على الحروف بالترتيب
            mapping, j = [], 0
            for ch in speech:
                while j < len(chars) and chars[j] != ch:
                    j += 1
                mapping.append(min(j, len(chars) - 1))
                j += 1
        else:
            mapping = list(range(len(speech)))

        out = PUBLIC / "books" / args.slug / "audio" / f"{pid}.mp3"
        out.write_bytes(base64.b64decode(res["audio_base64"]))
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)],
                                   capture_output=True, text=True, check=True).stdout.strip())
        words, prev = [], None
        for (a, b), sp in zip(tokens, spans):
            if sp is None:
                t = prev or [0, 0]
            else:
                s, e = sp
                # تجاهل علامات الترقيم في نهاية الكلمة عند حساب النهاية
                core_end = e
                while core_end > s + 1 and speech[core_end - 1] in "،,.:؛;؟?!»\"'()«":
                    core_end -= 1
                t = [st[mapping[s]], en[mapping[core_end - 1]]]
            prev = t
            words.append([a, b, round(t[0], 3), round(max(t[1], t[0] + 0.05), 3)])
        page["audio"] = {"src": f"/books/{args.slug}/audio/{pid}.mp3", "duration": round(dur, 2), "status": "draft"}
        page["timing"] = {"source": "tts", "granularity": "word", "words": words}
        pfile.write_text(json.dumps(page, ensure_ascii=False, indent=2) + "\n", "utf8")
        print(f"✓ {pid}: {len(tokens)} كلمة، {dur:.1f} ث، {len(speech)} حرفاً", flush=True)


if __name__ == "__main__":
    sys.exit(main())
