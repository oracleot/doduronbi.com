"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./site-shell.module.css";
import header from "./site-header.module.css";
import AgentPreview from "./AgentPreview";
import CompanionPrototype from "./ddt-companion/CompanionPrototype";

function SectionLink({id,children,className,ariaLabel}:{id:string;children:ReactNode;className?:string;ariaLabel?:string}){
  const pathname=usePathname();
  if(pathname==="/")return <a href={`#${id}`} className={className} aria-label={ariaLabel}>{children}</a>;
  return <Link href={`/#${id}`} className={className} aria-label={ariaLabel}>{children}</Link>;
}

export default function SiteShell({children, companionPrototype = false, companionPublicBeta = false}:{children:ReactNode;companionPrototype?:boolean;companionPublicBeta?:boolean}){
  const pathname=usePathname();
  const [theme,setTheme]=useState<"light"|"dark">("light");
  useEffect(()=>{
    try{
      const stored=window.localStorage.getItem("doduronbi-theme");
      if(stored==="light"||stored==="dark")setTheme(stored);
    }catch{}
  },[]);
  const toggleTheme=()=>{
    const next=theme==="dark"?"light":"dark";
    setTheme(next);
    try{window.localStorage.setItem("doduronbi-theme",next);}catch{}
  };
  return <div className={s.root+" "+s.siteShell} data-theme={theme}>
    <div className={s.headerShell}>
      <header className={header.header}>
        <SectionLink id="top" className={header.wordmark} ariaLabel="Damilola Oduronbi, home">
          <span className={header.logo}>D<span>O</span>.</span>
          <span>DAMILOLA<br />ODURONBI</span>
        </SectionLink>
        <nav aria-label="Main navigation">
          <SectionLink id="practice">What I do <sup>02</sup></SectionLink>
          <SectionLink id="method">How I work <sup>03</sup></SectionLink>
          <SectionLink id="contact">Get in touch <sup>04</sup></SectionLink>
        </nav>
        <div className={header.headerEnd}>
          <button type="button" className={header.themeButton} onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}>
            <svg className={header.sunIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </svg>
            <svg className={header.moonIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M20.5 14.1A8.8 8.8 0 0 1 9.9 3.5 9 9 0 1 0 20.5 14.1Z" />
            </svg>
            <span className={header.lightLabel}>Light</span>
            <span className={header.darkLabel}>Dark</span>
          </button>
          <span className={header.location}>EDINBURGH · UK<br />DESIGN × ENGINEERING</span>
        </div>
        {companionPrototype || companionPublicBeta ? <CompanionPrototype publicBeta={companionPublicBeta} /> : <AgentPreview />}
      </header>
    </div>

    {children}
    <footer className={s.siteFooter}>
      <p>© {new Date().getFullYear()} Damilola Oduronbi</p>
      <nav aria-label="Footer navigation"><Link href="/writing" aria-current={pathname==="/writing"?"page":undefined}>Writing <span aria-hidden="true">↗</span></Link></nav>
    </footer>
  </div>;
}
