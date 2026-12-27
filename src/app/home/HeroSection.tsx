import s from "../intent.module.css";
import { InkLine } from "./InkLine";
import { PortraitStudy } from "./PortraitStudy";
import { ClientBand } from "./ClientBand";

export function HeroSection() {
  return (
    <section className={s.hero} id="top">
      <div className={s.heroBody}>
        <div className={s.intro}><div className={s.kicker}>HI, I&apos;M DAMI.<InkLine kind="hero"/></div>
          <h1>I build<br/>products.<br/><em className={s.heroTail}>And better ways<br/>to build them.</em></h1>
          <div className={s.introFooter}><p>Software engineering, product thinking and AI-native workflows. From ambiguous problems to working software.</p></div>
        </div>
        <PortraitStudy />
      </div>
      <ClientBand />
    </section>
  );
}
