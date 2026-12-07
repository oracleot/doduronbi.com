'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { useReducedMotion } from './useReducedMotion';
import { Gauge, Pause, Play } from 'lucide-react';
import { how } from './copy';
import { SERIF } from './fonts';
import { PlateStack } from './PlateStack';
import { SectionCtas } from './SectionCtas';

const stages = how.stages;
const N = stages.length;
const BASE_MS = 3200;
const SPEEDS = [1, 2, 0.5] as const;

/**
 * How I work. Five stages, drawn as an exploded stack of five plates. The
 * stages play on their own once the section is in view, one plate at a time,
 * then round again. A small media control pauses or plays and changes the
 * speed. The page scrolls normally. With reduced motion nothing plays until
 * the reader presses Play, and every stage's text is shown throughout.
 */
export function HowIWork() {
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const [speedIndex, setSpeedIndex] = useState(0);
  const playing = userPlaying ?? !reduce;
  const speed = SPEEDS[speedIndex];
  const nextSpeed = SPEEDS[(speedIndex + 1) % SPEEDS.length];

  useEffect(() => {
    if (!playing || !inView) return;
    const id = window.setInterval(
      () => setActive((a) => (a + 1) % N),
      BASE_MS / speed
    );
    return () => window.clearInterval(id);
  }, [playing, inView, speed]);

  // Reserve room for the tallest description, so the page does not jump
  // as stages open and close: rows without their description, plus the
  // tallest description.
  const list = useRef<HTMLOListElement>(null);
  const [reserve, setReserve] = useState(0);
  useEffect(() => {
    const ol = list.current;
    if (!ol || reduce) return;
    const measure = () => {
      let rows = 0;
      let tallest = 0;
      ol.querySelectorAll('li').forEach((li) => {
        const wrap = li.querySelector<HTMLElement>('[data-desc]');
        const inner = li.querySelector<HTMLElement>('[data-desc-inner]');
        rows += li.offsetHeight - (wrap?.offsetHeight ?? 0);
        tallest = Math.max(tallest, inner?.offsetHeight ?? 0);
      });
      const border = parseFloat(getComputedStyle(ol).borderTopWidth) || 0;
      setReserve(Math.ceil(rows + tallest + border));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ol.parentElement ?? ol);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [reduce]);

  const fmt = (s: number) => `${s}×`;

  return (
    <section
      id='how'
      aria-labelledby='how-title'
      className='border-t border-line/15'>
      {/* intro */}
      <div className='mx-auto grid max-w-6xl gap-6 px-4 pt-20 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pt-32'>
        <h2
          id='how-title'
          className='font-mono text-xs uppercase tracking-[0.18em] text-dim lg:col-span-3 lg:pt-3'>
          {how.title}
        </h2>
        <p
          className={`${SERIF} text-[clamp(1.85rem,4.2vw,3.4rem)] leading-[1.08] lg:col-span-9`}>
          <span className='block'>{how.intro[0]}</span>
          <span className='block italic'>{how.intro[1]}</span>
        </p>
      </div>

      {/* the stages */}
      <div
        ref={box}
        className='mx-auto grid max-w-6xl gap-6 px-4 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-x-12 lg:pt-12'>
        <div className='order-first flex flex-wrap items-center justify-between gap-x-4 gap-y-1 lg:col-span-12'>
          <p className='font-mono text-xs uppercase tracking-[0.18em] text-dim'>
            {how.lead}
          </p>
          <div
            role='group'
            aria-label={how.controls}
            className='flex items-center border border-line/25'>
            <button
              type='button'
              onClick={() => setUserPlaying(!playing)}
              aria-label={playing ? how.pause : how.play}
              className='inline-flex h-11 w-11 items-center justify-center text-foreground hover:text-signal'>
              {playing ? (
                <Pause size={16} aria-hidden='true' />
              ) : (
                <Play size={16} aria-hidden='true' />
              )}
            </button>
            <button
              type='button'
              onClick={() => setSpeedIndex((i) => (i + 1) % SPEEDS.length)}
              aria-label={`${how.speed} ${fmt(speed)}. ${how.speedNext} ${fmt(nextSpeed)}`}
              className='inline-flex h-11 items-center gap-2 border-l border-line/25 px-3 font-mono text-xs tabular-nums text-foreground hover:text-signal'>
              <Gauge size={16} aria-hidden='true' />
              <span aria-hidden='true' className='w-7 text-left'>
                {fmt(speed)}
              </span>
            </button>
          </div>
        </div>

        {/* words */}
        <ol
          ref={list}
          style={reduce || !reserve ? undefined : { minHeight: reserve }}
          className='border-t border-line/15 lg:col-span-6'>
          {stages.map((s, i) => {
            const on = i === active;
            const open = reduce || on;
            return (
              <li
                key={s.index}
                aria-current={on ? 'step' : undefined}
                className='grid grid-cols-[2rem_1fr] gap-x-2 border-b border-line/15 py-3 sm:grid-cols-[2.5rem_1fr] lg:py-4'>
                <span
                  className={`pt-1 font-mono text-xs tabular-nums transition-colors duration-500 ${on ? 'text-signal' : 'text-dim'}`}>
                  {s.index}
                </span>
                <div>
                  <h3
                    className={`${SERIF} text-xl leading-tight transition-colors duration-500 lg:text-2xl ${on ? 'text-signal' : 'text-dim'}`}>
                    {s.name}:
                  </h3>
                  {/* Collapsed descriptions stay in the DOM (and the accessibility tree). */}
                  <div
                    data-desc
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none ${
                      open
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}>
                    <p className='min-h-0 overflow-hidden'>
                      <span
                        data-desc-inner
                        className={`block pt-1.5 text-[0.875rem] leading-snug sm:text-[0.9375rem] ${on ? 'text-foreground' : 'text-dim'}`}>
                        {s.text}
                      </span>
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {/* the drawing */}
        <div className='order-first mx-auto w-full max-w-[26rem] lg:order-none lg:col-span-6 lg:max-w-[32rem] lg:self-center'>
          <PlateStack active={active} reduce={reduce} />
        </div>
      </div>

      {/* proof and next steps */}
      <div className='mx-auto max-w-2xl px-4 pb-20 pt-12 text-center sm:px-8 lg:pb-32 lg:pt-16'>
        <p className='text-lg leading-relaxed sm:text-xl'>{how.proof}</p>
        <SectionCtas center primary={{ label: how.cta, href: how.ctaHref }} />
      </div>
    </section>
  );
}
