"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "./portrait.module.css";
import guides from "./portrait-guides.module.css";
import controls from "./portrait-controls.module.css";
import { usePortraitCanvas } from "./usePortraitCanvas";

export function PortraitStudy() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const [amount,setAmount] = useState(0);
  const [ready,setReady] = useState(false);
  const [playing,setPlaying] = useState(false);
  const currentValue=useRef(0);
  const invalidate=useRef<()=>void>(()=>{});
  const setDisorder=useCallback((value:number)=>{
    const next=Math.max(0,Math.min(100,Math.round(value)));
    target.current=next/100;
    setAmount(next);
    invalidate.current();
  },[]);
  const manualDisorder=(value:number)=>{
    setPlaying(false);
    setDisorder(value);
  };
  const togglePlayback=()=>{
    if(playing){
      setDisorder(currentValue.current*100);
      setPlaying(false);
    }else{
      setPlaying(true);
    }
  };
  useEffect(()=>{
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    const respectMotion=()=>{if(reduce.matches)setPlaying(false);};
    respectMotion();
    reduce.addEventListener("change",respectMotion);
    return ()=>reduce.removeEventListener("change",respectMotion);
  },[]);
  useEffect(()=>{
    if(!ready||!playing)return;
    let direction=target.current>=.99?-1:1;
    let holdUntil=performance.now()+1200;
    let inView=true;
    const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;});
    if(canvas.current)observer.observe(canvas.current);
    const timer=window.setInterval(()=>{
      if(!inView||document.hidden||performance.now()<holdUntil)return;
      const next=Math.max(0,Math.min(100,Math.round(target.current*100)+direction*4));
      setDisorder(next);
      if(next===0||next===100){
        direction*=-1;
        holdUntil=performance.now()+(next===0?2500:1300);
      }
    },110);
    return ()=>{window.clearInterval(timer);observer.disconnect();};
  },[ready,playing,setDisorder]);
  usePortraitCanvas(canvas, target, currentValue, invalidate, setReady);
  return <div className={s.object}>
    <div className={s.objectTop}><span>PORTRAIT STUDY / 001</span><span>INTENT → EXECUTION</span></div>
    <div className={s.artFrame+" "+s.portraitFrame}>
      <div className={guides.reticle} aria-hidden="true"><i/><i/><i/><i/></div>
      <div className={guides.circle} aria-hidden="true"/><div className={s.portraitHalo} aria-hidden="true"/><span className={guides.axisX} aria-hidden="true">X</span><span className={guides.axisY} aria-hidden="true">Y</span>
      {!ready&&<div className={s.portraitFallback}><Image src="/images/intent-portrait.png" alt="Illustrated portrait of Damilola Oduronbi" unoptimized fill sizes="(max-width: 700px) 90vw, 45vw" priority style={{objectFit:"contain"}}/></div>}
      <canvas ref={canvas} aria-hidden={!ready} aria-label="A portrait transformation of Damilola Oduronbi, shifting from an overprocessed edit to a carefully balanced illustration." className={s.portraitCanvas}/>
      <span className={s.artNumber} aria-hidden="true">{String(100-amount).padStart(3,"0")}.</span>
      <div className={s.artCaption}>{amount===0?"ILLUSTRATED OUTPUT":amount===100?"OVERPROCESSED OUTPUT":"REFINING THE EDIT"}<br/>FIG. 01 / THE HUMAN IN THE LOOP</div>
    </div>
    <div className={controls.controls}>
      <button type="button" onClick={()=>manualDisorder(amount<50?100:0)} className={controls.formButton}><span className={controls.statusMark}/>{amount<50?"Introduce disorder":"Refine the portrait"} <span>↗</span></button>
      <button type="button" className={controls.pause} onClick={togglePlayback} aria-label={playing?"Pause portrait autoplay":"Play portrait autoplay"}>
        {playing?<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3" width="3" height="10"/><rect x="9" y="3" width="3" height="10"/></svg>:<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M5 2.5 13 8 5 13.5Z"/></svg>}
        <span>{playing?"Pause":"Play"}</span>
      </button>
    </div>
    <label className={controls.disorderControl}><span>PRECISION</span><input type="range" aria-label="Portrait disorder" min="0" max="100" value={amount} onChange={e=>manualDisorder(Number(e.target.value))}/><span>CHAOS</span></label>
    <p className={controls.formNote}>{amount===0?"The right constraints keep the portrait balanced.":amount===100?"Clipped highlights. Crushed shadows. Misguided retouching.":"The same portrait with more or less aggressive edits."}</p>
  </div>;
}
