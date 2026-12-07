'use client';

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { ACCENTS, ACCENT_KEY, DEFAULT_ACCENT, type AccentId } from './accents';
import { paletteLabels } from './copy';

const isAccent = (v: string | null): v is AccentId =>
  ACCENTS.some((a) => a.id === v);

function swatchVars(id: AccentId) {
  const a = ACCENTS.find((x) => x.id === id)!;
  return { '--sw-dark': a.dark, '--sw-light': a.light } as CSSProperties;
}

/**
 * Accent palette picker: a swatch button that opens a short list of presets.
 * The choice is stored and applied before first paint (see themeScript).
 */
export function Palette() {
  const [accent, setAccent] = useState<AccentId>(DEFAULT_ACCENT);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    try {
      const v = localStorage.getItem(ACCENT_KEY);
      if (isAccent(v)) setAccent(v);
    } catch {
      /* storage blocked: default accent */
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (id: AccentId) => {
    setAccent(id);
    const root = document.querySelector<HTMLElement>('.home');
    if (id === DEFAULT_ACCENT) root?.removeAttribute('data-accent');
    else root?.setAttribute('data-accent', id);
    try {
      if (id === DEFAULT_ACCENT) localStorage.removeItem(ACCENT_KEY);
      else localStorage.setItem(ACCENT_KEY, id);
    } catch {
      /* storage blocked: lasts for this page view */
    }
  };

  const current = ACCENTS.find((a) => a.id === accent)!;

  return (
    <div ref={wrap} className='relative'>
      <button
        ref={trigger}
        type='button'
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${paletteLabels.button}: ${current.name}`}
        onClick={() => setOpen((o) => !o)}
        className='inline-flex h-11 w-10 items-center justify-center sm:h-9 sm:w-9 sm:border sm:border-line/25'>
        <span
          aria-hidden='true'
          style={swatchVars(accent)}
          className='swatch block h-4 w-4 rounded-full ring-1 ring-foreground/30'
        />
      </button>
      {open && (
        <div
          id={listId}
          role='group'
          aria-label={paletteLabels.button}
          className='absolute right-0 top-full z-40 mt-2 w-44 border border-line/25 bg-ink p-1 shadow-xl'>
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type='button'
              aria-pressed={a.id === accent}
              onClick={() => choose(a.id)}
              className='flex min-h-11 w-full items-center gap-3 px-3 text-left font-mono text-xs uppercase tracking-[0.14em] hover:bg-foreground/10'>
              <span
                aria-hidden='true'
                style={swatchVars(a.id)}
                className='swatch block h-4 w-4 shrink-0 rounded-full ring-1 ring-foreground/30'
              />
              <span className='flex-1'>{a.name}</span>
              {a.id === accent && (
                <Check size={14} aria-hidden='true' className='text-signal' />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
