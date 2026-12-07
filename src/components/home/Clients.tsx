'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useReducedMotion } from './useReducedMotion';
import { clients } from './copy';

const SLOTS = 4;
const EVERY_MS = 3400;
const all = clients.logos;

/**
 * Client logos: a band at the foot of the hero. Four logos show at a time;
 * on a slow timer one slot crossfades to a logo not on screen. Nothing
 * slides. It pauses on hover, on focus and off screen. Reduced motion shows
 * a static set of four. The heading is for screen readers only.
 */
export function Clients() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [slots, setSlots] = useState(() =>
    all.slice(0, SLOTS).map((_, i) => i)
  );
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const lastSlot = useRef(-1);

  const running = !reduce && inView && !hover && !focus;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSlots((shown) => {
        const free = all.map((_, i) => i).filter((i) => !shown.includes(i));
        if (!free.length) return shown;
        let slot = Math.floor(Math.random() * SLOTS);
        if (slot === lastSlot.current) slot = (slot + 1) % SLOTS;
        lastSlot.current = slot;
        const next = [...shown];
        next[slot] = free[Math.floor(Math.random() * free.length)];
        return next;
      });
    }, EVERY_MS);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div
      ref={ref}
      role='region'
      aria-labelledby='clients-title'
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setFocus(false);
      }}
      className='border-t border-line/15 pb-4 pt-5'>
      <h2 id='clients-title' className='sr-only'>
        {clients.label}
      </h2>

      {/* Everything a screen reader needs; the rotating row below is visual. */}
      <ul className='sr-only'>
        {all.map((l) => (
          <li key={l.name}>{l.name}</li>
        ))}
      </ul>

      <ul
        aria-hidden='true'
        className='grid grid-cols-4 gap-x-4 sm:gap-x-10 lg:gap-x-16'>
        {slots.map((logoIndex, slot) => {
          const logo = all[logoIndex];
          return (
            <li
              key={slot}
              className='relative mx-auto aspect-[450/200] w-full max-w-[8.5rem]'>
              <AnimatePresence initial={false}>
                <motion.div
                  key={logo.name}
                  className='absolute inset-0'
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, ease: 'easeInOut' }}>
                  <Image
                    src={encodeURI(logo.src)}
                    alt=''
                    fill
                    sizes='(min-width: 1024px) 152px, 22vw'
                    className='client-logo object-contain opacity-70 transition-opacity duration-300 hover:opacity-100'
                  />
                </motion.div>
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
