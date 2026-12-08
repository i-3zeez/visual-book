import "server-only";
import { createHash } from "node:crypto";

/**
 * روابط تسجيل صوتي في ويكيميديا كومنز. كومنز يحوّل كل ملف صوتي إلى MP3 (يعمل في كل المتصفحات
 * بما فيها سفاري)، ومساره مبني على بصمة MD5 لاسم الملف. نضع نسخة MP3 أولاً ثم الملف الأصلي احتياطاً.
 */
export function commonsAudioSources(file: string): { src: string; type?: string }[] {
  const name = file.replace(/ /g, "_");
  const md5 = createHash("md5").update(name).digest("hex");
  const dir = `${md5[0]}/${md5.slice(0, 2)}`;
  // مثل ترميز كومنز نفسه: encodeURIComponent لا يرمّز ' ( ) ! * فنرمّزها يدوياً
  const enc = encodeURIComponent(name).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const original = `https://upload.wikimedia.org/wikipedia/commons/${dir}/${enc}`;
  if (/\.mp3$/i.test(name)) return [{ src: original, type: "audio/mpeg" }];
  return [
    { src: `https://upload.wikimedia.org/wikipedia/commons/transcoded/${dir}/${enc}/${enc}.mp3`, type: "audio/mpeg" },
    { src: original },
  ];
}
