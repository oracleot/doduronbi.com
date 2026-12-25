"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import s from "./intent.module.css";
import knowledge from "../../content/ddt/knowledge.json";
import { selectVisibleSection } from "../lib/ddt/sections.mjs";

const FOLLOW_QUERY="(min-width: 851px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** The mascot follows with gentle inertia; the tip and real controls stay put. */
function useMouseCompanion(
  avatar:RefObject<HTMLSpanElement | null>,
  launcher:RefObject<HTMLButtonElement | null>,
  open:boolean,
  enabled:boolean,
  announce:()=>void
){
  useEffect(()=>{
    const figure=avatar.current,button=launcher.current,dock=button?.closest("aside");
    if(!figure||!button||!dock||open||!enabled)return;
    const eligible=window.matchMedia(FOLLOW_QUERY);
    let frame=0,x=0,y=0,mx=0,my=0,lastMove=0,lastFrame=0,side=-1,active=false,announced=false;
    const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
    const paint=()=>{
      dock.style.setProperty("--companion-x",`${x.toFixed(1)}px`);
      dock.style.setProperty("--companion-y",`${y.toFixed(1)}px`);
      if(Math.abs(x)+Math.abs(y)>2){
        button.dataset.roaming="true";
        if(!announced){announced=true;announce();}
      }else delete button.dataset.roaming;
    };
    const clear=()=>{
      cancelAnimationFrame(frame);frame=0;x=y=0;active=false;lastFrame=0;
      dock.style.removeProperty("--companion-x");dock.style.removeProperty("--companion-y");
      figure.style.removeProperty("--agent-lean");
      delete button.dataset.roaming;
    };
    const schedule=()=>{if(!frame){lastFrame=performance.now();frame=requestAnimationFrame(tick);}};
    const tick=(now:number)=>{
      frame=0;
      if(!eligible.matches||document.hidden){clear();return;}
      const elapsed=Math.min(48,Math.max(1,now-lastFrame));lastFrame=now;
      const following=active&&now-lastMove<3000&&!dock.matches(":hover")&&!button.matches(":focus-visible");
      let tx=0,ty=0;
      if(following){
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
      if(dock.contains(event.target as Node)||button.matches(":focus-visible")){returnHome();return;}
      const delta=event.clientX-mx;
      if(!active)side=event.clientX>window.innerWidth/2?-1:1;
      else if(Math.abs(delta)>22)side=delta>0?-1:1;
      mx=event.clientX;my=event.clientY;lastMove=performance.now();active=true;schedule();
    };
    const onVisibility=()=>{if(document.hidden)clear();};
    window.addEventListener("pointermove",onMove,{passive:true});
    window.addEventListener("blur",clear);
    window.addEventListener("resize",clear);
    document.documentElement.addEventListener("pointerleave",returnHome);
    dock.addEventListener("pointerenter",returnHome);
    button.addEventListener("focus",clear);
    document.addEventListener("visibilitychange",onVisibility);
    eligible.addEventListener("change",clear);
    return ()=>{
      clear();
      window.removeEventListener("pointermove",onMove);
      window.removeEventListener("blur",clear);
      window.removeEventListener("resize",clear);
      document.documentElement.removeEventListener("pointerleave",returnHome);
      dock.removeEventListener("pointerenter",returnHome);
      button.removeEventListener("focus",clear);
      document.removeEventListener("visibilitychange",onVisibility);
      eligible.removeEventListener("change",clear);
    };
  },[avatar,launcher,open,enabled,announce]);
}

import { guideReply, guidePrompts } from "../lib/ddt/guide.mjs";
import {mapPreviewAnswer,parsePreviewMode,previewErrorMessage} from "../lib/ddt/preview-client.mjs";

type PreviewMode = "static"|"mock"|"live"|"beta"|"unavailable";
type History = {role:"user"|"assistant";content:string};
type ChatLink = {href:string;title:string;kind:string};
type ChatTurn = { id:number; role:"user"|"assistant"; text:string; links?:ChatLink[]; navigationNotice?:string };
const greeting:ChatTurn = {id:0,role:"assistant",text:"Hi, I’m DDT, Dami’s AI representative. Ask me about his work, his approach, or the section you’re exploring."};

/** Conversational UI with explicit static, synthetic-preview and protected live modes. */
export default function AgentPreview(){
  const [open,setOpen]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [phone,setPhone]=useState(false);
  const fullScreen=phone||expanded;
  const [followEnabled,setFollowEnabled]=useState(true);
  const [hasFollowed,setHasFollowed]=useState(false);
  const [tipOpen,setTipOpen]=useState(false);
  const [neverAgain,setNeverAgain]=useState(false);
  const [pinnedSection,setPinnedSection]=useState("top");
  const [turns,setTurns]=useState<ChatTurn[]>([greeting]);
  const [draft,setDraft]=useState("");
  const sequence=useRef(1);
  const transcript=useRef<HTMLDivElement>(null);
  const composer=useRef<HTMLTextAreaElement>(null);
  const [mode,setMode]=useState<PreviewMode|null>(null);
  const [pending,setPending]=useState(false);
  const [accessToken,setAccessToken]=useState("");
  const [notice,setNotice]=useState("");
  const inflight=useRef(false);
  const generation=useRef(0);
  const history=useRef<History[]>([]);
  const modeRequest=useRef<Promise<PreviewMode>|null>(null);
  const loadMode=useCallback(()=>{
    if(modeRequest.current)return modeRequest.current;
    const promise=fetch("/api/ddt",{cache:"no-store"}).then(async response=>{
      if(!response.ok)return "unavailable" as PreviewMode;
      return parsePreviewMode(await response.json()) as PreviewMode;
    }).catch(()=>"unavailable" as PreviewMode).then(value=>{setMode(value);return value;});
    modeRequest.current=promise;
    void promise.finally(()=>{if(modeRequest.current===promise)modeRequest.current=null;});
    return promise;
  },[]);
  useEffect(()=>{if(open)void loadMode();},[open,loadMode]);
  const addQuestion=useCallback(async(question:string,section:string,engagement:"chat"|"explain"="chat")=>{
    const clean=question.trim().slice(0,1000);
    if(!clean||inflight.current)return;
    inflight.current=true;setPending(true);setNotice("");
    const current=++generation.current;
    let userAdded=false;
    const first=sequence.current;sequence.current+=2;
    try{
      const currentMode=await loadMode();
      if(generation.current!==current)return;
      if(currentMode==="unavailable"){setNotice("Preview service unavailable. Please try again later.");return;}
      if(currentMode==="live"&&!accessToken){setNotice("Enter the protected preview access code before sending a message.");return;}
      const prior=engagement==="explain"?[]:history.current.slice(-6);
      if(engagement==="explain")history.current=[];
      setTurns(previous=>[...previous,{id:first,role:"user",text:clean}]);userAdded=true;setDraft("");
      let answer:{text:string;links?:ChatLink[];navigationNotice?:string};
      if(currentMode==="static"){
        const guide=guideReply(clean,section,knowledge);
        answer={text:guide.text,links:guide.link?[{...guide.link,kind:"source"}]:[]};
      }else{
        const response=await fetch("/api/ddt",{method:"POST",headers:{"Content-Type":"application/json",...(currentMode==="live"?{Authorization:"Bearer "+accessToken}:{} )},body:JSON.stringify({section,engagement,question:clean,history:prior}),cache:"no-store",signal:AbortSignal.timeout(55000)});
        const value=await response.json();
        if(generation.current!==current)return;
        if(!response.ok){
          if(currentMode==="beta"&&(value?.error==="budget-exhausted"||value?.error==="beta-ended"||response.status===503)){
            const guide=guideReply(clean,section,knowledge);
            answer={text:"Live beta is paused. Static guide: "+guide.text,links:guide.link?[{...guide.link,kind:"source"}]:[]};
          }else throw new Error(previewErrorMessage(response.status,value?.error));
        }else answer=mapPreviewAnswer(value,knowledge,currentMode);
      }
      if(generation.current!==current)return;
      setTurns(previous=>[...previous,{id:first+1,role:"assistant",...answer}]);
      history.current=[...prior,{role:"user",content:clean},{role:"assistant",content:answer.text.slice(0,1600)}].slice(-6) as History[];
    }catch(error){
      if(generation.current!==current)return;
      const message=error instanceof Error&&(error.message.startsWith("The preview")||error.message.startsWith("DDT has")||error.message.startsWith("That message")||error.message.startsWith("Live or simulated"))?error.message:previewErrorMessage(503,null);
      if(userAdded)setTurns(previous=>[...previous,{id:first+1,role:"assistant",text:message}]);else setNotice(message);
    }finally{
      if(generation.current===current){inflight.current=false;setPending(false);}
    }
  },[accessToken,loadMode]);
  const [footerVisible,setFooterVisible]=useState(false);
  const launcher=useRef<HTMLButtonElement>(null);
  const avatar=useRef<HTMLSpanElement>(null);
  const dismiss=useRef<HTMLButtonElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const tipShown=useRef(false);
  const pathname=usePathname();

  const firstFollow=useCallback(()=>{
    setHasFollowed(true);
    if(tipShown.current)return;
    tipShown.current=true;
    try{
      if(window.localStorage.getItem("doduronbi-agent-tip")==="hide"||
        window.sessionStorage.getItem("doduronbi-agent-tip-seen")==="yes")return;
      window.sessionStorage.setItem("doduronbi-agent-tip-seen","yes");
    }catch{}
    setTipOpen(true);
  },[]);
  useMouseCompanion(avatar,launcher,open,followEnabled,firstFollow);
  useEffect(()=>{
    const viewport=window.matchMedia("(max-width: 700px)");
    const sync=()=>setPhone(viewport.matches);
    sync();viewport.addEventListener("change",sync);
    return ()=>viewport.removeEventListener("change",sync);
  },[]);

  useEffect(()=>{
    try{
      if(window.localStorage.getItem("doduronbi-agent-follow")==="off")setFollowEnabled(false);
    }catch{}
  },[]);
  const changeFollowing=useCallback((next:boolean)=>{
    setFollowEnabled(next);
    try{window.localStorage.setItem("doduronbi-agent-follow",next?"on":"off");}catch{}
  },[]);
  const dismissTip=useCallback(()=>{
    if(neverAgain){
      try{window.localStorage.setItem("doduronbi-agent-tip","hide");}catch{}
    }
    setTipOpen(false);
  },[neverAgain]);
  const captureSection=useCallback(()=>{
    if(pathname==="/writing")return "writing";
    const sections=["top","practice","method","contact"].flatMap(id=>{
      const element=document.getElementById(id);
      if(!element)return [];
      const {top,bottom}=element.getBoundingClientRect();
      return [{id,top,bottom}];
    });
    return selectVisibleSection(sections,window.innerHeight,document.querySelector("header")?.getBoundingClientRect().bottom??0);
  },[pathname]);
  const showExplanation=useCallback(()=>{
    if(inflight.current){dismissTip();setOpen(true);return;}
    const section=captureSection();
    dismissTip();setPinnedSection(section);setOpen(true);
    void addQuestion("Explain this section",section,"explain");
  },[captureSection,dismissTip,addQuestion]);
  const close=useCallback(()=>{
    setOpen(false);setExpanded(false);
    requestAnimationFrame(()=>launcher.current?.focus());
  },[]);
  const togglePreview=()=>{
    if(open){close();return;}
    dismissTip();if(turns.length===1)setPinnedSection(captureSection());
    setExpanded(false);setOpen(true);
  };
  useEffect(()=>{
    if(!hasFollowed||!followEnabled||open)return;
    const onKey=(event:KeyboardEvent)=>{
      // Avoid typing fields, browser/system shortcuts, open dialogs and touch/reduced motion.
      if(event.defaultPrevented||event.repeat||event.isComposing||event.metaKey||event.ctrlKey||event.altKey||!window.matchMedia(FOLLOW_QUERY).matches)return;
      const target=event.target;
      if(target instanceof HTMLElement&&(target.isContentEditable||target.closest("input,textarea,select,[role='textbox'],dialog[open],[role='dialog']")))return;
      if(event.key==="Escape"){
        event.preventDefault();changeFollowing(false);dismissTip();
      }else if(event.key.toLowerCase()==="e"&&!event.shiftKey){
        event.preventDefault();showExplanation();
      }
    };
    document.addEventListener("keydown",onKey);
    return ()=>document.removeEventListener("keydown",onKey);
  },[hasFollowed,followEnabled,open,changeFollowing,dismissTip,showExplanation]);
  useEffect(()=>{
    const footer=document.querySelector("footer");
    if(!footer)return;
    const observer=new IntersectionObserver(([entry])=>setFooterVisible(entry.isIntersecting));
    observer.observe(footer);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{if(open)dismiss.current?.focus();},[open]);
  useEffect(()=>{
    if(open&&transcript.current)transcript.current.scrollTop=transcript.current.scrollHeight;
  },[open,turns,pending]);
  const sendQuestion=(question:string)=>{
    // Only an explicit request to explain this section recaptures the page;
    // ordinary follow-ups keep the existing context pinned.
    if(inflight.current)return;
    const explain=question.trim().toLowerCase().replace(/[?.!]+$/,"")==="explain this section";
    const section=explain?captureSection():pinnedSection;
    if(explain)setPinnedSection(section);
    void addQuestion(question,section,explain?"explain":"chat");
    composer.current?.focus();
  };
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();sendQuestion(draft);
  };
  const resetChat=()=>{
    if(inflight.current)return;
    generation.current++;history.current=[];setNotice("");setTurns([greeting]);setDraft("");setPinnedSection(captureSection());
    composer.current?.focus();
  };
  useEffect(()=>{
    if(!open)return;
    const onKey=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){event.preventDefault();close();return;}
      if(event.key!=="Tab"||!fullScreen||!panel.current)return;
      const stops=Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']")).filter(el=>el.getClientRects().length>0);
      if(!stops.length)return;
      const first=stops[0],last=stops[stops.length-1];
      if(event.shiftKey&&(document.activeElement===first||!panel.current.contains(document.activeElement))){
        event.preventDefault();last.focus();
      }else if(!event.shiftKey&&(document.activeElement===last||!panel.current.contains(document.activeElement))){
        event.preventDefault();first.focus();
      }
    };
    document.addEventListener("keydown",onKey);
    return ()=>document.removeEventListener("keydown",onKey);
  },[open,fullScreen,close]);
  useEffect(()=>{
    if(!open||!fullScreen)return;
    const before=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{document.body.style.overflow=before;};
  },[open,fullScreen]);
  useEffect(()=>{setOpen(false);setExpanded(false);},[pathname]);
  const contact=()=>{setOpen(false);setExpanded(false);};
  return <aside className={s.agentDock} data-footer-visible={footerVisible} data-follow-enabled={followEnabled} data-open={open} data-fullscreen={open&&fullScreen} aria-label="Website assistant preview">
    {tipOpen&&!open&&<div className={s.agentTip} role="region" aria-labelledby="agent-tip-title">
      <div className={s.agentTipTop}><h2 id="agent-tip-title">A little company.</h2><button type="button" onClick={dismissTip} className={s.agentTipClose} aria-label="Close shortcut tip">×</button></div>
      <p>I follow your mouse, but you&apos;re in control.</p>
      <dl className={s.agentShortcutList}>
        <div><dt><kbd>Esc</kbd></dt><dd>Stop following me</dd></div>
        <div><dt><kbd>E</kbd></dt><dd>Explain this section</dd></div>
      </dl>
      <div className={s.agentTipFooter}><label><input type="checkbox" checked={neverAgain} onChange={event=>setNeverAgain(event.target.checked)}/> Don&apos;t show this tip again</label><button type="button" onClick={dismissTip}>Got it</button></div>
    </div>}
    {open&&<div ref={panel} className={s.agentPanel+" "+s.chatPanel+(fullScreen?" "+s.agentPanelExpanded:"")} id="agent-preview" role={fullScreen?"dialog":"region"} aria-modal={fullScreen?true:undefined} aria-labelledby="agent-preview-title">
      <div className={s.chatHeader}>
        <div className={s.chatIdentity}>
          <span className={s.chatAvatar} aria-hidden="true"><Image src="/images/dami-bot.webp" width={42} height={42} alt=""/></span>
          <div><h2 id="agent-preview-title">DDT</h2><span>Dami’s Digital Twin</span></div>
        </div>
        <div className={s.agentWindowActions}>
          <button type="button" className={s.chatIcon} onClick={resetChat} disabled={pending} aria-label="New chat" title="New chat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
          <button type="button" className={s.agentExpand+" "+s.chatIcon} onClick={()=>setExpanded(v=>!v)} aria-label={expanded?"Collapse DDT":"Expand DDT"} aria-pressed={expanded} title={expanded?"Collapse":"Expand"}>
            <svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{expanded?<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>:<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>}</svg>
          </button>
          <button ref={dismiss} type="button" className={s.chatIcon} aria-label="Close assistant preview" onClick={close}>×</button>
        </div>
      </div>
      <div ref={transcript} className={s.chatTranscript} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions text">
        <div className={s.chatThread}>
          {turns.map(turn=><div key={turn.id} className={turn.role==="user"?s.chatUserTurn:s.chatAssistantTurn}>
            {turn.role==="assistant"&&<span className={s.chatSpeaker}>DDT</span>}
            <p>{turn.text}</p>
            {turn.navigationNotice&&<p className={s.chatNavigationNotice}>{turn.navigationNotice}</p>}
            {turn.links?.map(link=><Link key={link.href} href={link.href} className={s.chatSource} onClick={contact}>{link.kind==="navigation"?"Open ":""}{link.title}<span aria-hidden="true">↗</span></Link>)}
          </div>)}
          {pending&&<div className={s.chatAssistantTurn}><span className={s.chatSpeaker}>DDT</span><p role="status">Preparing a response…</p></div>}
        </div>
      </div>
      <div className={s.chatBottom}>
        {mode==="live"&&<label className={s.chatAccess}>Protected preview access code<input type="password" autoComplete="off" spellCheck={false} maxLength={128} value={accessToken} onChange={event=>setAccessToken(event.target.value)} placeholder="Enter access code" disabled={pending}/></label>}
        {mode==="beta"&&<p className={s.chatNotice}>DDT beta · Questions are sent to an AI provider. DDT does not save chats; don’t share personal or confidential information. <Link href="/ddt-privacy" onClick={contact}>Privacy</Link></p>}
        {notice&&<p className={s.chatNotice} role="status">{notice}</p>}
        <div className={s.chatSuggestions} aria-label="Suggested questions">
          {guidePrompts.map(prompt=><button type="button" key={prompt} disabled={pending} onClick={()=>sendQuestion(prompt)}>{prompt}</button>)}
        </div>
        <form className={s.chatComposer} onSubmit={submit}>
          <textarea ref={composer} aria-label="Message DDT" value={draft} maxLength={1000} rows={2} disabled={pending} placeholder="Ask DDT about Dami…" onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();event.currentTarget.form?.requestSubmit();}}}/>
          <button type="submit" className={s.chatSend} disabled={pending||!draft.trim()} aria-label="Send message" title="Send message"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
        </form>
        <div className={s.chatFineprint}><span>{mode==="live"?"Protected preview · Live AI":mode==="beta"?"Public beta · Live AI":mode==="mock"?"Preview simulation · No model calls":mode==="unavailable"?"Preview unavailable":mode===null?"Checking preview status…":"Static responses · Live AI not connected"}</span><button className={s.agentPanelFollow} type="button" onClick={()=>changeFollowing(!followEnabled)}>{followEnabled?"Stop following":"Resume following"}</button></div>
      </div>
    </div>}
    <button ref={launcher} type="button" className={s.agentLauncher} aria-label={open?"Close Dami's Digital Twin preview":"Engage DDT, Dami's Digital Twin"} aria-expanded={open} aria-controls={open?"agent-preview":undefined} onClick={togglePreview}>
      <span ref={avatar} className={s.agentAvatar} aria-hidden="true"><Image src="/images/dami-bot.webp" width={80} height={80} alt="" className={s.agentCharacter}/></span>
      <span className={s.agentChip}><span aria-hidden="true" className={s.agentDot}/>ENGAGE DDT</span>
    </button>
  </aside>;
}
