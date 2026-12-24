"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./intent.module.css";

/**
 * A speech bubble and its mascot travel as a single companion.
 * Proximity to the bubble freezes the pair, so the visitor can select an action.
 */
function useMouseCompanion(
  avatar:RefObject<HTMLSpanElement | null>,
  launcher:RefObject<HTMLButtonElement | null>,
  actions:RefObject<HTMLDivElement | null>,
  open:boolean,
  enabled:boolean,
  announce:(value:boolean)=>void
){
  useEffect(()=>{
    const figure=avatar.current,button=launcher.current,dock=button?.closest("aside");
    if(!figure||!button||!dock||open||!enabled)return;
    const eligible=window.matchMedia("(min-width: 851px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame=0,x=0,y=0,mx=0,my=0,lastMove=0,lastFrame=0,side=-1,active=false,announced=false;
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
    const nearBubble=(px:number,py:number)=>{
      const rect=actions.current?.getBoundingClientRect();
      if(!rect||rect.width===0)return false;
      const reach=40;
      return px>=rect.left-reach&&px<=rect.right+reach&&py>=rect.top-reach&&py<=rect.bottom+reach;
    };
    const focusInBubble=()=>Boolean(actions.current?.contains(document.activeElement)&&document.activeElement?.matches(":focus-visible"));
    const paint=()=>{
      dock.style.setProperty("--companion-x",`${x.toFixed(1)}px`);
      dock.style.setProperty("--companion-y",`${y.toFixed(1)}px`);
      if(Math.abs(x)+Math.abs(y)>2){
        button.dataset.roaming="true";
        if(!announced){announced=true;announce(true);}
      }else delete button.dataset.roaming;
    };
    const clear=()=>{
      cancelAnimationFrame(frame);frame=0;x=y=0;active=false;lastFrame=0;
      dock.style.removeProperty("--companion-x");dock.style.removeProperty("--companion-y");
      figure.style.removeProperty("--agent-lean");
      delete dock.dataset.companionHeld;delete button.dataset.roaming;
    };
    const hold=()=>{
      active=false;cancelAnimationFrame(frame);frame=0;
      dock.dataset.companionHeld="true";
      figure.style.setProperty("--agent-lean","0deg");
    };
    const schedule=()=>{
      delete dock.dataset.companionHeld;
      if(!frame){lastFrame=performance.now();frame=requestAnimationFrame(tick);}
    };
    const tick=(now:number)=>{
      frame=0;
      if(!eligible.matches||document.hidden){clear();return;}
      if(active&&(nearBubble(mx,my)||focusInBubble())){hold();return;}
      const elapsed=Math.min(48,Math.max(1,now-lastFrame));lastFrame=now;
      const following=active&&now-lastMove<3000&&!button.matches(":focus-visible");
      let tx=0,ty=0;
      if(following){
        const rect=figure.getBoundingClientRect();
        const baseX=rect.left-x+rect.width/2,baseY=rect.top-y+rect.height/2;
        const halfX=rect.width/2,halfY=rect.height/2;
        const bubble=actions.current?.getBoundingClientRect();
        const bubbleWidth=bubble?.width||242;
        const leftOverhang=bubble?.width?Math.max(0,rect.left-bubble.left):bubbleWidth+12;
        const topOverhang=bubble?.height?Math.max(0,rect.top-bubble.top):12;
        const bottomOverhang=bubble?.height?Math.max(0,bubble.bottom-rect.bottom):0;
        const header=document.querySelector("header")?.getBoundingClientRect().bottom??76;
        const top=Math.max(halfY+topOverhang+12,header+halfY+topOverhang+14);
        const bottom=Math.max(top,window.innerHeight-halfY-bottomOverhang-18);
        // The bubble sits to the mascot's left. Leave room for the entire pair.
        const horizontal=mx+(side<0?-118:leftOverhang+halfX+75);
        const vertical=my+(my>window.innerHeight-150?-92:78);
        tx=clamp(horizontal,halfX+leftOverhang+16,window.innerWidth-halfX-16)-baseX;
        ty=clamp(vertical,top,bottom)-baseY;
      }
      const factor=1-Math.exp(-elapsed/(following?205:150));
      const previous=x;
      x+=(tx-x)*factor;y+=(ty-y)*factor;
      figure.style.setProperty("--agent-lean",`${clamp((x-previous)*.72,-10,10).toFixed(1)}deg`);
      if(!following&&Math.abs(x)+Math.abs(y)<.9){clear();return;}
      paint();
      frame=requestAnimationFrame(tick);
    };
    const returnHome=()=>{active=false;if(Math.abs(x)+Math.abs(y)>0)schedule();};
    const onMove=(event:PointerEvent)=>{
      if(!eligible.matches||event.pointerType!=="mouse")return;
      mx=event.clientX;my=event.clientY;
      if(nearBubble(mx,my)||focusInBubble()){hold();return;}
      if(button.contains(event.target as Node)||button.matches(":focus-visible")){returnHome();return;}
      if(mx>window.innerWidth*.55)side=-1;
      else if(mx<window.innerWidth*.45)side=1;
      lastMove=performance.now();active=true;schedule();
    };
    const onFocus=()=>{clear();};
    const onActionFocus=(event:FocusEvent)=>{
      if(actions.current?.contains(event.target as Node))hold();
    };
    const onVisibility=()=>{if(document.hidden)clear();};
    window.addEventListener("pointermove",onMove,{passive:true});
    window.addEventListener("blur",clear);
    window.addEventListener("resize",clear);
    document.documentElement.addEventListener("pointerleave",returnHome);
    button.addEventListener("pointerenter",returnHome);
    button.addEventListener("focus",onFocus);
    dock.addEventListener("focusin",onActionFocus);
    document.addEventListener("visibilitychange",onVisibility);
    eligible.addEventListener("change",clear);
    return ()=>{
      clear();
      window.removeEventListener("pointermove",onMove);
      window.removeEventListener("blur",clear);
      window.removeEventListener("resize",clear);
      document.documentElement.removeEventListener("pointerleave",returnHome);
      button.removeEventListener("pointerenter",returnHome);
      button.removeEventListener("focus",onFocus);
      dock.removeEventListener("focusin",onActionFocus);
      document.removeEventListener("visibilitychange",onVisibility);
      eligible.removeEventListener("change",clear);
    };
  },[avatar,launcher,actions,open,enabled,announce]);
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
  const actions=useRef<HTMLDivElement>(null);
  const dismiss=useRef<HTMLButtonElement>(null);
  const pathname=usePathname();
  useMouseCompanion(avatar,launcher,actions,open,followEnabled,setActionsSeen);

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
    {actionsSeen&&!open&&<div ref={actions} className={s.agentActions} role="group" aria-label="Digital twin actions">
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
