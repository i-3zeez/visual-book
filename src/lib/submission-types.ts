/** أنواع مشاركات الزوّار (مشتركة بين الخادم والمتصفّح) */

import type { MoodId } from "./moods";

/** article = مقال (أُضيف 16 ديسمبر مع قسم «أقلام الأعضاء») */
export type SubmissionKind = "reflection" | "article" | "art" | "poem";
/** كل ما يمرّ على لوحة المراجعة: مشاركات الرفوف + مراجعات الكتب */
export type EntryKind = SubmissionKind | "review";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface Submission {
  id: string;
  kind: EntryKind;
  status: SubmissionStatus;
  createdAt: string;
  reviewedAt?: string;
  /** اسم الكاتب أو الرسّام أو لقبه كما يريد أن يظهر */
  name: string;
  title: string;
  /** نصّ الخاطرة أو القصيدة (القصيدة: كل بيت في سطر، والشطران يفصل بينهما *** أو …) */
  text?: string;
  /** حقول الرسمة الاختيارية: عن الرسمة، الأسلوب المُستَخدِم، مناسبة الرسمة، تاريخ الرسمة.
   *  للقصيدة: style = نوع القصيدة، occasion = مناسبتها */
  about?: string;
  style?: string;
  occasion?: string;
  date?: string;
  image?: { type: string; width: number; height: number; bytes: number };
  /** المزاج الثقافي: يختاره صاحب العمل عند الإرسال، ويعدّله المراجع في /admin */
  moods?: MoodId[];
  /** مراجعة الكتاب: معرّف الكتاب (slug) والتقييم من ١ إلى ٥ */
  book?: string;
  rating?: number;
  /** صاحب المشاركة إن كان عضواً مسجَّلاً (لا يظهر للعموم) */
  userId?: string;
}

/** ما يُعرض للعموم بعد الاعتماد */
export interface PublicSubmission {
  id: string;
  kind: EntryKind;
  createdAt: string;
  publishedAt: string;
  name: string;
  title: string;
  text?: string;
  about?: string;
  style?: string;
  occasion?: string;
  date?: string;
  image?: Submission["image"];
  moods?: MoodId[];
  book?: string;
  rating?: number;
  /** شارة صاحب المشاركة إن كان عضواً (لتلوين اسمه)، بلا معرّف حسابه */
  badge?: { id: string | null; plain: boolean };
}

/** ما يُعرض للعموم من مراجعة الكتاب: الاسم والتقييم والتعليق والتاريخ فقط */
export interface PublicReview {
  id: string;
  name: string;
  rating: number;
  text: string;
  publishedAt: string;
}

export const LIMITS = {
  name: 60,
  title: 120,
  textMin: 20,
  text: 8000,
  /** المقال أطول من الخاطرة والقصيدة */
  articleText: 20000,
  about: 1500,
  style: 120,
  occasion: 200,
  date: 60,
  /** حدّ الصورة بعد ضغطها في المتصفّح (دوالّ Netlify تقبل ٦ م.ب للطلب) */
  imageBytes: 4_500_000,
  perHour: 6,
  /** مراجعة الكتاب */
  reviewMin: 10,
  review: 3000,
} as const;

export const KIND_LABEL: Record<EntryKind, string> = { reflection: "خاطرة", article: "مقال", art: "رسمة", poem: "قصيدة", review: "مراجعة كتاب" };
export const isSubmissionKind = (k: unknown): k is SubmissionKind => k === "reflection" || k === "article" || k === "art" || k === "poem";
export const ANONYMOUS = "زائر من مَرقوم";

/** مشاركة العضو كما تظهر له في صفحة «حسابي» مع حالتها */
export interface MyEntry {
  id: string;
  kind: EntryKind;
  status: SubmissionStatus;
  createdAt: string;
  title: string;
  text?: string;
  image?: Submission["image"];
  book?: string;
  rating?: number;
}
