import type { ShelfId } from "./shelves";
import type { BookRights } from "./rights-rules.mjs";
import type { MoodId } from "./moods";

/**
 * أنواع بيانات المحتوى. هذه هي "العقدة" بين ملفات JSON في content/books والواجهة.
 * أي تغيير هنا يجب أن ينعكس في README (قسم هيكل البيانات) وفي scripts/validate-content.mjs.
 */

export type AssetStatus = "final" | "draft" | "placeholder";

export interface Character {
  id: string;
  name: string;
  /** الاسم مضبوطاً بالشكل لتوجيه الإلقاء */
  spoken?: string;
  role: string;
  /** وصف بصري ثابت (بالإنجليزية) يُستخدم في أوامر توليد الصور لضمان ثبات الشخصية */
  visual: string;
}

export interface BookSource {
  name: string;
  url?: string;
  retrieved?: string;
  /** رقم مراجعة الصفحة في المصدر (مثل ويكي مصدر) */
  revision?: number;
  sha256?: string;
  license: string;
  /** للكتب المترجمة: من ترجمها ولمن حقوق الترجمة */
  translation?: string;
  fidelityNote?: string;
}

export interface Book {
  schemaVersion: number;
  slug: string;
  title: string;
  subtitle?: string;
  author: string;
  authorDates?: string;
  language: string;
  era?: string;
  /** سنة تقريبية (ميلادية) للترتيب حسب الأقدمية: سنة التأليف أو أول نشر، وإلا سنة وفاة المؤلف */
  year?: number;
  /** المصنّف (نوع العمل) للترتيب والعرض، مثل: رواية رمزية، معلّقات، مقالات */
  category?: string;
  /** القسم داخل رفّ الكتب (معرّف من subs في src/lib/shelves.ts)، مثل novels أو history */
  section?: string;
  description: string;
  longDescription?: string[];
  /** overlayTitle: كتابة العنوان والمؤلف فوق صورة الغلاف بخطوط الموقع */
  cover: { src: string; alt: string; overlayTitle?: boolean };
  accentColor?: string;
  tags?: string[];
  /** المزاج الثقافي للعمل كاملاً (src/lib/moods.ts)؛ وسم الصفحات أدقّ ويُفضَّل */
  moods?: MoodId[];
  source: BookSource;
  /** سجل حقوق الملكية الفكرية: لا يُنشر العمل إلا باعتماد يدوي في سجل مراجعاته (انظر docs/RIGHTS.md) */
  rights?: BookRights;
  /** hidden: مخفيّ عن الرفوف (مسودّة) لكنه يُبنى ويمكن فتحه برابطه */
  status?: "sample" | "published" | "hidden";
  /** رقم اختياري لترتيب الأعمال على الرف (الأصغر أولاً)؛ بدونه تُرتّب أبجدياً */
  order?: number;
  /** القسم الذي يظهر فيه العمل (رفّ الكتب، الشعر، الخواطر، الرسم). الافتراضي "books" */
  shelf?: ShelfId;
  pageCount: number;
  /** معرّفات ملفات الصفحات بالترتيب: pages/<id>.json */
  pages: string[];
  artDirection?: {
    style: string;
    promptPrefix?: string;
    negativePrompt?: string;
    aspectRatio?: string;
    seedPolicy?: string;
  };
  characters?: Character[];
  settings?: { id: string; name: string; visual: string }[];
  narration?: { voice?: string; defaultRate?: number; status?: AssetStatus; note?: string };
}

export interface MotionPoint {
  /** مقياس التكبير (1 = بلا تكبير) */
  scale: number;
  /** إزاحة أفقية بالنسبة المئوية */
  x: number;
  /** إزاحة رأسية بالنسبة المئوية */
  y: number;
}

/**
 * توقيت كلمة: [من، إلى، بداية، نهاية]
 * من/إلى: موضع الكلمة بالحروف داخل page.text (النص الأصلي لا يُعدَّل أبداً)
 * بداية/نهاية: بالثواني داخل ملف الصوت عند السرعة 1×
 */
export type WordTiming = [from: number, to: number, start: number, end: number];

export interface Page {
  schemaVersion: number;
  /** معرّف الكتاب (اسم مجلده)؛ تستخدمه لوحة التحكم لتجميع الصفحات وتسمية ملفاتها */
  book?: string;
  number: number;
  chapter?: string;
  /** شكل النص: نثر (الافتراضي) أو شعر عمودي؛ في الشعر كل بيت فقرة، وشطراه مفصولان بسطر جديد واحد */
  form?: "prose" | "verse";
  /** النص الأصلي حرفياً. الفقرات مفصولة بسطر فارغ */
  text: string;
  /**
   * النص الإنجليزي الأصلي المقابل لهذه الصفحة (للكتب المترجمة عن الإنجليزية): يظهر بدل العربي
   * في وضع الإنجليزية (طلب المالك 13 ديسمبر 2026). فقراته تقابل فقرات text واحدة بواحدة.
   */
  textEn?: string;
  /** عنوان الفصل بالإنجليزية (يظهر بدل chapter في وضع الإنجليزية) */
  chapterEn?: string;
  scene?: {
    title: string;
    description: string;
    characters?: string[];
    setting?: string;
    mood?: string;
  };
  /** المزاج الثقافي للصفحة (src/lib/moods.ts): تُقترح مقطعاً لمن يختار هذا الشعور */
  moods?: MoodId[];
  image?: {
    src: string;
    alt: string;
    /** اسم الملف في ويكيميديا كومنز إن كانت الصورة من هناك (src عندها رابط Special:FilePath) */
    commons?: string;
    status?: AssetStatus;
    prompt?: string;
    motion?: { from: MotionPoint; to: MotionPoint; origin?: string };
  };
  audio?: { src: string; duration?: number; status?: AssetStatus };
  narration?: {
    pronunciations?: { word: string; spoken: string; reason?: string }[];
    /** النص المشكول المُستَخدِم في الإلقاء، عنصر لكل كلمة معروضة (قد يكون فارغاً أو أكثر من كلمة عند التصويب) */
    vocalized?: string[];
  };
  editorialNotes?: { original: string; suggested: string; note: string }[];
  timing?: {
    source: "estimated" | "aligned" | "manual" | "tts";
    granularity: "word";
    words: WordTiming[];
  };
}

/** نسخة مختصرة من الكتاب لصفحة المكتبة */
export type BookSummary = Pick<
  Book,
  "slug" | "title" | "subtitle" | "author" | "description" | "cover" | "accentColor" | "pageCount" | "status" | "tags" | "year" | "category" | "section"
> & { pageIds: string[]; shelf: ShelfId };
