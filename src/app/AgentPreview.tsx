"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./intent.module.css";

/**
 * Keep the avatar a little behind the pointer, not directly beneath it.
 * The real launcher stays anchored; a roaming character never captures clicks.
 */
function useMouseCompanion(
  avatar:RefObject<HTMLSpanElement | null>,
  launcher:RefObject<HTMLButtonElement | null>,
  open:boolean,
  enabled:boolean,
  announce:(value:boolean)=>void
){
  useEffect(()=>{
    const figure=avatar.current,button=launcher.current;
    if(!figure||!button||open||!enabled)return;
    const dockNode=button.closest("aside");
    const eligible=window.matchMedia("(min-width: 851px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame=0,x=0,y=0,mx=0,my=0,lastMove=0,lastFrame=0,side=-1,active=false,announced=false;
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
    const paint=()=>{
      figure.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      if(Math.abs(x)+Math.abs(y)>2){
        button.dataset.roaming="true";
        if(!announced){announced=true;announce(true);}
      }else delete button.dataset.roaming;
    };
    const clear=()=>{
      cancelAnimationFrame(frame);frame=0;x=y=0;active=false;lastFrame=0;
      figure.style.removeProperty("transform");
      figure.style.removeProperty("--agent-lean");
      delete button.dataset.roaming;
    };
    const schedule=()=>{if(!frame){lastFrame=performance.now();frame=requestAnimationFrame(tick);}};
    const tick=(now:number)=>{
      frame=0;
      if(!eligible.matches||document.hidden){clear();return;}
      const elapsed=Math.min(48,Math.max(1,now-lastFrame));lastFrame=now;
      const following=active&&now-lastMove<3000&&!button.matches(":hover")&&!button.matches(":focus-visible");
      let tx=0,ty=0;
      if(following){
        // Untransformed avatar centre. A moving footer dock can change this anchor.
        const rect=figure.getBoundingClientRect();
        const baseX=rect.left-x+rect.width/2,baseY=rect.top-y+rect.height/2;
        const halfX=rect.width/2,halfY=rect.height/2;
        const header=document.querySelector("header")?.getBoundingClientRect().bottom??76;
        const top=Math.max(halfY+12,header+halfY+14);
        const bottom=Math.max(top,window.innerHeight-halfY-18);
        const horizontal=mx+side*118;
        const vertical=my+(my>window.innerHeight-150?-92:78);
        tx=clamp(horizontal,halfX+16,window.innerWidth-halfX-16)-baseX;
        ty=clamp(vertical,top,bottom)-baseY;
      }
      // Time-based damping keeps the same gentle pace at 60 or 120 Hz.
      const factor=1-Math.exp(-elapsed/(following?205:150));
      const previous=x;
      x+=(tx-x)*factor;y+=(ty-y)*factor;
      figure.style.setProperty("--agent-lean",`${clamp((x-previous)*.72,-10,10).toFixed(1)}deg`);
      if(!following&&Math.abs(x)+Math.abs(y)<.9){clear();return;}
      paint();
      frame=requestAnimationFrame(tick);
    };
    const dock=()=>{active=false;if(Math.abs(x)+Math.abs(y)>0)schedule();};
    const onMove=(event:PointerEvent)=>{
      if(!eligible.matches||event.pointerType!=="mouse")return;
      if(dockNode?.contains(event.target as Node)||button.matches(":focus-visible")){dock();return;}
      const delta=event.clientX-mx;
      if(!active)side=event.clientX>window.innerWidth/2?-1:1;
      else if(Math.abs(delta)>22)side=delta>0?-1:1;
      mx=event.clientX;my=event.clientY;lastMove=performance.now();active=true;
      schedule();
    };
    const onFocus=()=>{clear();};
    const onVisibility=()=>{if(document.hidden)clear();};
    window.addEventListener("pointermove",onMove,{passive:true});
    window.addEventListener("blur",clear);
    window.addEventListener("resize",clear);
    document.documentElement.addEventListener("pointerleave",dock);
    dockNode?.addEventListener("pointerenter",dock);
    button.addEventListener("focus",onFocus);
    document.addEventListener("visibilitychange",onVisibility);
    eligible.addEventListener("change",clear);
    return ()=>{
      clear();
      window.removeEventListener("pointermove",onMove);
      window.removeEventListener("blur",clear);
      window.removeEventListener("resize",clear);
      document.documentElement.removeEventListener("pointerleave",dock);
      dockNode?.removeEventListener("pointerenter",dock);
      button.removeEventListener("focus",onFocus);
      document.removeEventListener("visibilitychange",onVisibility);
      eligible.removeEventListener("change",clear);
    };
  },[avatar,launcher,open,enabled,announce]);
}

/** An animated identity preview, not a chat service. */
export default function AgentPreview(){
  const [open,setOpen]=useState(false);
  const [followEnabled,setFollowEnabled]=useState(true);
  const [actionsSeen,setActionsSeen]=useState(false);
  const [previewMode,setPreviewMode]=useState<"agent"|"section">("agent");
  const [footerVisible,setFooterVisible]=useState(false);
  const launcher=useRef<HTMLButtonElement>(null);
  const avatar=useRef<HTMLSpanElement>(null);
  const dismiss=useRef<HTMLButtonElement>(null);
  const pathname=usePathname();
  useMouseCompanion(avatar,launcher,open,followEnabled,setActionsSeen);

  useEffect(()=>{
    try{
      if(window.localStorage.getItem("doduronbi-agent-follow")==="off"){
        setFollowEnabled(false);setActionsSeen(true);
      }
    }catch{}
  },[]);
  const toggleFollowing=()=>{
    const next=!followEnabled;
    setFollowEnabled(next);
    try{window.localStorage.setItem("doduronbi-agent-follow",next?"on":"off");}catch{}
  };
  const showExplanation=()=>{setPreviewMode("section");setOpen(true);};
  const togglePreview=()=>{setPreviewMode("agent");setOpen(v=>!v);};

  useEffect(()=>{
    const footer=document.querySelector("footer");
    if(!footer)return;
    const observer=new IntersectionObserver(([entry])=>setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    if(!open)return;
    dismiss.current?.focus();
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
  return <aside className={s.agentDock} data-footer-visible={footerVisible} data-follow-enabled={followEnabled} aria-label="Website assistant preview">
    {actionsSeen&&!open&&<div className={s.agentActions} role="group" aria-label="Digital twin actions">
      <button type="button" onClick={toggleFollowing} className={s.agentAction}><span aria-hidden="true" className={s.agentActionIcon}>{followEnabled?"Ⅱ":"▷"}</span>{followEnabled?"Stop following me":"Follow me again"}</button>
      <button type="button" onClick={showExplanation} className={s.agentAction}><span aria-hidden="true" className={s.agentActionIcon}>?</span>Explain this section to me <span className={s.agentSoon}>Soon</span></button>
    </div>}
    {open&&<div className={s.agentPanel} id="agent-preview" role="region" aria-labelledby="agent-preview-title">
      <div className={s.agentPanelTop}><span><i/> IN DEVELOPMENT</span><button ref={dismiss} type="button" className={s.agentDismiss} aria-label="Close assistant preview" onClick={close}>×</button></div>
      <div className={s.agentPortraitLarge} aria-hidden="true"><Image src="/images/dami-bot.webp" width={176} height={176} alt="" className={s.agentCharacter}/></div>
      {previewMode==="section"?<>
        <h2 id="agent-preview-title">Explain this section.</h2>
        <p>Section-aware explanations are coming in the next iteration. I&apos;ll be able to answer questions about each part of the portfolio.</p>
        <p className={s.agentNote}>COMING SOON · The agent isn&apos;t connected yet.</p>
      </>:<>
        <h2 id="agent-preview-title">Dami&apos;s digital twin.</h2>
        <p>A future AI companion for exploring my work, asking questions and getting to know how I build.</p>
        <p className={s.agentNote}>The character is here. The agent is still in development.</p>
      </>}
      {pathname==="/"?<a className={s.agentContact} href="#contact" onClick={contact}>Get in touch <span aria-hidden="true">↗</span></a>:<Link className={s.agentContact} href="/#contact" onClick={contact}>Get in touch <span aria-hidden="true">↗</span></Link>}
    </div>}
    <button ref={launcher} type="button" className={s.agentLauncher} aria-label={open?"Close Dami's assistant preview":"Meet Dami's assistant"} aria-expanded={open} aria-controls={open?"agent-preview":undefined} onClick={togglePreview}>
      <span ref={avatar} className={s.agentAvatar} aria-hidden="true"><Image src="/images/dami-bot.webp" width={80} height={80} alt="" className={s.agentCharacter}/></span>
      <span className={s.agentChip}><span aria-hidden="true" className={s.agentDot}/>AGENT / SOON</span>
    </button>
  </aside>;
}
