'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowDownRight, ArrowUpRight, Check, CircleDot, Code2, GitBranch, Play, ShieldCheck, X } from 'lucide-react';
import styles from './portfolio.module.css';

const links = {
  github: 'https://github.com/oracleot',
  linkedin: 'https://linkedin.com/in/doduronbi',
  resume: 'https://docs.google.com/document/d/11x_aKqKuolZj3bCXA-_XicOJwGEV8d3d2NvB3nzw8XQ',
  email: 'mailto:doduronbi@gmail.com',
};

type Fixture = { change: string; evidence: string[]; rollback: string; decision: string };
const fixtures: Record<'direct' | 'guided', Fixture> = {
  direct: { change: 'Move stock records into the new schema', evidence: ['unit-tests'], rollback: '', decision: 'release' },
  guided: { change: 'Move stock records into the new schema', evidence: ['unit-tests', 'migration-dry-run'], rollback: 'Restore previous compatible revision and verify data', decision: 'hold-pending-deploy-test' },
};
const checks = [
  { label: 'Change is described', test: (f: Fixture) => f.change.length > 0 },
  { label: 'Unit test evidence', test: (f: Fixture) => f.evidence.includes('unit-tests') },
  { label: 'Migration rehearsal evidence', test: (f: Fixture) => f.evidence.includes('migration-dry-run') },
  { label: 'Recovery path defined', test: (f: Fixture) => f.rollback.length > 0 },
  { label: 'No premature release', test: (f: Fixture) => f.decision === 'hold-pending-deploy-test' },
];

function Lab() {
  const [mode, setMode] = useState<'direct' | 'guided'>('direct');
  const [ran, setRan] = useState(false);
  const candidate = fixtures[mode];
  const results = checks.map(c => ({ label: c.label, passed: c.test(candidate) }));
  const count = results.filter(c => c.passed).length;

  return (
    <section id="lab" className={styles.labSection}>
      <div className={styles.sectionLabel}><span>01 / FIELD NOTES</span><span>THE ENGINEERING LAB</span></div>
      <div className={styles.labIntro}>
        <div><p className={styles.eyebrow}>A SMALL, REAL EVALUATOR</p><h2>Good answers.<br />Better <em>systems.</em></h2></div>
        <div><p>When a model says a change is ready, how do we know? This playground runs deterministic checks against two illustrative release records. Change the fixture and see what the harness catches.</p><p className={styles.muted}>Synthetic examples, not measured model benchmarks. No model or API is called.</p></div>
      </div>
      <div className={styles.console}>
        <div className={styles.consoleTop}><span className={styles.liveDot} /> <span>HARNESS / RELEASE READINESS</span><span className={styles.consoleVersion}>EXPERIMENT 001</span></div>
        <div className={styles.consoleBody}>
          <div className={styles.consoleInput}>
            <p className={styles.consoleLabel}>01 / SELECT AN INPUT FIXTURE</p>
            <div className={styles.segment} role="group" aria-label="Example fixture">
              <button type="button" aria-pressed={mode === 'direct'} onClick={() => { setMode('direct'); setRan(false); }}>Direct answer</button>
              <button type="button" aria-pressed={mode === 'guided'} onClick={() => { setMode('guided'); setRan(false); }}>Guarded answer</button>
            </div>
            <pre className={styles.code}>{JSON.stringify(candidate, null, 2)}</pre>
            <button type="button" className={styles.run} onClick={() => setRan(true)}><Play size={15} fill="currentColor" /> Run 5 checks <ArrowUpRight size={17}/></button>
          </div>
          <div className={styles.consoleResults} aria-live="polite">
            <p className={styles.consoleLabel}>02 / EVALUATION RESULTS</p>
            <div className={styles.score}><span>{ran ? count : '–'}</span><span>/ 05</span><div>{ran ? (count === checks.length ? 'FIXTURE PASSES' : 'REVIEW REQUIRED') : 'AWAITING RUN'}</div></div>
            <div className={styles.meter} aria-hidden="true">{checks.map((c, i) => <span key={c.label} className={ran ? (results[i].passed ? styles.pass : styles.fail) : ''} />)}</div>
            <ul>{results.map(c => <li key={c.label}><span>{c.label}</span>{!ran ? <CircleDot size={17} /> : c.passed ? <Check className={styles.green} size={18} /> : <X className={styles.red} size={18} />}</li>)}</ul>
            <p className={styles.consoleFoot}>{ran ? (count === checks.length ? 'All fixture checks passed. A real release still requires verified deployment evidence.' : 'Do not ship on a confident answer alone. Make the missing evidence explicit.') : 'Run the evaluator to reveal the checks, then switch fixtures and compare.'}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Diagram() {
  return <div className={styles.diagram} aria-hidden="true">
    <div className={styles.diagramTop}><span>DO / SYSTEMS VIEW</span><span>FIG. 01</span></div>
    <svg viewBox="0 0 440 410" className={styles.diagramSvg} fill="none">
      <defs><pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="0.7" fill="#7b8588" opacity=".65" /></pattern></defs>
      <rect x="0" y="0" width="440" height="410" fill="url(#dots)"/>
      <circle cx="220" cy="205" r="137" stroke="#a4a9a2" strokeDasharray="2 8" />
      <ellipse cx="220" cy="205" rx="198" ry="100" transform="rotate(-32 220 205)" stroke="#f0e8d8" strokeWidth="1"/>
      <ellipse cx="220" cy="205" rx="198" ry="100" transform="rotate(32 220 205)" stroke="#f0e8d8" strokeWidth="1" opacity=".46"/>
      <circle cx="220" cy="205" r="86" stroke="#e1dbcf" strokeWidth="1.2"/>
      <circle cx="220" cy="205" r="60" fill="#fe613c"/>
      <path d="M220 117V39M220 293V372M134 205H22M306 205H418" stroke="#969c98" strokeDasharray="4 5"/>
      <path d="M197 214l16 16 34-43" stroke="#1b211e" strokeWidth="7" strokeLinecap="square" />
      <circle cx="220" cy="69" r="5" fill="#f0e8d8"/><circle cx="73" cy="205" r="5" fill="#f0e8d8"/><circle cx="367" cy="205" r="5" fill="#f0e8d8"/><circle cx="220" cy="341" r="5" fill="#fe613c"/>
      <g fill="#f0e8d8" fontSize="10" fontFamily="monospace" letterSpacing="1.2">
        <text x="165" y="25">01 / CONTEXT</text><text x="2" y="194">02 / DESIGN</text><text x="338" y="194">03 / BUILD</text><text x="166" y="395">04 / VERIFY</text>
      </g>
    </svg>
    <div className={styles.diagramBottom}><span>THE PRODUCT IS THE OUTPUT.</span><span>THE SYSTEM IS THE ADVANTAGE.</span></div>
  </div>;
}

export default function Home() {
  return (
    <main className={styles.site}>
      <header className={styles.header}>
        <a className={styles.brand} href="#top" aria-label="Damilola Oduronbi, home">DO<span>.</span></a>
        <nav aria-label="Main navigation"><a href="#lab">Lab</a><a href="#approach">Approach</a><a href="#contact">Contact</a></nav>
        <a className={styles.headerLink} href={links.resume}>Résumé <ArrowUpRight size={15}/></a>
      </header>
      <section id="top" className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={styles.heroMeta}><span className={styles.statusDot} /> SOFTWARE ENGINEER / AI-NATIVE BUILDER</div>
          <h1>Beyond<br />the <span>prompt.</span></h1>
          <p className={styles.heroLead}>I design and build software with AI, and engineer the systems that make it work better.</p>
          <div className={styles.heroActions}><a className={styles.primary} href="#lab">Explore the lab <ArrowDownRight size={19}/></a><a className={styles.textAction} href="#contact">Get in touch <ArrowUpRight size={15}/></a></div>
          <div className={styles.signature}><Image src="/images/moi.jpeg" alt="Damilola Oduronbi" width={48} height={48}/><div><strong>Damilola Oduronbi</strong><span>Product engineering · design · applied AI</span></div></div>
        </div>
        <Diagram />
      </section>
      <div className={styles.band}><span>BUILD WITH INTENT.</span><span>DESIGN WITH TASTE.</span><span>VERIFY WITH EVIDENCE.</span></div>
      <Lab/>
      <section id="approach" className={styles.approach}>
        <div className={styles.sectionLabel}><span>02 / THE PRACTICE</span><span>HOW I THINK</span></div>
        <h2>Three disciplines.<br/><em>One outcome.</em></h2>
        <div className={styles.disciplines}>
          <article><div className={styles.cardTop}><span>01</span><Code2 size={26}/></div><h3>Product engineering</h3><p>Turn complex requirements into software that feels straightforward to use. Make trade-offs explicit. Build for the people who depend on it.</p><span className={styles.tag}>Architecture / delivery / quality</span></article>
          <article><div className={styles.cardTop}><span>02</span><GitBranch size={26}/></div><h3>Agent engineering</h3><p>Design the harness, not just the prompt. Establish useful context, constrain tools, test the output, and iterate on failure modes.</p><span className={styles.tag}>Skills / evals / orchestration</span></article>
          <article><div className={styles.cardTop}><span>03</span><ShieldCheck size={26}/></div><h3>Creative systems</h3><p>Bring interaction, visual identity and systems thinking together. Design a clear experience, then make the implementation earn it.</p><span className={styles.tag}>Design / interaction / craft</span></article>
        </div>
        <div className={styles.confidential}><span>INDEPENDENT WORK / NDA-CONSCIOUS</span><p>Much of my client work is confidential. The demonstrations here use independent, synthetic examples so you can assess how I think without exposing someone else&apos;s work.</p></div>
      </section>
      <footer id="contact" className={styles.footer}>
        <span className={styles.eyebrow}>03 / LET&apos;S TALK</span>
        <h2>Have something<br/>worth <em>building?</em></h2>
        <a className={styles.primary} href={links.email}>Send me an email <ArrowUpRight size={19}/></a>
        <div className={styles.footerBottom}><span>© Damilola Oduronbi</span><div><a href={links.github}>GitHub <ArrowUpRight size={13}/></a><a href={links.linkedin}>LinkedIn <ArrowUpRight size={13}/></a><a href={links.resume}>Résumé <ArrowUpRight size={13}/></a></div></div>
      </footer>
    </main>
  );
}
