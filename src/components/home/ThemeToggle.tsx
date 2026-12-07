'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { themeLabels } from './copy';
import { ACCENTS, ACCENT_KEY, THEME_KEY } from './accents';

type Mode = 'light' | 'dark' | 'system';
const KEY = THEME_KEY;
const MODES: Mode[] = ['light', 'dark', 'system'];
const ICON = { light: Sun, dark: Moon, system: Monitor };

/**
 * Runs before the page paints (inlined in the server HTML), so a stored
 * choice applies without a flash. No stored choice means "system".
 */
export const themeScript = `(function(){try{var r=document.currentScript.parentElement;var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark'){r.setAttribute('data-theme',t)}var a=localStorage.getItem('${ACCENT_KEY}');if(${JSON.stringify(ACCENTS.map((x) => x.id))}.indexOf(a)>0){r.setAttribute('data-accent',a)}}catch(e){}})();`;

function apply(mode: Mode) {
  const root = document.querySelector<HTMLElement>('.home');
  if (!root) return;
  if (mode === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);
}

/** Light, dark and system. A three-way switch from 640px up, one cycling button below. */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>('system');

  useEffect(() => {
    try {
      const t = localStorage.getItem(KEY);
      if (t === 'light' || t === 'dark') setMode(t);
    } catch {
      /* storage blocked: stay on system */
    }
  }, []);

  const choose = (m: Mode) => {
    setMode(m);
    apply(m);
    try {
      if (m === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, m);
    } catch {
      /* storage blocked: the choice lasts for this page view */
    }
  };

  const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
  const Current = ICON[mode];

  return (
    <>
      <div
        role='group'
        aria-label={themeLabels.group}
        className='hidden items-center border border-line/25 sm:flex'>
        {MODES.map((m) => {
          const Icon = ICON[m];
          return (
            <button
              key={m}
              type='button'
              aria-pressed={mode === m}
              title={themeLabels[m]}
              onClick={() => choose(m)}
              className={`inline-flex h-9 w-9 items-center justify-center transition-colors ${
                mode === m
                  ? 'bg-foreground/10 text-signal'
                  : 'text-dim hover:text-foreground'
              }`}>
              <Icon size={15} aria-hidden='true' />
              <span className='sr-only'>{themeLabels[m]}</span>
            </button>
          );
        })}
      </div>
      <button
        type='button'
        onClick={() => choose(next)}
        className='inline-flex h-11 w-10 items-center justify-center text-dim hover:text-foreground sm:hidden'>
        <Current size={16} aria-hidden='true' />
        <span className='sr-only'>
          {themeLabels.group}: {themeLabels[mode]}. {themeLabels.switchTo}{' '}
          {themeLabels[next]}.
        </span>
      </button>
    </>
  );
}
