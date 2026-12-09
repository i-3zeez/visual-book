"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * رابط لا يجلب صفحته مسبقاً عند ظهوره، بل عند نيّة الزيارة فقط
 * (مرور المؤشّر أو التركيز أو بدء اللمس). يخفّف الزيارة الأولى كثيراً،
 * لأن روابط الترويسة والتذييل كانت تجلب نحو ١٧ صفحة دفعة واحدة عند التحميل.
 */
export function IntentLink({ href, onPointerEnter, onFocus, onTouchStart, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();
  const warm = () => router.prefetch(href);
  return (
    <Link
      {...rest}
      href={href}
      prefetch={false}
      onPointerEnter={(e) => { warm(); onPointerEnter?.(e); }}
      onFocus={(e) => { warm(); onFocus?.(e); }}
      onTouchStart={(e) => { warm(); onTouchStart?.(e); }}
    />
  );
}
