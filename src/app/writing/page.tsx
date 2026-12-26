import Link from "next/link";
import s from "../intent.module.css";
import w from "./writing.module.css";

export default function Writing(){
  return <main className={s.writingMain}>
      <Link href="/"><span aria-hidden="true">←</span> Back to home</Link>
      <h1>Writing.</h1>
      <p>Notes on building software, working with AI and design.</p>
      <section className={w.index} aria-label="Articles">
        <div className={w.indexHeader}><span>FIELD NOTES / 001</span><span>BUILDING DDT</span></div>
        <Link className={w.articleCard} href="/writing/designing-a-digital-twin">
          <span className={w.cardNumber} aria-hidden="true">01.</span>
          <div><span className={w.cardTag}>ENGINEERING THE PROCESS · 6 MIN READ</span><h2>Designing the way I build with agents.</h2><p>What building DDT taught me about engineering the development process itself: decisions, feedback loops and testable boundaries.</p></div>
          <span className={w.cardArrow} aria-hidden="true">↗</span>
        </Link>
        <Link className={w.articleCard} href="/writing/better-harness-smaller-model">
          <span className={w.cardNumber} aria-hidden="true">02.</span>
          <div><span className={w.cardTag}>ARCHITECTURE AND COST · 7 MIN READ</span><h2>Make the harness earn its place.</h2><p>Measure the baseline, change the harness, then compare the models. What twenty paired questions taught me about cost and quality.</p></div>
          <span className={w.cardArrow} aria-hidden="true">↗</span>
        </Link>
        <Link className={w.articleCard} href="/writing/passed-first-eval-failed-fresh">
          <span className={w.cardNumber} aria-hidden="true">03.</span>
          <div><span className={w.cardTag}>EVALUATION AND RELEASE JUDGMENT · 7 MIN READ</span><h2>My agent passed the comparative eval. Then I gave it fresh questions.</h2><p>How fresh failures changed the harness, the release gate and the size of the beta.</p></div>
          <span className={w.cardArrow} aria-hidden="true">↗</span>
        </Link>
      </section>
    </main>;
}
