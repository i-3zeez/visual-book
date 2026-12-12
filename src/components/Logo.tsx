/**
 * شعار «مَرقوم»: نجمة ثمانية (خاتم) تتوسّطها نقطة القلم المعيّنة (بحجم ٨٥٪ منذ 12 ديسمبر) —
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
      <path d="M32 22.65 L38.8 32 L32 41.35 L25.2 32 Z" fill="currentColor" />
    </svg>
  );
}

/** أشعّة ذهبية تظهر خلف شعار الترويسة عند التأشير. */
export function LogoRays() {
  const rays = Array.from({ length: 32 }, (_, i) => {
    const a = (((i * 360) / 32 + 5.6) * Math.PI) / 180;
    const long = i % 2 === 0;
    const r2 = long ? 140 : 95;
    // تقريب الأرقام حتى يتطابق ما يرسمه الخادم والمتصفّح (يُستعمل داخل القارئ وهو مكوّن متصفّح)
    const f = (n: number) => Math.round(n * 100) / 100;
    return (
      <line key={i} x1={f(40 * Math.cos(a))} y1={f(40 * Math.sin(a))} x2={f(r2 * Math.cos(a))} y2={f(r2 * Math.sin(a))}
        strokeWidth={long ? 3 : 1.8} strokeLinecap="round" opacity={0.6} />
    );
  });
  return (
    <svg className="logo-rays" viewBox="-150 -150 300 300" stroke="#c9a45c" aria-hidden focusable="false">
      <defs>
        <radialGradient id="logo-rays-glow">
          <stop offset="0" stopColor="#c9a45c" stopOpacity={0.55} />
          <stop offset="1" stopColor="#c9a45c" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle r={150} fill="url(#logo-rays-glow)" stroke="none" />
      {rays}
    </svg>
  );
}
