'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowDown, ArrowUpRight, ArrowLeft, ArrowRight, Play, Pause, RotateCcw, Github, Layers3, Radio, Workflow, ScanLine } from 'lucide-react';
import styles from './studio.module.css';

const github = 'https://github.com/oracleot';
const resume = 'https://docs.google.com/document/d/11x_aKqKuolZj3bCXA-_XicOJwGEV8d3d2NvB3nzw8XQ';
const linkedin = 'https://linkedin.com/in/doduronbi';

const stations = [
  { id: 'agents', number: '01', label: 'Agent systems', short: 'Make intelligence visible', icon: Workflow },
  { id: 'design', number: '02', label: 'Product craft', short: 'Turn controls into experience', icon: Radio },
  { id: 'harness', number: '03', label: 'Engineering the harness', short: 'Make behaviour deliberate', icon: Layers3 },
] as const;

const mission = [
  { title: 'Mission selected', role: 'Orchestrator', note: 'Make the landing hero work on phones.', active: 0 },
  { title: 'Delegate', role: 'Orchestrator → Frontend', note: 'Assign the interface change to the specialist that owns it.', active: 1 },
  { title: 'Implement', role: 'Frontend', note: 'Update the sample project’s CSS for the mobile layout.', active: 1 },
  { title: 'Inspect', role: 'QA', note: 'Review the contrast. Backend remains idle because the task does not need it.', active: 2 },
  { title: 'Integrate', role: 'Orchestrator', note: 'Collect the specialist findings and close the sample mission.', active: 0 },
];

function AgentStation() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step === mission.length - 1) setPlaying(false);
      else setStep(step + 1);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [playing, step]);
  function toggle() {
    if (playing) setPlaying(false);
    else { if (step === mission.length - 1) setStep(0); setPlaying(true); }
  }
  return <div className={styles.stationContent}>
    <div className={styles.stationHeading}><div><span className={styles.micro}>PUBLIC BUILD / AGENTVERSE STUDIO</span><h2>Intelligence,<br/>made tangible.</h2></div><a href={github + '/agentverse'} className={styles.source}>Source <ArrowUpRight size={17}/></a></div>
    <div className={styles.productStage}>
      <div className={styles.stageBar}><span><i/> ACTUAL PRODUCT IMAGE</span><div role="group" aria-label="Screenshot display mode"><button aria-pressed={theme==='dark'} onClick={()=>setTheme('dark')}>Dark</button><button aria-pressed={theme==='light'} onClick={()=>setTheme('light')}>Light</button></div></div>
      <div className={styles.screenshotFrame}><Image src={theme === 'dark' ? '/images/agentverse-preview-dark.jpg' : '/images/agentverse-preview-light.jpg'} alt={'AgentVerse Studio ' + theme + ' interface showing the isometric agent office and guided handoff lesson'} width={1280} height={800} priority={theme==='dark'} /></div>
      <div className={styles.imageCaption}><span>V0.4 / GUIDED HANDOFF LESSON</span><span>REAL SCREEN CAPTURE</span></div>
    </div>
    <div className={styles.replay}>
      <div className={styles.replayTop}><div><span className={styles.micro}>SAMPLE MISSION / NO API CALLS</span><h3>Make the hero work on phones.</h3></div><div className={styles.transport}><button aria-label={playing?'Pause replay':'Play replay'} onClick={toggle}>{playing?<Pause size={19}/>:<Play size={19} fill="currentColor"/>}</button><button aria-label="Reset replay" onClick={()=>{setStep(0);setPlaying(false)}}><RotateCcw size={18}/></button></div></div>
      <div className={styles.flow} aria-label="Agent roles, current step"><span className={mission[step].active===0?styles.nodeActive:''}>Orchestrator</span><span aria-hidden="true" className={styles.flowArrow}>→</span><span className={mission[step].active===1?styles.nodeActive:''}>Frontend</span><span aria-hidden="true" className={styles.flowArrow}>→</span><span className={mission[step].active===2?styles.nodeActive:''}>QA</span><span className={styles.idle}>Backend / idle</span></div>
      <div className={styles.trace} aria-live="polite"><div><span className={styles.traceCount}>0{step+1}<small> / 05</small></span><strong>{mission[step].title}</strong></div><p>{mission[step].note}</p></div>
      <div className={styles.seek}><button aria-label="Previous step" disabled={step===0} onClick={()=>{setPlaying(false);setStep(step-1)}}><ArrowLeft size={17}/></button><input aria-label="Mission timeline" type="range" min={0} max={4} step={1} value={step} onChange={e=>{setPlaying(false);setStep(Number(e.target.value))}}/><button aria-label="Next step" disabled={step===4} onClick={()=>{setPlaying(false);setStep(step+1)}}><ArrowRight size={17}/></button></div>
      <p className={styles.note}>Illustrated summary of a shipped scripted simulation mission. The screenshot above is an earlier guided lesson, not this mission recording.</p>
    </div>
  </div>;
}

function DesignStation() {
  const [name,setName]=useState('Alex Morgan');
  const [title,setTitle]=useState('Designing for humans');
  const [colour,setColour]=useState('#e9ff58');
  const [visible,setVisible]=useState(true);
  return <div className={styles.stationContent}>
    <div className={styles.stationHeading}><div><span className={styles.micro}>PUBLIC BUILD / OBS MINISTERING WIDGET</span><h2>Design that<br/>does something.</h2></div><a href={github+'/obs-ministering-widget'} className={styles.source}>Source <ArrowUpRight size={17}/></a></div>
    <div className={styles.broadcast}>
      <div className={styles.stageBar}><span><i/> LOWER THIRD / INTERACTIVE RE-CREATION</span><span>16:9</span></div>
      <div className={styles.videoScene}>
        <div className={styles.sceneGrid}/><div className={styles.sceneWord}>ON<br/>AIR<span>.</span></div><span className={styles.sceneMark}>DEMO FOOTAGE / GRAPHIC PLACEHOLDER</span>
        <div className={styles.lowerThird} aria-hidden={!visible} style={{borderColor:colour,opacity:visible?1:0,transform:visible?'translateX(0)':'translateX(-16px)'}}><span style={{background:colour}}/><div><b>{name||'Speaker'}</b><small>{title||'Message title'}</small></div></div>
      </div>
    </div>
    <div className={styles.replay}><span className={styles.micro}>CONTROL ROOM / TRY IT YOURSELF</span><div className={styles.fields}><label>Speaker<input maxLength={50} value={name} onChange={e=>setName(e.target.value)}/></label><label>Message<input maxLength={60} value={title} onChange={e=>setTitle(e.target.value)}/></label></div><div className={styles.controlRow}><label className={styles.colourPicker}>Accent <input type="color" aria-label="Lower third accent" value={colour} onChange={e=>setColour(e.target.value)}/></label><button className={styles.primary} onClick={()=>setVisible(!visible)}>{visible?'Hide lower third':'Show lower third'} <Radio size={17}/></button></div><p className={styles.note}>A small re-creation of my public local-first OBS widget. The original syncs a separate browser source and controller using BroadcastChannel; this portfolio demo stays on one page.</p></div>
  </div>;
}

const controls = [
 { label: 'Context', detail: 'Supply the actual task and relevant files.', prompt: 'Read the task and relevant files before proposing a change.' },
 { label: 'Tools', detail: 'Grant the minimum capabilities needed.', prompt: 'Use the approved read and test tools; ask before writing outside scope.' },
 { label: 'Verification', detail: 'Require evidence rather than confidence.', prompt: 'Run relevant checks and report the evidence or blocker.' },
 { label: 'Recovery', detail: 'Treat uncertainty and rollback explicitly.', prompt: 'If a check fails, stop, explain the failure and describe a safe recovery.' },
];
function HarnessStation() {
 const [enabled,setEnabled]=useState([true,true,true,false]);
 const count=enabled.filter(Boolean).length;
 return <div className={styles.stationContent}>
  <div className={styles.stationHeading}><div><span className={styles.micro}>INTERACTIVE STUDY / HARNESS DESIGN</span><h2>Build the system<br/>behind the answer.</h2></div><a href={github+'/skills'} className={styles.source}>Skills <ArrowUpRight size={17}/></a></div>
  <div className={styles.harnessStage}>
    <div className={styles.stageBar}><span><i/> EXPERIMENT / INSTRUCTION COMPOSER</span><span>{count}/4 ACTIVE</span></div>
    <div className={styles.harnessNodes}><div className={styles.harnessCore}><ScanLine size={38}/><span>MODEL</span><small>UNCHANGED</small></div>{controls.map((c,i)=><button key={c.label} aria-pressed={enabled[i]} onClick={()=>setEnabled(v=>v.map((x,j)=>j===i?!x:x))}><i/><div><strong>{c.label}</strong><small>{c.detail}</small></div><span>{enabled[i]?'ON':'OFF'}</span></button>)}</div>
  </div>
  <div className={styles.replay}><span className={styles.micro}>OUTPUT / GENERATED INSTRUCTIONS</span><ol className={styles.generated}><li>Implement the requested change.</li>{controls.filter((_,i)=>enabled[i]).map(c=><li key={c.label}>{c.prompt}</li>)}</ol><p className={styles.note}>Try the controls. This is a deterministic instruction composer, not a model benchmark. The model stays fixed while the surrounding instructions change.</p></div>
 </div>;
}

export default function Home() {
 const [station,setStation]=useState<(typeof stations)[number]['id']>('agents');
 return <main className={styles.site}>
  <header className={styles.topbar}><a className={styles.wordmark} href="#home">D/O<span>°</span></a><span className={styles.topLabel}>INDEPENDENT STUDIO<br/><b>SOFTWARE / AI / DESIGN</b></span><div className={styles.topLinks}><a href={resume}>CV <ArrowUpRight size={14}/></a><a href={linkedin}>LinkedIn <ArrowUpRight size={14}/></a><a href="mailto:doduronbi@gmail.com" className={styles.contact}>Let&apos;s talk <ArrowUpRight size={15}/></a></div></header>
  <section id="home" className={styles.workspace}>
    <aside className={styles.side}>
      <div className={styles.identity}><Image src="/images/moi.jpeg" alt="Damilola Oduronbi" width={68} height={68}/><div><span className={styles.micro}>MEET THE MAKER</span><h1>Damilola<br/>Oduronbi<span>.</span></h1></div></div>
      <div className={styles.intro}><h2>A builder&apos;s<br/><em>workbench.</em></h2><p>I make software with AI, design the experiences around it, and improve the systems that build it.</p><span className={styles.micro}>CHOOSE AN EXHIBIT <ArrowDown size={13}/></span></div>
      <nav className={styles.stations} aria-label="Portfolio exhibits">{stations.map(s=><button key={s.id} onClick={()=>setStation(s.id)} aria-pressed={station===s.id}><div className={styles.channel}><span>{s.number}</span><s.icon size={25}/></div><div><b>{s.label}</b><small>{s.short}</small></div><span className={styles.stationArrow}>↗</span></button>)}</nav>
      <div className={styles.sideFoot}><span className={styles.micro}><i/> PUBLIC WORK ONLY</span><p>Client work stays private. Explore real public projects and hands-on studies instead.</p><a href={github}><Github size={16}/> GitHub profile <ArrowUpRight size={14}/></a></div>
    </aside>
    <div className={styles.deck} key={station}>{station==='agents'?<AgentStation/>:station==='design'?<DesignStation/>:<HarnessStation/>}</div>
  </section>
  <footer className={styles.footer}><span>© Damilola Oduronbi</span><span>BUILT TO BE EXPLORED. NOT JUST READ.</span><a href="mailto:doduronbi@gmail.com">Contact <ArrowUpRight size={14}/></a></footer>
 </main>;
}
