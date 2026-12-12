/**
 * أصحاب مَرقوم: حساباتهم (معرّف Supabase) تفتح لوحة المراجعة /admin بلا كلمة مرور.
 * المعرّف ليس سرّاً؛ الخادم يتحقّق من رمز الدخول عند Supabase قبل أن يقبله.
 */
export const OWNER_IDS: readonly string[] = [
  "d8e3c946-ad68-47b7-a2fa-0721795ecaa4", // أبو سعود
];

export const isOwnerId = (id: string | null | undefined) => !!id && OWNER_IDS.includes(id);
