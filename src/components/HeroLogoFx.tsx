"use client";

import { useState } from "react";
import { LogoMark } from "@/components/Logo";

/** شعار الرئيسية: خريطة العالم باهتة تظهر خلفه عند التأشير (أو اللمس بالجوال)، والجزيرة العربية في وسطها. */
export function HeroLogoFx() {
  const [on, setOn] = useState(false);
  return (
    <div className={`hero-logo-fx${on ? " is-on" : ""}`} onTouchStart={() => setOn((s) => !s)}>
      <div className="hero-logo-fx-layer" aria-hidden>
        <div className="hero-logo-fx-map" />
      </div>
      <LogoMark size={56} />
    </div>
  );
}
