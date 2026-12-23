"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import s from "./intent.module.css";

type Point = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b-a)*t;
const TAU = Math.PI*2;
const N = 116;
const M = 12;
const normalize = (p: Point): Point => {
  const length = Math.hypot(...p) || 1;
  return [p[0]/length,p[1]/length,p[2]/length];
};
const cross = (a: Point,b: Point): Point => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function spine(t:number, order:number): Point {
  const a = 1.24 + .45*Math.cos(3*t);
  const x = a*Math.cos(2*t), y = a*Math.sin(2*t), z = .47*Math.sin(3*t);
  return [mix(x*.84+.28*Math.sin(7*t), x, order),mix(y*.82+.28*Math.cos(5*t),y,order),mix(z+.45*Math.sin(11*t),z,order)];
}

function Sculpture() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pose = useRef({x:.5,y:-.7,t:.88, target:1, drag:false, px:0, py:0, animate:true});
  const [ordered,setOrdered] = useState(true);
  const [paused,setPaused] = useState(false);
  useEffect(() => {
    const el=canvas.current;
    if (!el) return;
    const ctx=el.getContext("2d");
    if (!ctx) return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let width=0,height=0,frame=0,previous=0,onscreen=true;
    if (reduced.matches) { pose.current.animate=false;setPaused(true); }
    const seen=new IntersectionObserver(entries=>{onscreen=entries[0]?.isIntersecting??true;});
    seen.observe(el);
    const resize=()=>{
      const rect=el.getBoundingClientRect();
      const ratio=Math.min(window.devicePixelRatio || 1,2);
      width=rect.width; height=rect.height;
      el.width=Math.round(width*ratio);el.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    };
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    const draw=(now:number)=>{
      const p=pose.current;
      const dt=Math.min((now-previous)/1000,.035);previous=now;
      if (!onscreen) {frame=requestAnimationFrame(draw);return;}
      if(p.animate&&!p.drag) p.y+=dt*.145;
      p.t=reduced.matches?p.target:mix(p.t,p.target,Math.min(dt*5,1));
      ctx.clearRect(0,0,width,height);
      const scale=Math.min(width,height)*.22,cx=width*.5,cy=height*.5;
      const cyaw=Math.cos(p.y),syaw=Math.sin(p.y),cp=Math.cos(p.x),sp=Math.sin(p.x);
      const rotate=(v:Point):Point=>{
        const a=v[0]*cyaw+v[2]*syaw,b=-v[0]*syaw+v[2]*cyaw;
        return [a,v[1]*cp-b*sp,v[1]*sp+b*cp];
      };
      const projected=(v:Point):Point=>{
        const r=rotate(v),perspective=5.7/(5.7-r[2]);
        return [cx+r[0]*scale*perspective,cy-r[1]*scale*perspective,r[2]];
      };
      const vertices:Point[][]=[];
      const normals:Point[][]=[];
      for(let i=0;i<N;i++){
        const t=i/N*TAU, center=spine(t,p.t), before=spine(t-.001,p.t),after=spine(t+.001,p.t);
        const tangent=normalize([after[0]-before[0],after[1]-before[1],after[2]-before[2]]);
        const radial=normalize(cross(tangent,[0,0,1]));
        const normal=normalize(cross(tangent,radial));
        const twist=t*1.5+.28*Math.sin(3*t);
        const row:Point[]=[], normRow:Point[]=[];
        for(let j=0;j<M;j++){
          const v=j/M*TAU, a=v+twist;
          const r=.34*(1+.1*Math.sin(3*t));
          const dir:Point=[radial[0]*Math.cos(a)+normal[0]*Math.sin(a),radial[1]*Math.cos(a)+normal[1]*Math.sin(a),radial[2]*Math.cos(a)+normal[2]*Math.sin(a)];
          normRow.push(rotate(dir));
          row.push(projected([center[0]+dir[0]*r,center[1]+dir[1]*r,center[2]+dir[2]*r]));
        }
        vertices.push(row);normals.push(normRow);
      }
      const faces:{v:Point[],depth:number,light:number,idx:number,rib:boolean}[]=[];
      for(let i=0;i<N;i++)for(let j=0;j<M;j++){
        const next=(i+1)%N,k=(j+1)%M;
        const v=[vertices[i][j],vertices[next][j],vertices[next][k],vertices[i][k]];
        const n=normals[i][j], light=Math.max(0,n[0]*-.4+n[1]*.65+n[2]*.7);
        faces.push({v,depth:v.reduce((a,b)=>a+b[2],0)/4,light,idx:i,rib:j===0||j===M/2});
      }
      faces.sort((a,b)=>a.depth-b.depth);
      for(const face of faces){
        const {v,light,idx,rib}=face;
        ctx.beginPath();ctx.moveTo(v[0][0],v[0][1]);for(let k=1;k<4;k++)ctx.lineTo(v[k][0],v[k][1]);ctx.closePath();
        const stripe=idx%5===0? .86:1;
        const luminance=(.32+.68*light)*stripe;
        const r=Math.round(241*luminance),g=Math.round(101*luminance+12),b=Math.round(49*luminance+12);
        ctx.fillStyle="rgb("+r+","+g+","+b+")";ctx.fill();
        ctx.strokeStyle=rib?"rgba(255,226,179,.65)":"rgba(22,13,22,.62)";
        ctx.lineWidth=rib?.78:.53;ctx.stroke();
      }
      frame=requestAnimationFrame(draw);
    };
    frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();seen.disconnect();};
  },[]);
  const toggle=()=>{
    const next=!ordered;setOrdered(next);pose.current.target=next?1:0;
  };
  const toggleMotion=()=>{
    setPaused(!paused);pose.current.animate=paused;
  };
  return <div className={s.object}>
    <div className={s.objectTop}><span>FORM STUDY / 001</span><span>INTERACTIVE · 3D</span></div>
    <div className={s.artFrame}>
      <div className={s.reticle} aria-hidden="true"><i/><i/><i/><i/></div>
      <div className={s.circle} aria-hidden="true"/><span className={s.axisX} aria-hidden="true">X</span><span className={s.axisY} aria-hidden="true">Y</span>
      <canvas ref={canvas} aria-label="An interactive orange, woven geometric sculpture. Drag to rotate the form. Use the buttons below to change the form or stop motion." className={s.canvas}
        onPointerDown={e=>{pose.current.drag=true;pose.current.px=e.clientX;pose.current.py=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{const p=pose.current;if(!p.drag)return;p.y+=(e.clientX-p.px)*.011;p.x+=(e.clientY-p.py)*.011;p.px=e.clientX;p.py=e.clientY;}}
        onPointerUp={()=>{pose.current.drag=false;}} onPointerCancel={()=>{pose.current.drag=false;}} onLostPointerCapture={()=>{pose.current.drag=false;}}/>
      <span className={s.artNumber} aria-hidden="true">03.</span>
      <div className={s.artCaption}><span className={s.spark}>✳</span> Drag the object<br/> There is no fixed angle.</div>
    </div>
    <div className={s.controls}>
      <button type="button" onClick={toggle} aria-pressed={ordered} className={s.formButton}><span className={s.statusMark}/>{ordered?"Introduce disorder":"Give it structure"} <span>↗</span></button>
      <button type="button" className={s.pause} onClick={toggleMotion} aria-pressed={paused} aria-label={paused?"Resume rotation":"Pause rotation"}>{paused?"▶":"Ⅱ"}</button>
    </div>
    <p className={s.formNote} aria-live="polite">{ordered?"Constraints turn possibility into a deliberate shape.":"Possibility is cheap. The hard part is finding the shape."}</p>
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
        <Sculpture />
      </div>
      <div className={s.heroFoot}><span>01 / THE SHAPE OF INTENT</span><span>Built in code. Nothing pre-rendered.</span><a href="#work">Explore ↓</a></div>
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
