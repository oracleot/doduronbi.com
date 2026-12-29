"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Gauge, Pause, Play } from "lucide-react";
import s from "./home/harness.module.css";

// The same five photographic plate cutouts and source geometry used in PR 8.
const SOURCE = [
  { x:203, y:9, w:571, h:218 },
  { x:208, y:225, w:555, h:174 },
  { x:219, y:397, w:517, h:197 },
  { x:214, y:587, w:543, h:184 },
  { x:205, y:767, w:551, h:214 },
];
const BOX = { x:200, y:6, w:577, h:978 };
const STAGES = ["Discover","Specify","Build","Verify","Ship & learn"];
const SPEEDS = [1,2,0.5] as const;
const pct = (v:number, of:number) => `${(v/of*100).toFixed(3)}%`;

export function HarnessStack() {
  const box = useRef<HTMLDivElement>(null);
  const [desktop,setDesktop] = useState(false);
  const [reduced,setReduced] = useState(false);
  const [visible,setVisible] = useState(false);
  const [active,setActive] = useState(0);
  const [userPlaying,setUserPlaying] = useState<boolean|null>(null);
  const [speedIndex,setSpeedIndex] = useState(0);
  const speed = SPEEDS[speedIndex];
  const nextSpeed = SPEEDS[(speedIndex+1)%SPEEDS.length];
  const playing = userPlaying ?? !reduced;

  useEffect(()=>{
    const width=window.matchMedia("(min-width: 851px)");
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>{setDesktop(width.matches);setReduced(motion.matches);};
    sync();
    width.addEventListener("change",sync);
    motion.addEventListener("change",sync);
    return ()=>{width.removeEventListener("change",sync);motion.removeEventListener("change",sync);};
  },[]);
  useEffect(()=>{
    if(!desktop||!box.current)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.25});
    observer.observe(box.current);
    return ()=>observer.disconnect();
  },[desktop]);
  useEffect(()=>{
    if(!desktop||!visible||!playing)return;
    const timer=window.setInterval(()=>{
      if(!document.hidden)setActive(i=>(i+1)%SOURCE.length);
    },3200/speed);
    return ()=>window.clearInterval(timer);
  },[desktop,visible,playing,speed]);

  // Avoid loading the photographic assets or running the timer on mobile.
  if(!desktop)return null;
  return <div ref={box} className={s.harnessAnimation} role="group" aria-label="Five-stage development workflow animation">
    <span className={s.harnessStage} aria-hidden="true">{String(active+1).padStart(2,"0")} / {STAGES[active].toUpperCase()}</span>
    <div className={s.harnessControls}>
      <button type="button" aria-label={playing?"Pause stage animation":"Play stage animation"} onClick={()=>setUserPlaying(!playing)}>
        {playing?<Pause size={16} aria-hidden="true"/>:<Play size={16} aria-hidden="true"/>}
      </button>
      <button type="button" aria-label={`Playback speed ${speed} times; change to ${nextSpeed} times`} onClick={()=>setSpeedIndex(i=>(i+1)%SPEEDS.length)}>
        <Gauge size={16} aria-hidden="true"/><span>{speed}×</span>
      </button>
    </div>
    <div className={s.harnessPlates} aria-hidden="true">
      {SOURCE.map((r,i)=> <div key={i} className={s.harnessPlate} data-active={active===i}
        style={{left:pct(r.x-BOX.x,BOX.w),top:pct(r.y-BOX.y,BOX.h),width:pct(r.w,BOX.w),height:pct(r.h,BOX.h),zIndex:SOURCE.length-i}}>
        <Image src={`/images/home-stack/plate-${i+1}.webp`} alt="" width={r.w} height={r.h} unoptimized draggable={false}/>
      </div>)}
    </div>
  </div>;
}
