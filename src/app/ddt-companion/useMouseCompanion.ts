import { useEffect, type RefObject } from 'react';

export const FOLLOW_QUERY =
  '(min-width: 851px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

/** The mascot follows with gentle inertia; the tip and real controls stay put. */
export function useMouseCompanion(
  avatar: RefObject<HTMLSpanElement | null>,
  launcher: RefObject<HTMLButtonElement | null>,
  open: boolean,
  enabled: boolean,
  announce: () => void
) {
  useEffect(() => {
    const figure = avatar.current,
      button = launcher.current,
      dock = button?.closest<HTMLElement>('[data-ddt-dock]');
    if (!figure || !button || !dock || open || !enabled) return;
    const eligible = window.matchMedia(FOLLOW_QUERY);
    let frame = 0,
      x = 0,
      y = 0,
      mx = 0,
      my = 0,
      lastMove = 0,
      lastFrame = 0,
      side = -1,
      active = false,
      announced = false;
    const clamp = (v: number, min: number, max: number) =>
      Math.max(min, Math.min(max, v));
    const paint = () => {
      dock.style.setProperty('--companion-x', `${x.toFixed(1)}px`);
      dock.style.setProperty('--companion-y', `${y.toFixed(1)}px`);
      if (Math.abs(x) + Math.abs(y) > 2) {
        button.dataset.roaming = 'true';
        if (!announced) {
          announced = true;
          announce();
        }
      } else delete button.dataset.roaming;
    };
    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      x = y = 0;
      active = false;
      lastFrame = 0;
      dock.style.removeProperty('--companion-x');
      dock.style.removeProperty('--companion-y');
      figure.style.removeProperty('--agent-lean');
      delete button.dataset.roaming;
    };
    const schedule = () => {
      if (!frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const tick = (now: number) => {
      frame = 0;
      if (!eligible.matches || document.hidden) {
        clear();
        return;
      }
      const elapsed = Math.min(48, Math.max(1, now - lastFrame));
      lastFrame = now;
      const following =
        active &&
        now - lastMove < 3000 &&
        !dock.matches(':hover') &&
        !button.matches(':focus-visible');
      let tx = 0,
        ty = 0;
      if (following) {
        const rect = figure.getBoundingClientRect();
        const baseX = rect.left - x + rect.width / 2,
          baseY = rect.top - y + rect.height / 2;
        const halfX = rect.width / 2,
          halfY = rect.height / 2;
        const header =
          document.querySelector('header')?.getBoundingClientRect().bottom ??
          76;
        const top = Math.max(halfY + 12, header + halfY + 14);
        const bottom = Math.max(top, window.innerHeight - halfY - 18);
        const horizontal = mx + side * 118;
        const vertical = my + (my > window.innerHeight - 150 ? -92 : 78);
        tx =
          clamp(horizontal, halfX + 16, window.innerWidth - halfX - 16) - baseX;
        ty = clamp(vertical, top, bottom) - baseY;
      }
      const factor = 1 - Math.exp(-elapsed / (following ? 205 : 150));
      const previous = x;
      x += (tx - x) * factor;
      y += (ty - y) * factor;
      figure.style.setProperty(
        '--agent-lean',
        `${clamp((x - previous) * 0.72, -10, 10).toFixed(1)}deg`
      );
      if (!following && Math.abs(x) + Math.abs(y) < 0.9) {
        clear();
        return;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    const returnHome = () => {
      active = false;
      if (Math.abs(x) + Math.abs(y) > 0) schedule();
    };
    const onMove = (event: PointerEvent) => {
      if (!eligible.matches || event.pointerType !== 'mouse') return;
      if (
        dock.contains(event.target as Node) ||
        button.matches(':focus-visible')
      ) {
        returnHome();
        return;
      }
      const delta = event.clientX - mx;
      if (!active) side = event.clientX > window.innerWidth / 2 ? -1 : 1;
      else if (Math.abs(delta) > 22) side = delta > 0 ? -1 : 1;
      mx = event.clientX;
      my = event.clientY;
      lastMove = performance.now();
      active = true;
      schedule();
    };
    const onVisibility = () => {
      if (document.hidden) clear();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('blur', clear);
    window.addEventListener('resize', clear);
    document.documentElement.addEventListener('pointerleave', returnHome);
    dock.addEventListener('pointerenter', returnHome);
    button.addEventListener('focus', clear);
    document.addEventListener('visibilitychange', onVisibility);
    eligible.addEventListener('change', clear);
    return () => {
      clear();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('blur', clear);
      window.removeEventListener('resize', clear);
      document.documentElement.removeEventListener('pointerleave', returnHome);
      dock.removeEventListener('pointerenter', returnHome);
      button.removeEventListener('focus', clear);
      document.removeEventListener('visibilitychange', onVisibility);
      eligible.removeEventListener('change', clear);
    };
  }, [avatar, launcher, open, enabled, announce]);
}
