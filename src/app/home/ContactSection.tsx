import s from "../intent.module.css";
import { Chapter } from "./Chapter";

export function ContactSection() {
  return (
    <section id="contact" className={s.closing} aria-labelledby="contact-title">
      <Chapter number="04" title="GET IN TOUCH"/>
      <div className={s.closingInner}>
        <h2 id="contact-title">Let&apos;s build <em>something</em></h2>
        <p>I&apos;m open to product engineering roles with teams making AI part of how they build software, remotely in the UK or hybrid in Edinburgh.</p>
        <ul className={s.closingLinks}>
          <li><a href="mailto:doduronbi@gmail.com" className={s.closingPrimary}>Email me <span aria-hidden="true">↗</span></a></li>
          <li><a href="https://www.linkedin.com/in/doduronbi/" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a></li>
          <li><a href="https://github.com/oracleot" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a></li>
          <li><a href="https://docs.google.com/document/d/11x_aKqKuolZj3bCXA-_XicOJwGEV8d3d2NvB3nzw8XQ" target="_blank" rel="noopener noreferrer">Download résumé <span aria-hidden="true">↗</span></a></li>
        </ul>
      </div>
    </section>
  );
}
