"use client";

import { useEffect, useRef, useState } from "react";
import s from "./writing.module.css";

type Section = { id: string; label: string };
type Props = { sections: Section[]; readingMinutes?: number };

export function ArticleNavigation({ sections, readingMinutes = 6 }: Props) {
  const navRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const [headerBottom, setHeaderBottom] = useState(0);
  const [divider, setDivider] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    const main = navRef.current?.closest("main");
    const article = main?.querySelector("article");
    const hero = main?.querySelector("header");
    const siteHeader = document.querySelector("header");
    if (!main || !article || !hero) return;

    let frame = 0;
    const headings = Array.from(article.querySelectorAll<HTMLElement>("h2[id]"));
    const measure = () => {
      frame = 0;
      const header = Math.max(0, siteHeader?.getBoundingClientRect().bottom ?? 0);
      setHeaderBottom(header);
      const heroBounds = hero.getBoundingClientRect();

      // Follow the title divider, then stay beneath the site navigation.
      setDivider({
        top: Math.max(header, heroBounds.bottom - 1),
        left: heroBounds.left,
        width: heroBounds.width,
      });
      const start = main.getBoundingClientRect().top + window.scrollY - header;
      const finish = article.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      const length = finish - start;
      const percent = length > 0
        ? Math.min(100, Math.max(0, Math.round(100 * (window.scrollY - start) / length)))
        : window.scrollY >= start ? 100 : 0;
      setProgress(percent);

      // Follow the last section heading that has reached the reading area.
      const readingLine = Math.min(header + 58, window.innerHeight * .45);
      let current = headings[0]?.id ?? "";
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= readingLine) current = heading.id;
      }
      if (percent === 100 && headings.length) current = headings[headings.length - 1].id;
      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    observer.observe(main);
    observer.observe(hero);
    if (siteHeader) observer.observe(siteHeader);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const minutesLeft = Math.ceil(readingMinutes * (100 - progress) / 100);
  const remainingLabel = minutesLeft === 0
    ? "Finished"
    : `${minutesLeft} ${minutesLeft === 1 ? "min" : "mins"} left`;

  return (
    <>
      <div
        className={s.readingProgress}
        style={{ top: divider.top, left: divider.left, width: divider.width }}
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-valuetext={remainingLabel}
      >
        <span className={s.readingFill} style={{ transform: `scaleX(${progress / 100})` }} />
        {divider.width > 0 && (
          <span className={s.readingTimeMobile} aria-hidden="true">{remainingLabel}</span>
        )}
      </div>
      <nav
        ref={navRef}
        className={s.contents}
        aria-label="In this article"
        style={{ top: headerBottom + 22 }}
      >
        <span>IN THIS ARTICLE</span>
        <div className={s.contentsLinks}>
          {sections.map(({ id, label }, i) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
              <span className={s.contentsNumber} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <span>{label}</span>
            </a>
          ))}
        </div>
        <div className={s.contentsProgress}>
          <span>EST. TIME LEFT</span>
          <strong>{remainingLabel}</strong>
        </div>
      </nav>
    </>
  );
}
