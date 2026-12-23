"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "./intent.module.css";

function PortraitStudy() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const [amount,setAmount] = useState(0);
  const [ready,setReady] = useState(false);
  const setDisorder=(value:number)=>{
    const next=Math.max(0,Math.min(100,Math.round(value)));
    target.current=next/100;
    setAmount(next);
  };
  useEffect(()=>{
    const el=canvas.current;
    if(!el)return;
    const ctx=el.getContext("2d");
    if(!ctx)return;
    const illustration=new window.Image();
    illustration.src="/images/intent-portrait.png";
    let raf=0,width=0,height=0,value=0,previous=0,last=-1,disposed=false,loaded=false,lastPaint=0;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    const resize=()=>{
      const rect=el.getBoundingClientRect();
      const ratio=Math.min(window.devicePixelRatio||1,2);
      width=rect.width;height=rect.height;
      el.width=Math.round(width*ratio);el.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);last=-1;
    };
    const observer=new ResizeObserver(resize);observer.observe(el);resize();

    // Continuous image-space displacement and grading. The silhouette stays whole,
    // but over-aggressive local retouching and colour decisions destroy the balance.
    const n=512, count=n*n;
    const source=document.createElement("canvas");source.width=n;source.height=n;
    const sourceCtx=source.getContext("2d",{willReadFrequently:true});
    const processed=document.createElement("canvas");processed.width=n;processed.height=n;
    const outCtx=processed.getContext("2d");
    if(!sourceCtx||!outCtx){observer.disconnect();return;}
    let sharp:Uint8ClampedArray,soft:Uint8ClampedArray;
    const output=outCtx.createImageData(n,n);
    const dx=new Float32Array(count),dy=new Float32Array(count),face=new Float32Array(count),mask=new Float32Array(count);
    const bell=(x:number,y:number,cx:number,cy:number,sx:number,sy:number)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
    const clamp=(v:number,min=0,max=255)=>Math.max(min,Math.min(max,v));
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,u=x/n,v=y/n;
      const leftEye=bell(u,v,.388,.29,.09,.065),rightEye=bell(u,v,.542,.287,.087,.064);
      const mouth=bell(u,v,.475,.445,.12,.09),cheek=bell(u,v,.48,.355,.21,.25);
      // Mismatched eye sizes, a slight uneven lift, and an over-slimmed cheek.
      // The smooth fields prevent seams, glitches or disjointed features.
      dx[i]=n*((u-.388)*leftEye*.36-(u-.542)*rightEye*.48+(u-.475)*mouth*.25+(u-.47)*cheek*.26);
      dy[i]=n*((v-.29)*leftEye*.22-(v-.287)*rightEye*.32+rightEye*.023-leftEye*.013+(v-.445)*mouth*.16);
      face[i]=bell(u,v,.47,.35,.19,.23);
      mask[i]=bell(u,v,.49,.24,.32,.44);
    }
    const grade=(z:number)=>{
      const data=output.data, warp=z*z*.7;
      const contrast=1+z*.53;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=y*n+x,d=i*4;
        const sx=clamp(x+dx[i]*warp,0,n-1.001),sy=clamp(y+dy[i]*warp,0,n-1.001);
        const xi=Math.floor(sx),yi=Math.floor(sy),fx=sx-xi,fy=sy-yi;
        const a=(yi*n+xi)*4,b=a+4,c=a+4*n,e=c+4;
        const w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy;
        const sample=(channel:number)=>sharp[a+channel]*w0+sharp[b+channel]*w1+sharp[c+channel]*w2+sharp[e+channel]*w3;
        const blur=(channel:number)=>soft[a+channel]*w0+soft[b+channel]*w1+soft[c+channel]*w2+soft[e+channel]*w3;
        const smoothing=face[i]*z*.58;
        let r=sample(0),g=sample(1),b0=sample(2);
        r+=(blur(0)-r)*smoothing;g+=(blur(1)-g)*smoothing;b0+=(blur(2)-b0)*smoothing;
        const l=r*.2126+g*.7152+b0*.0722;
        const lift=(l/255)**2*z;
        const tone=(l-112)*contrast+112+lift*32+face[i]*z*10-mask[i]*z*7;
        r=tone;g=tone;b0=tone;
        // Hard clipping is characteristic of over-contrast and an excessive colour cast.
        // Keep natural image edges while the grading loses tonal separation.
        data[d]=clamp(r);data[d+1]=clamp(g);data[d+2]=clamp(b0);data[d+3]=sample(3);
      }
      outCtx.putImageData(output,0,0);
    };

    const draw=(now:number)=>{
      if(disposed)return;
      const elapsed=Math.min((now-previous)/1000,.04);previous=now;
      value=reduce.matches?target.current:value+(target.current-value)*Math.min(elapsed*5.8,1);
      if(Math.abs(value-target.current)<.001)value=target.current;
      if(width&&height&&loaded&&Math.abs(last-value)>.0005&&(now-lastPaint>29||value===target.current)){
        last=value;lastPaint=now;
        const size=Math.min(width,height)*.98,left=(width-size)/2,top=(height-size)/2;
        ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=true;
        if(value<.001){
          ctx.drawImage(illustration,left,top,size,size);
        }else{
          grade(value);
          ctx.drawImage(processed,left,top,size,size);
        }
      }
      raf=requestAnimationFrame(draw);
    };
    illustration.decode().then(()=>{
      if(disposed)return;
      sourceCtx.drawImage(illustration,0,0,n,n);
      sharp=sourceCtx.getImageData(0,0,n,n).data;
      sourceCtx.clearRect(0,0,n,n);sourceCtx.filter="blur(4.5px)";
      sourceCtx.drawImage(illustration,0,0,n,n);sourceCtx.filter="none";
      soft=sourceCtx.getImageData(0,0,n,n).data;
      loaded=true;setReady(true);last=-1;raf=requestAnimationFrame(draw);
    }).catch(()=>{});
    return ()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();};
  },[]);
  return <div className={s.object}>
    <div className={s.objectTop}><span>PORTRAIT STUDY / 001</span><span>INTENT → EXECUTION</span></div>
    <div className={s.artFrame+" "+s.portraitFrame}>
      <div className={s.reticle} aria-hidden="true"><i/><i/><i/><i/></div>
      <div className={s.circle} aria-hidden="true"/><div className={s.portraitHalo} aria-hidden="true"/><span className={s.axisX} aria-hidden="true">X</span><span className={s.axisY} aria-hidden="true">Y</span>
      {!ready&&<div className={s.portraitFallback}><Image src="/images/intent-portrait.png" alt="Illustrated portrait of Damilola Oduronbi" fill sizes="(max-width: 700px) 90vw, 45vw" priority style={{objectFit:"contain"}}/></div>}
      <canvas ref={canvas} aria-label="A portrait transformation of Damilola Oduronbi, shifting from an overprocessed edit to a carefully balanced illustration." className={s.portraitCanvas}/>
      <span className={s.artNumber} aria-hidden="true">{String(100-amount).padStart(3,"0")}.</span>
      <div className={s.artCaption}><span className={s.spark}>✳</span>{amount===0?"ILLUSTRATED OUTPUT":amount===100?"OVERPROCESSED OUTPUT":"REFINING THE EDIT"}<br/>FIG. 01 / THE HUMAN IN THE LOOP</div>
    </div>
    <div className={s.controls}>
      <button type="button" onClick={()=>setDisorder(amount<50?100:0)} aria-pressed={amount===0} className={s.formButton}><span className={s.statusMark}/>{amount<50?"Introduce disorder":"Refine the portrait"} <span>↗</span></button>
    </div>
    <label className={s.disorderControl}><span>PRECISION</span><input type="range" aria-label="Portrait disorder" min="0" max="100" value={amount} onChange={e=>setDisorder(Number(e.target.value))}/><span>CHAOS</span></label>
    <p className={s.formNote}>{amount===0?"The right constraints make creative work coherent.":amount===100?"Clipped highlights. Crushed shadows. Misguided retouching.":"Adjusting the strength of misguided edits, one continuous portrait."}</p>
  </div>;
}

const CONTACT="mailto:doduronbi@gmail.com";
const RESUME="https://docs.google.com/document/d/11x_aKqKuolZj3bCXA-_XicOJwGEV8d3d2NvB3nzw8XQ";
function Chapter({number,title}:{number:string;title:string}){
  return <div className={s.chapter}><span>({number})</span><span>{title}</span><span className={s.chapterLine}/></div>;
}
export default function Home(){
  const [speaker,setSpeaker]=useState("DAMILOLA ODURONBI");
  const [role,setRole]=useState("PRODUCT DEVELOPER");
  const [visible,setVisible]=useState(true);
  const [shade,setShade]=useState(185);
  const channel=shade.toString(16).padStart(2,"0");
  const accent="#"+channel+channel+channel;
  const v=shade/255;
  const luminance=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
  const accentText=luminance>.179?"#151515":"#ffffff";
  const [theme,setTheme]=useState<"light"|"dark"|null>(null);
  const choice=useRef<"light"|"dark"|null>(null);
  useEffect(()=>{
    const system=window.matchMedia("(prefers-color-scheme: dark)");
    try{
      const stored=window.localStorage.getItem("doduronbi-theme");
      if(stored==="light"||stored==="dark")choice.current=stored;
    }catch{}
    const sync=()=>setTheme(choice.current??(system.matches?"dark":"light"));
    sync();system.addEventListener("change",sync);
    return ()=>system.removeEventListener("change",sync);
  },[]);
  const toggleTheme=()=>{
    const current=theme??(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
    const next=current==="dark"?"light":"dark";
    choice.current=next;setTheme(next);
    try{window.localStorage.setItem("doduronbi-theme",next);}catch{}
  };
  return <main className={s.root} data-theme={theme??undefined}>
    <section className={s.hero} id="top">
      <header className={s.header}><a className={s.wordmark} href="#top" aria-label="Damilola Oduronbi, home"><span className={s.logo}>D<span>O</span>.</span><span>DAMILOLA<br/>ODURONBI</span></a><nav aria-label="Main navigation"><a href="#work">The work <sup>02</sup></a><a href="#method">The thinking <sup>03</sup></a><a href="#contact">Say hello <span>↗</span></a></nav><div className={s.headerEnd}><button type="button" className={s.themeButton} onClick={toggleTheme} aria-label={theme==="light"?"Switch to dark theme":theme==="dark"?"Switch to light theme":"Toggle light or dark theme"}><svg className={s.sunIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg className={s.moonIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20.5 14.1A8.8 8.8 0 0 1 9.9 3.5 9 9 0 1 0 20.5 14.1Z"/></svg><span className={s.lightLabel}>Light</span><span className={s.darkLabel}>Dark</span></button><span className={s.location}>EDINBURGH · UK<br/>DESIGN × ENGINEERING</span></div></header>
      <div className={s.heroBody}>
        <div className={s.intro}><div className={s.kicker}><span>✳</span> HUMAN JUDGEMENT. MACHINE SPEED.</div>
          <h1>Making<br/>complexity<br/><em>behave.</em></h1>
          <div className={s.introFooter}><p>I&apos;m Damilola, a product developer working where AI engineering, thoughtful design and reliable software meet.</p><a href="#work" className={s.down} aria-label="Explore the work">↓</a></div>
        </div>
        <PortraitStudy />
      </div>
      <div className={s.heroFoot}><span>01 / THE SHAPE OF INTENT</span><span>Illustrated portrait · interactive reconstruction.</span><a href="#work">Explore ↓</a></div>
    </section>
    <section className={s.work} id="work">
      <Chapter number="02" title="GOOD WORK, NOT JUST GOOD WORDS"/>
      <div className={s.workTitle}><h2>Show the<br/><em>thinking.</em></h2><div><p>Some of my most involved client work is private. So here are things you can actually inspect, explore and try.</p><span>PUBLIC WORK · SELECTED</span></div></div>
      <article className={s.agent}>
        <div className={s.agentArt}>
          <div className={s.agentMeta}><span>01 / SOFTWARE SYSTEMS</span><span>AGENTVERSE ↗</span></div>
          <div className={s.agentTypography} aria-hidden="true">AGENT<span>VERSE.</span></div>
          <div className={s.screenshot}><Image src="/images/agentverse-preview-dark.jpg" alt="Public AgentVerse interface showing a developer lesson with agents and task context." width={1500} height={950} sizes="(max-width: 700px) 93vw, 75vw" /></div>
          <span className={s.agentStamp}>Open<br/>source<br/>✳</span>
        </div>
        <div className={s.projectInfo}><div><h3>AgentVerse</h3><span>AI AGENTS / LEARNING / SOFTWARE</span></div><p>An open-source environment for exploring multi-agent software workflows. Its public example uses scripted agents, project context and verification to make the work visible instead of hiding it behind chat.</p><a className={s.outLink} href="https://github.com/oracleot/agentverse" target="_blank" rel="noreferrer">Inspect the source <span>↗</span></a></div>
      </article>
      <article className={s.broadcast}>
        <div className={s.broadcastVisual}>
          <div className={s.broadcastTop}><span>02 / LIVE INTERFACE</span><span><b/> ON AIR · DEMO</span></div>
          <div className={s.broadcastStage}><div className={s.stageGrid}/><div className={s.stageTitle}>LIVE<span>DESIGN</span></div><div className={s.liveCorner}>▮ LIVE</div><div className={s.caption} style={{opacity:visible?1:0,borderColor:accent}}><strong>{speaker||"SPEAKER NAME"}</strong><span style={{background:accent,color:accentText}}>{role||"ROLE"}</span></div></div>
          <div className={s.liveControls}><label>On-screen name<input value={speaker} maxLength={35} onChange={e=>setSpeaker(e.target.value)}/></label><label>Role<input value={role} maxLength={35} onChange={e=>setRole(e.target.value)}/></label><label className={s.tint}>Shade<input aria-label="Lower-third shade" type="range" min="0" max="255" value={shade} onChange={e=>setShade(Number(e.target.value))}/></label><button type="button" onClick={()=>setVisible(!visible)}>{visible?"Hide title":"Show title"}</button></div>
        </div>
        <div className={s.projectInfo}><div><h3>Live broadcast tools</h3><span>PRODUCT DESIGN / REAL-TIME UI</span></div><p>Software for the person behind the production, not just the audience. This playable illustration is inspired by my open-source OBS ministering widget; the original handles local browser-based lower thirds.</p><a className={s.outLink} href="https://github.com/oracleot/obs-ministering-widget" target="_blank" rel="noreferrer">Inspect the source <span>↗</span></a></div>
      </article>
    </section>
    <section className={s.method} id="method"><Chapter number="03" title="THE THINKING BEHIND THE BUILD"/><div className={s.methodHead}><span>AI IS A MATERIAL.<br/>NOT A SUBSTITUTE FOR TASTE.</span><h2>Better<br/>harness.<br/><em>Better work.</em></h2></div>
      <div className={s.manifesto}><div className={s.manifestoIntro}><span>MY ENGINEERING PRINCIPLE</span><p>Make the right action easier than the wrong one. Then verify the result.</p></div><ol><li><span>01</span><div><h3>Specify the outcome.</h3><p>Turn fuzzy goals into observable requirements before handing work to an agent.</p></div></li><li><span>02</span><div><h3>Design the environment.</h3><p>Give models the context, tools and constraints they need. Remove instructions that only add friction.</p></div></li><li><span>03</span><div><h3>Measure, don&apos;t assume.</h3><p>Compare skills and harnesses on actual tasks against a baseline. Quality first, then cost and speed.</p></div></li><li><span>04</span><div><h3>Craft the last mile.</h3><p>Software is only as good as the experience it delivers. Test the real user path, not just the code.</p></div></li></ol></div>
      <a href="https://github.com/oracleot/skills" target="_blank" rel="noreferrer" className={s.methodLink}>Explore my public agent skills repository <span>↗</span></a>
    </section>
    <footer id="contact" className={s.contact}><Chapter number="04" title="MAKE SOMETHING THAT MATTERS"/><div className={s.contactBody}><div><p>HAVE AN INTERESTING PROBLEM?</p><h2>Let&apos;s make<br/><em>it work.</em></h2><a className={s.email} href={CONTACT}>doduronbi@gmail.com <span>↗</span></a></div><div className={s.portrait}><Image src="/images/moi.jpeg" alt="Damilola Oduronbi" fill sizes="(max-width: 700px) 32vw, 20vw" style={{objectFit:"cover"}}/><span>DAMILOLA ODURONBI<br/>PRODUCT DEVELOPER</span></div></div><div className={s.footerLinks}><a href="https://github.com/oracleot" target="_blank" rel="noreferrer">GitHub ↗</a><a href="https://linkedin.com/in/doduronbi" target="_blank" rel="noreferrer">LinkedIn ↗</a><a href={RESUME} target="_blank" rel="noreferrer">Résumé ↗</a><a href="#top">Back to top ↑</a></div></footer>
  </main>;
}
