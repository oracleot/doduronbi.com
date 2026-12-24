"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import s from "../intent.module.css";

export default function Writing(){
  const [theme,setTheme]=useState<"light"|"dark">("dark");
  useEffect(()=>{
    try{
      const stored=window.localStorage.getItem("doduronbi-theme");
      if(stored==="light"||stored==="dark")setTheme(stored);
    }catch{}
  },[]);
  return <div className={s.root+" "+s.writingPage} data-theme={theme}>
    <main className={s.writingMain}>
      <Link href="/"><span aria-hidden="true">←</span> Back to home</Link>
      <h1>Writing.</h1>
      <p>Notes on building software, working with AI and design.</p>
      <div className={s.writingEmpty}>No articles published yet.</div>
    </main>
    <footer className={s.siteFooter}>
      <p>© {new Date().getFullYear()} Damilola Oduronbi</p>
      <nav aria-label="Footer navigation"><Link href="/">Home <span aria-hidden="true">↗</span></Link></nav>
    </footer>
  </div>;
}
