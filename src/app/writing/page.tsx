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
          <div><span className={w.cardTag}>PRODUCT DESIGN · 5 MIN READ</span><h2>Designing a digital twin that knows when to stop.</h2><p>Building an AI representative that can explain my work without claiming to speak on my behalf.</p></div>
          <span className={w.cardArrow} aria-hidden="true">↗</span>
        </Link>
      </section>
    </main>;
}
