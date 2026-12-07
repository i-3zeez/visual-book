/**
 * شعار «مَرقوم»: نجمة ثمانية (خاتم) تتوسّطها نقطة القلم المعيّنة —
 * النقطة التي يُقاس بها الخطّ العربي، إشارةً إلى «الرَّقْم» أي الكتابة.
 */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <g transform="translate(32 32)" fill="none" stroke="currentColor" strokeWidth="2.6">
        <rect x="-19" y="-19" width="38" height="38" />
        <rect x="-19" y="-19" width="38" height="38" transform="rotate(45)" />
        <circle r="13" strokeWidth="1.2" opacity="0.6" />
      </g>
      <path d="M32 21 L40 32 L32 43 L24 32 Z" fill="currentColor" />
    </svg>
  );
}
