"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import s from "./client-band.module.css";

const clientLogos=[
  {name:"AND Digital",src:"/images/clients/And Digital 450.png"},
  {name:"TotalEnergies",src:"/images/clients/Energy 450.png"},
  {name:"Lloyds Banking Group",src:"/images/clients/Lloyds Bank.png"},
  {name:"Heineken",src:"/images/clients/Heineken 450.png"},
  {name:"Brightpage",src:"/images/clients/Brightpage Image.png"},
  {name:"Tua",src:"/images/clients/Tua 450.png"},
];
export function ClientBand(){
  const band=useRef<HTMLDivElement>(null);
  const [rotation,setRotation]=useState({slots:[0,1,2,3],step:0});
  const [inView,setInView]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [hovered,setHovered]=useState(false);
  useEffect(()=>{
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync=()=>setReduced(preference.matches);
    sync();preference.addEventListener("change",sync);
    const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:.2});
    if(band.current)observer.observe(band.current);
    return ()=>{preference.removeEventListener("change",sync);observer.disconnect();};
  },[]);
  useEffect(()=>{
    if(reduced||hovered||!inView)return;
    const timer=window.setInterval(()=>{
      if(document.hidden)return;
      setRotation(({slots,step})=>{
        const next=[...slots];
        next[step%4]=(step+4)%clientLogos.length;
        return {slots:next,step:(step+1)%12};
      });
    },3600);
    return ()=>window.clearInterval(timer);
  },[reduced,hovered,inView]);
  const logoImage=(logo:typeof clientLogos[number])=><Image src={encodeURI(logo.src)} alt="" fill sizes="(max-width: 700px) 20vw, 152px" className={s.clientLogo}/>;
  return <div ref={band} className={s.clientBand} role="region" aria-labelledby="client-title" onPointerEnter={e=>{if(e.pointerType==="mouse"||e.pointerType==="pen")setHovered(true);}} onPointerLeave={()=>setHovered(false)}>
    <div className={s.clientLabel}><h2 id="client-title">TEAMS I&apos;VE BUILT WITH</h2></div>
    <ul className={s.clientNames}>{clientLogos.map(logo=><li key={logo.name}>{logo.name}</li>)}</ul>
    <ul className={s.clientRotating} aria-hidden="true">{rotation.slots.map((index,slot)=>{
      const logo=clientLogos[index];
      return <li key={slot}><AnimatePresence initial={false} mode="wait"><motion.div key={logo.name} className={s.clientFade} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:.7,ease:"easeInOut"}}>{logoImage(logo)}</motion.div></AnimatePresence></li>;
    })}</ul>
    <ul className={s.clientStill} aria-hidden="true">{clientLogos.map(logo=><li key={logo.name}>{logoImage(logo)}</li>)}</ul>
  </div>;
}
