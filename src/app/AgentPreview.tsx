"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dockStyles from "./ddt-companion/dock.module.css";
import tipStyles from "./ddt-companion/legacy-tip.module.css";
import windowStyles from "./ddt-companion/chat-window.module.css";
import transcriptStyles from "./ddt-companion/chat-transcript.module.css";
import composerStyles from "./ddt-companion/chat-composer.module.css";
import { selectVisibleSection } from "../lib/ddt/sections.mjs";
import { guidePrompts } from "../lib/ddt/guide.mjs";
import { useMouseCompanion, FOLLOW_QUERY } from "./ddt-companion/useMouseCompanion";
import { useAgentPreviewChat } from "./ddt-companion/useAgentPreviewChat";
import { useAgentPreviewWindow } from "./ddt-companion/useAgentPreviewWindow";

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
  const { turns, draft, setDraft, mode, pending, accessToken, setAccessToken, notice, inflight, addQuestion, clearChat } = useAgentPreviewChat(open);
  const transcript=useRef<HTMLDivElement>(null);
  const composer=useRef<HTMLTextAreaElement>(null);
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
  },[captureSection,dismissTip,addQuestion,inflight]);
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
    clearChat();setPinnedSection(captureSection());
    composer.current?.focus();
  };
  useAgentPreviewWindow({open, fullScreen, pathname, close, setOpen, setExpanded, dismiss, transcript, panel, turns, pending});
  const contact=()=>{setOpen(false);setExpanded(false);};
  return <aside className={dockStyles.agentDock} data-footer-visible={footerVisible} data-follow-enabled={followEnabled} data-open={open} data-fullscreen={open&&fullScreen} aria-label="Website assistant preview">
    {tipOpen&&!open&&<div className={tipStyles.agentTip} role="region" aria-labelledby="agent-tip-title">
      <div className={tipStyles.agentTipTop}><h2 id="agent-tip-title">A little company.</h2><button type="button" onClick={dismissTip} className={tipStyles.agentTipClose} aria-label="Close shortcut tip">×</button></div>
      <p>I follow your mouse, but you&apos;re in control.</p>
      <dl className={tipStyles.agentShortcutList}>
        <div><dt><kbd>Esc</kbd></dt><dd>Stop following me</dd></div>
        <div><dt><kbd>E</kbd></dt><dd>Explain this section</dd></div>
      </dl>
      <div className={tipStyles.agentTipFooter}><label><input type="checkbox" checked={neverAgain} onChange={event=>setNeverAgain(event.target.checked)}/> Don&apos;t show this tip again</label><button type="button" onClick={dismissTip}>Got it</button></div>
    </div>}
    {open&&<div ref={panel} className={windowStyles.agentPanel+" "+windowStyles.chatPanel+(fullScreen?" "+windowStyles.agentPanelExpanded:"")} id="agent-preview" role={fullScreen?"dialog":"region"} aria-modal={fullScreen?true:undefined} aria-labelledby="agent-preview-title">
      <div className={windowStyles.chatHeader}>
        <div className={windowStyles.chatIdentity}>
          <span className={windowStyles.chatAvatar} aria-hidden="true"><Image src="/images/dami-bot.webp" width={42} height={42} alt=""/></span>
          <div><h2 id="agent-preview-title">DDT</h2><span>Dami’s Digital Twin</span></div>
        </div>
        <div className={windowStyles.agentWindowActions}>
          <button type="button" className={windowStyles.chatIcon} onClick={resetChat} disabled={pending} aria-label="New chat" title="New chat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
          <button type="button" className={windowStyles.agentExpand+" "+windowStyles.chatIcon} onClick={()=>setExpanded(v=>!v)} aria-label={expanded?"Collapse DDT":"Expand DDT"} aria-pressed={expanded} title={expanded?"Collapse":"Expand"}>
            <svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{expanded?<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>:<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>}</svg>
          </button>
          <button ref={dismiss} type="button" className={windowStyles.chatIcon} aria-label="Close assistant preview" onClick={close}>×</button>
        </div>
      </div>
      <div ref={transcript} className={transcriptStyles.chatTranscript} role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions text">
        <div className={transcriptStyles.chatThread}>
          {turns.map(turn=><div key={turn.id} className={turn.role==="user"?transcriptStyles.chatUserTurn:transcriptStyles.chatAssistantTurn}>
            {turn.role==="assistant"&&<span className={transcriptStyles.chatSpeaker}>DDT</span>}
            <p>{turn.text}</p>
            {turn.navigationNotice&&<p className={transcriptStyles.chatNavigationNotice}>{turn.navigationNotice}</p>}
            {turn.links?.map(link=><Link key={link.href} href={link.href} className={transcriptStyles.chatSource} onClick={contact}>{link.kind==="navigation"?"Open ":""}{link.title}<span aria-hidden="true">↗</span></Link>)}
          </div>)}
          {pending&&<div className={transcriptStyles.chatAssistantTurn}><span className={transcriptStyles.chatSpeaker}>DDT</span><p role="status">Preparing a response…</p></div>}
        </div>
      </div>
      <div className={composerStyles.chatBottom}>
        {mode==="live"&&<label className={composerStyles.chatAccess}>Protected preview access code<input type="password" autoComplete="off" spellCheck={false} maxLength={128} value={accessToken} onChange={event=>setAccessToken(event.target.value)} placeholder="Enter access code" disabled={pending}/></label>}
        {mode==="beta"&&<p className={composerStyles.chatNotice}>DDT beta · Questions are sent to an AI provider. DDT does not save chats; don’t share personal or confidential information. <Link href="/ddt-privacy" onClick={contact}>Privacy</Link></p>}
        {notice&&<p className={composerStyles.chatNotice} role="status">{notice}</p>}
        <div className={composerStyles.chatSuggestions} aria-label="Suggested questions">
          {guidePrompts.map(prompt=><button type="button" key={prompt} disabled={pending} onClick={()=>sendQuestion(prompt)}>{prompt}</button>)}
        </div>
        <form className={composerStyles.chatComposer} onSubmit={submit}>
          <textarea ref={composer} aria-label="Message DDT" value={draft} maxLength={1000} rows={2} disabled={pending} placeholder="Ask DDT about Dami…" onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();event.currentTarget.form?.requestSubmit();}}}/>
          <button type="submit" className={composerStyles.chatSend} disabled={pending||!draft.trim()} aria-label="Send message" title="Send message"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
        </form>
        <div className={composerStyles.chatFineprint}><span>{mode==="live"?"Protected preview · Live AI":mode==="beta"?"Public beta · Live AI":mode==="mock"?"Preview simulation · No model calls":mode==="unavailable"?"Preview unavailable":mode===null?"Checking preview status…":"Static responses · Live AI not connected"}</span><button className={composerStyles.agentPanelFollow} type="button" onClick={()=>changeFollowing(!followEnabled)}>{followEnabled?"Stop following":"Resume following"}</button></div>
      </div>
    </div>}
    <button ref={launcher} type="button" className={dockStyles.agentLauncher} aria-label={open?"Close Dami's Digital Twin preview":"Engage DDT, Dami's Digital Twin"} aria-expanded={open} aria-controls={open?"agent-preview":undefined} onClick={togglePreview}>
      <span ref={avatar} className={dockStyles.agentAvatar} aria-hidden="true"><Image src="/images/dami-bot.webp" width={80} height={80} alt="" className={dockStyles.agentCharacter}/></span>
      <span className={dockStyles.agentChip}><span aria-hidden="true" className={dockStyles.agentDot}/>ENGAGE DDT</span>
    </button>
  </aside>;
}
