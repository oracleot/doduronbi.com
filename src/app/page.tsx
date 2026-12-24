"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Code2, GitBranch, ShieldCheck } from "lucide-react";
import { HarnessStack } from "./HarnessStack";
import s from "./intent.module.css";

function PortraitStudy() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const [amount,setAmount] = useState(0);
  const [ready,setReady] = useState(false);
  const [playing,setPlaying] = useState(false);
  const currentValue=useRef(0);
  const setDisorder=useCallback((value:number)=>{
    const next=Math.max(0,Math.min(100,Math.round(value)));
    target.current=next/100;
    setAmount(next);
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
      currentValue.current=value;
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
      <InkLine kind="orbit"/><div className={s.reticle} aria-hidden="true"><i/><i/><i/><i/></div>
      <div className={s.circle} aria-hidden="true"/><div className={s.portraitHalo} aria-hidden="true"/><span className={s.axisX} aria-hidden="true">X</span><span className={s.axisY} aria-hidden="true">Y</span>
      {!ready&&<div className={s.portraitFallback}><Image src="/images/intent-portrait.png" alt="Illustrated portrait of Damilola Oduronbi" fill sizes="(max-width: 700px) 90vw, 45vw" priority style={{objectFit:"contain"}}/></div>}
      <canvas ref={canvas} aria-label="A portrait transformation of Damilola Oduronbi, shifting from an overprocessed edit to a carefully balanced illustration." className={s.portraitCanvas}/>
      <span className={s.artNumber} aria-hidden="true">{String(100-amount).padStart(3,"0")}.</span>
      <div className={s.artCaption}>{amount===0?"ILLUSTRATED OUTPUT":amount===100?"OVERPROCESSED OUTPUT":"REFINING THE EDIT"}<br/>FIG. 01 / THE HUMAN IN THE LOOP</div>
    </div>
    <div className={s.controls}>
      <button type="button" onClick={()=>manualDisorder(amount<50?100:0)} aria-pressed={amount===0} className={s.formButton}><span className={s.statusMark}/>{amount<50?"Introduce disorder":"Refine the portrait"} <span>↗</span></button>
      <button type="button" className={s.pause} onClick={togglePlayback} aria-label={playing?"Pause portrait autoplay":"Play portrait autoplay"}>
        {playing?<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3" width="3" height="10"/><rect x="9" y="3" width="3" height="10"/></svg>:<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M5 2.5 13 8 5 13.5Z"/></svg>}
        <span>{playing?"Pause":"Play"}</span>
      </button>
    </div>
    <label className={s.disorderControl}><span>PRECISION</span><input type="range" aria-label="Portrait disorder" min="0" max="100" value={amount} onChange={e=>manualDisorder(Number(e.target.value))}/><span>CHAOS</span></label>
    <p className={s.formNote}>{amount===0?"The right constraints make creative work coherent.":amount===100?"Clipped highlights. Crushed shadows. Misguided retouching.":"Adjusting the strength of misguided edits, one continuous portrait."}</p>
  </div>;
}

const clientLogos=[
  {name:"AND Digital",src:"/images/clients/And Digital 450.png"},
  {name:"TotalEnergies",src:"/images/clients/Energy 450.png"},
  {name:"Lloyds Banking Group",src:"/images/clients/Lloyds Bank.png"},
  {name:"Heineken",src:"/images/clients/Heineken 450.png"},
  {name:"Brightpage",src:"/images/clients/Brightpage Image.png"},
  {name:"Tua",src:"/images/clients/Tua 450.png"},
];
function ClientBand(){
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


// Optical ink: expressive, variable-weight strokes against the precise interface.
function InkLine({kind}:{kind:"hero"|"orbit"|"practice"|"method"}){
  const ink=useRef<SVGSVGElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    if(!ink.current)return;
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setVisible(true);observer.disconnect();}
    },{threshold:.12});
    observer.observe(ink.current);
    return ()=>observer.disconnect();
  },[]);
  const shapes={
    hero:{
      box:"0 0 640 74",
      d:"M4 17 C104 39 188 58 299 49 C413 40 500 5 586 12 C625 15 630 39 598 51 C567 63 544 44 568 31 C592 18 618 25 635 32",
      brush:"M5 17 C100 37 188 54 299 45 C416 36 501 3 586 12 C495 9 410 48 298 55 C187 63 101 42 5 17Z",
      echo:"M69 33 C156 55 213 62 288 58"
    },
    orbit:{
      box:"0 0 334 270",
      d:"M3 32 C81 1 248 -6 296 43 C341 89 289 180 236 188 C194 194 182 137 231 118 C282 97 331 158 307 205 C296 228 266 246 229 262",
      brush:"M3 32 C81 1 248 -6 296 43 C342 86 291 175 242 188 C300 181 352 86 302 39 C250 -13 83 -3 3 32Z",
      echo:"M231 261 L249 258 M231 261 L235 242 M263 19 L278 10"
    },
    practice:{
      box:"0 0 510 236",
      d:"M4 178 C76 195 190 136 223 67 C253 5 181 -15 150 42 C119 99 185 177 280 151 C348 132 371 61 333 45 C298 31 288 83 330 131 C369 177 433 150 480 183 L501 226 M476 212 L501 226 L506 197",
      brush:"M4 178 C76 195 190 136 223 67 C253 5 181 -15 150 42 C183 -7 241 8 213 62 C174 135 76 191 4 178Z M280 151 C348 132 371 61 333 45 C381 57 357 138 281 159 C243 171 195 171 165 151 C198 166 243 163 280 151Z",
      echo:"M10 190 C75 208 131 174 177 142 M411 128 C425 121 440 121 454 122 M429 111 L443 105"
    },
    method:{
      box:"0 0 660 100",
      d:"M4 7 C91 79 229 87 387 61 C500 43 573 2 625 13 C665 22 653 65 615 70 C584 75 575 53 604 41 C626 32 646 40 655 53",
      brush:"M4 7 C91 79 229 87 387 61 C500 43 573 2 625 13 C571 6 498 49 387 69 C228 97 89 83 4 7Z",
      echo:"M148 67 C221 88 285 87 353 77 M632 82 L654 71"
    }
  }[kind];
  const placement={hero:s.inkHero,orbit:s.inkOrbit,practice:s.inkPractice,method:s.inkMethod}[kind];
  return <svg ref={ink} className={s.inkLine+" "+placement} data-in-view={visible} viewBox={shapes.box} preserveAspectRatio={kind==="hero"||kind==="method"?"none":"xMidYMid meet"} fill="none" aria-hidden="true" focusable="false">
    <path className={s.inkBrush} d={shapes.brush} fill="currentColor"/>
    <path className={s.inkStroke} pathLength={1} d={shapes.d} stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <path className={s.inkEcho} d={shapes.echo} stroke="currentColor" strokeWidth={1} strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
  </svg>;
}

function Chapter({number,title}:{number:string;title:string}){
  return <div className={s.chapter}><span>({number})</span><span>{title}</span><span className={s.chapterLine}/></div>;
}
export default function Home(){
  const [theme,setTheme]=useState<"light"|"dark">("dark");
  useEffect(()=>{
    try{
      const stored=window.localStorage.getItem("doduronbi-theme");
      if(stored==="light"||stored==="dark")setTheme(stored);
    }catch{}
  },[]);
  const toggleTheme=()=>{
    const next=theme==="dark"?"light":"dark";
    setTheme(next);
    try{window.localStorage.setItem("doduronbi-theme",next);}catch{}
  };
  return <main className={s.root} data-theme={theme}>
    <div className={s.headerShell}>
      <header className={s.header}><a className={s.wordmark} href="#top" aria-label="Damilola Oduronbi, home"><span className={s.logo}>D<span>O</span>.</span><span>DAMILOLA<br/>ODURONBI</span></a><nav aria-label="Main navigation"><a href="#practice">What I do <sup>02</sup></a><a href="#method">How I work <sup>03</sup></a></nav><div className={s.headerEnd}><button type="button" className={s.themeButton} onClick={toggleTheme} aria-label={theme==="light"?"Switch to dark theme":theme==="dark"?"Switch to light theme":"Toggle light or dark theme"}><svg className={s.sunIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg className={s.moonIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M20.5 14.1A8.8 8.8 0 0 1 9.9 3.5 9 9 0 1 0 20.5 14.1Z"/></svg><span className={s.lightLabel}>Light</span><span className={s.darkLabel}>Dark</span></button><span className={s.location}>EDINBURGH · UK<br/>DESIGN × ENGINEERING</span></div></header>
    </div>
    <section className={s.hero} id="top">
      <div className={s.heroBody}>
        <div className={s.intro}><div className={s.kicker}>HI, I&apos;M DAMI.</div>
          <h1>I build<br/>products.<br/><em className={s.heroTail}>And better ways<br/>to build them.<InkLine kind="hero"/></em></h1>
          <div className={s.introFooter}><p>Software engineering, product thinking and AI-native workflows. From ambiguous problems to working software.</p></div>
        </div>
        <PortraitStudy />
      </div>
      <ClientBand />
    </section>
    <section id="practice" className={s.practice} aria-labelledby="practice-title">
        <Chapter number="02" title="WHAT I DO"/>
        <div className={s.practiceHeading}><h2 id="practice-title">Three disciplines.<br/><em>One outcome.</em></h2><span className={s.practiceAnnotation}><InkLine kind="practice"/>ENGINEERING × AI × DESIGN</span></div>
        <div className={s.disciplines}>
          <article><div className={s.cardTop}><span>01</span><Code2 size={26} strokeWidth={1.5} aria-hidden="true"/></div><h3>Product engineering</h3><p>I turn messy operational workflows into software people can actually use, from discovery and design through delivery and verification.</p><span className={s.tag}>Architecture / delivery / quality</span></article>
          <article><div className={s.cardTop}><span>02</span><GitBranch size={26} strokeWidth={1.5} aria-hidden="true"/></div><h3>Agent engineering</h3><p>I build the system around the model: reusable skills, tool boundaries, review loops and cost awareness. The model is a choice, not the whole system.</p><span className={s.tag}>Skills / evals / orchestration</span></article>
          <article><div className={s.cardTop}><span>03</span><ShieldCheck size={26} strokeWidth={1.5} aria-hidden="true"/></div><h3>Creative systems</h3><p>I bring visual identity, interaction and engineering together. I care as much about the person operating the software as the person seeing the result.</p><span className={s.tag}>Design / interaction / craft</span></article>
        </div>
      </section>
    <section className={s.method} id="method"><Chapter number="03" title="HOW I WORK"/><div className={s.methodHead}><span className={s.methodEyebrow}>AI IS A MATERIAL. NOT A SUBSTITUTE FOR TASTE.</span><div className={s.methodVisual}><HarnessStack /></div><h2>Better<br/>harness.<br/><em>Better work.<InkLine kind="method"/></em></h2></div>
      <div className={s.manifesto}><div className={s.manifestoIntro}><span>MY ENGINEERING PRINCIPLE</span><p>Make the right action easier than the wrong one. Then verify the result.</p></div><ol><li><span>01</span><div><h3>Specify the outcome.</h3><p>Turn fuzzy goals into observable requirements before handing work to an agent.</p></div></li><li><span>02</span><div><h3>Design the environment.</h3><p>Give models the context, tools and constraints they need. Remove instructions that only add friction.</p></div></li><li><span>03</span><div><h3>Measure, don&apos;t assume.</h3><p>Compare skills and harnesses on actual tasks against a baseline. Quality first, then cost and speed.</p></div></li><li><span>04</span><div><h3>Craft the last mile.</h3><p>Software is only as good as the experience it delivers. Test the real user path, not just the code.</p></div></li></ol></div>
    </section>
  </main>;
}
