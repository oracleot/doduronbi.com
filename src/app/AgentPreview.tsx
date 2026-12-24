"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./intent.module.css";

/** An animated identity preview, not a chat service. */
export default function AgentPreview(){
  const [open,setOpen]=useState(false);
  const [footerVisible,setFooterVisible]=useState(false);
  const launcher=useRef<HTMLButtonElement>(null);
  const pathname=usePathname();

  useEffect(()=>{
    const footer=document.querySelector("footer");
    if(!footer)return;
    const observer=new IntersectionObserver(([entry])=>setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!open)return;
    const onKey=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){
        setOpen(false);
        launcher.current?.focus();
      }
    };
    document.addEventListener("keydown",onKey);
    return ()=>document.removeEventListener("keydown",onKey);
  },[open]);
  useEffect(()=>{setOpen(false);},[pathname]);
  const close=()=>{setOpen(false);launcher.current?.focus();};
  const contact=()=>{
    setOpen(false);
  };
  return <aside className={s.agentDock} data-footer-visible={footerVisible} aria-label="Website assistant preview">
    {open&&<div className={s.agentPanel} id="agent-preview" role="region" aria-labelledby="agent-preview-title">
      <div className={s.agentPanelTop}><span><i/> IN DEVELOPMENT</span><button type="button" className={s.agentDismiss} aria-label="Close assistant preview" onClick={close}>×</button></div>
      <div className={s.agentPortraitLarge} aria-hidden="true"><div className={s.agentOrbit}/><Image src="/images/dami-bot.webp" width={176} height={176} alt="" className={s.agentCharacter}/></div>
      <h2 id="agent-preview-title">Dami&apos;s digital twin.</h2>
      <p>A future AI companion for exploring my work, asking questions and getting to know how I build.</p>
      <p className={s.agentNote}>The character is here. The agent is still in development.</p>
      {pathname==="/"?<a className={s.agentContact} href="#contact" onClick={contact}>Get in touch <span aria-hidden="true">↗</span></a>:<Link className={s.agentContact} href="/#contact" onClick={contact}>Get in touch <span aria-hidden="true">↗</span></Link>}
    </div>}
    <button ref={launcher} type="button" className={s.agentLauncher} aria-label={open?"Close Dami's assistant preview":"Meet Dami's assistant"} aria-expanded={open} aria-controls={open?"agent-preview":undefined} onClick={()=>setOpen(v=>!v)}>
      <span className={s.agentAvatar}><span className={s.agentGround} aria-hidden="true"/><Image src="/images/dami-bot.webp" width={80} height={80} alt="" className={s.agentCharacter}/></span>
      <span className={s.agentChip}><span aria-hidden="true" className={s.agentDot}/>AGENT / SOON</span>
    </button>
  </aside>;
}
