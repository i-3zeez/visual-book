"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Logo";

/**
 * معاينة فقط: تأثير يظهر خلف شعار الرئيسية عند التأشير (أو اللمس بالجوال).
 * يُختار النموذج من الرابط: ?hover=1 خريطة، ?hover=7 أسطرلاب، ?hover=10 أشعّة.
 */
type Fx = "1" | "7" | "10";

function pt(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
}

function Astrolabe() {
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const len = i % 6 === 0 ? 10 : 5;
    const [x1, y1] = pt(135, i * 5);
    const [x2, y2] = pt(135 - len, i * 5);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={0.8} />;
  });
  return (
    <svg viewBox="-150 -150 300 300" fill="none" stroke="currentColor">
      <circle r={135} strokeWidth={1.4} />
      <circle r={122} strokeWidth={0.7} />
      <circle r={70} strokeWidth={0.7} />
      {ticks}
      <circle cy={30} r={90} strokeWidth={0.6} />
      <circle cy={-25} r={105} strokeWidth={0.6} />
      <circle cy={55} r={60} strokeWidth={0.6} />
      <path d="M-95 -95 L95 95" stroke="var(--gold, #c9a45c)" strokeWidth={1.4} />
    </svg>
  );
}

function Rays() {
  const rays = Array.from({ length: 32 }, (_, i) => {
    const a = (i * 360) / 32 + 5.6;
    const long = i % 2 === 0;
    const [x1, y1] = pt(40, a);
    const [x2, y2] = pt(long ? 140 : 95, a);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={long ? 1.4 : 0.8} strokeLinecap="round" opacity={0.6} />;
  });
  return (
    <svg viewBox="-150 -150 300 300" stroke="#c9a45c">
      <defs>
        <radialGradient id="hero-fx-glow">
          <stop offset="0" stopColor="#c9a45c" stopOpacity={0.55} />
          <stop offset="1" stopColor="#c9a45c" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle r={150} fill="url(#hero-fx-glow)" stroke="none" />
      {rays}
    </svg>
  );
}

export function HeroLogoFx() {
  const [fx, setFx] = useState<Fx>("1");
  const [on, setOn] = useState(false);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("hover");
    if (v === "1" || v === "7" || v === "10") setFx(v);
  }, []);
  return (
    <div
      className={`hero-logo-fx${on ? " is-on" : ""}`}
      data-fx={fx}
      onTouchStart={() => setOn((s) => !s)}
    >
      <div className="hero-logo-fx-layer" aria-hidden>
        {fx === "7" ? <Astrolabe /> : fx === "10" ? <Rays /> : <div className="hero-logo-fx-map" />}
      </div>
      <LogoMark size={56} />
    </div>
  );
}
