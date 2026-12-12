import { LogoMark } from "@/components/Logo";

/** شعار الرئيسية: خريطة العالم باهتة تظهر خلفه عند التأشير، والجزيرة العربية في وسطها.
 *  على الجوال: لمسة تُظهرها ولمسة ثانية تُرجعه (TouchFx). */
export function HeroLogoFx() {
  return (
    <div className="hero-logo-fx" data-touch-fx="">
      <div className="hero-logo-fx-layer" aria-hidden>
        <div className="hero-logo-fx-map" />
      </div>
      <LogoMark size={56} />
    </div>
  );
}
