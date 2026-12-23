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
    const photograph=new window.Image();
    illustration.src="/images/intent-portrait.png";
    photograph.src="/images/moi.jpeg";
    let raf=0,width=0,height=0,value=0,previous=0,last=-1,disposed=false,loaded=false;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    const resize=()=>{
      const rect=el.getBoundingClientRect();
      const ratio=Math.min(window.devicePixelRatio||1,2);
      width=rect.width;height=rect.height;
      el.width=Math.round(width*ratio);el.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);last=-1;
    };
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    const random=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
    const draw=(now:number)=>{
      if(disposed)return;
      const elapsed=Math.min((now-previous)/1000,.04);previous=now;
      value=reduce.matches?target.current:value+(target.current-value)*Math.min(elapsed*7,1);
      if(Math.abs(value-target.current)<.0008)value=target.current;
      if(width && height && loaded && Math.abs(last-value)>.0005){
        last=value;
        const size=Math.min(width,height)*.98, left=(width-size)/2, top=(height-size)/2;
        ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=true;
        if(value<.001){
          ctx.drawImage(illustration,left,top,size,size);
        } else {
          const cols=12,rows=12,tile=size/cols;
          for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
            const index=row*cols+col, rx=random(index+1),ry=random(index+141),rr=random(index+401);
            const stagger=Math.max(0,Math.min(1,(value-(rx*.30))/.70));
            const spread=stagger*stagger;
            const x=left+col*tile+(rx-.5)*size*.35*spread+(rr>.83?size*.14*spread:0);
            const y=top+row*tile+(ry-.5)*size*.27*spread;
            const turn=(rr-.5)*.88*spread;
            const factor=1+(rr-.5)*.6*spread;
            const w=tile*factor,h=tile*factor;
            ctx.save();ctx.translate(x+tile/2,y+tile/2);ctx.rotate(turn);
            ctx.globalAlpha=1-stagger*.88;
            ctx.drawImage(illustration,col/cols*illustration.naturalWidth,row/rows*illustration.naturalHeight,illustration.naturalWidth/cols,illustration.naturalHeight/rows,-w/2,-h/2,w+.4,h+.4);
            if(stagger>.001){
              ctx.globalAlpha=stagger*.95;
              ctx.drawImage(photograph,col/cols*photograph.naturalWidth,row/rows*photograph.naturalHeight,photograph.naturalWidth/cols,photograph.naturalHeight/rows,-w/2,-h/2,w,h);
              if(rr>.82){ctx.globalAlpha=spread*.68;ctx.fillStyle=ry>.5?"#f16a35":"#f4ead8";ctx.fillRect(-w/2,-h/2,w,h*.15);}
              if(ry>.96){ctx.globalAlpha=spread*.60;ctx.strokeStyle="#f4ead8";ctx.lineWidth=.6;ctx.strokeRect(-w/2,-h/2,w,h);}
            }
            ctx.restore();
          }
          if(value>.08){
            ctx.save();ctx.globalAlpha=value*.45;ctx.strokeStyle="#f16a35";ctx.lineWidth=1;
            for(let i=0;i<7;i++){const y=top+size*random(i+94);const x=left+size*random(i+70);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+size*.15*random(i+123),y);ctx.stroke();}
            ctx.restore();
          }
        }
      }
      raf=requestAnimationFrame(draw);
    };
    Promise.all([illustration.decode(),photograph.decode()]).then(()=>{
      if(disposed)return;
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
      <canvas ref={canvas} aria-label="A portrait transformation of Damilola Oduronbi, shifting from a disordered photograph to a carefully illustrated cartoon." className={s.portraitCanvas}/>
      <span className={s.artNumber} aria-hidden="true">{String(100-amount).padStart(3,"0")}.</span>
      <div className={s.artCaption}><span className={s.spark}>✳</span>{amount===0?"ILLUSTRATED OUTPUT":amount===100?"UNCONSTRAINED OUTPUT":"RESOLVING FORM"}<br/>FIG. 01 / THE HUMAN IN THE LOOP</div>
    </div>
    <div className={s.controls}>
      <button type="button" onClick={()=>setDisorder(amount<50?100:0)} aria-pressed={amount===0} className={s.formButton}><span className={s.statusMark}/>{amount<50?"Introduce disorder":"Refine the portrait"} <span>↗</span></button>
    </div>
    <label className={s.disorderControl}><span>PRECISION</span><input type="range" aria-label="Portrait disorder" min="0" max="100" value={amount} onChange={e=>setDisorder(Number(e.target.value))}/><span>CHAOS</span></label>
    <p className={s.formNote}>{amount===0?"The right constraints make creative work coherent.":amount===100?"Without direction, even the right input can become the wrong output.":"Same input. Different constraints. A different result."}</p>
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
  const [accent,setAccent]=useState("#ef692e");
  const rgb=[1,3,5].map(i=>parseInt(accent.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  const accentText=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?"#130c16":"#ffffff";
  return <main className={s.root}>
    <section className={s.hero} id="top">
      <header className={s.header}><a className={s.wordmark} href="#top" aria-label="Damilola Oduronbi, home"><span className={s.logo}>D<span>O</span>.</span><span>DAMILOLA<br/>ODURONBI</span></a><nav aria-label="Main navigation"><a href="#work">The work <sup>02</sup></a><a href="#method">The thinking <sup>03</sup></a><a href="#contact">Say hello <span>↗</span></a></nav><span className={s.location}>EDINBURGH · UK<br/>DESIGN × ENGINEERING</span></header>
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
          <div className={s.liveControls}><label>On-screen name<input value={speaker} maxLength={35} onChange={e=>setSpeaker(e.target.value)}/></label><label>Role<input value={role} maxLength={35} onChange={e=>setRole(e.target.value)}/></label><label className={s.tint}>Tint<input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label><button type="button" onClick={()=>setVisible(!visible)}>{visible?"Hide title":"Show title"}</button></div>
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
