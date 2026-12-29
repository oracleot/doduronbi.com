"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { advanceCompanion, companionState, dismissCompanion, mostVisibleSection, SECTIONS, visitSnapshot } from "@/lib/ddt/companion.mjs";

type Point = { x: number; y: number };
type Offer = { section: string; point: Point | null };
const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const VISIT_KEY = "ddt-companion-visit-v1";
const OPT_OUT = "ddt-companion-opt-out-v1";

function visibleSection(pathname: string) {
  const ids = pathname === "/" ? SECTIONS.filter(id => id !== "writing") : pathname === "/writing" ? ["writing"] : [];
  const rects = ids.flatMap(id => {
    const element = id === "writing" ? document.querySelector("main") : document.getElementById(id);
    if (!element) return [];
    const { top, bottom } = element.getBoundingClientRect();
    return [{ id, top, bottom }];
  });
  return mostVisibleSection(rects, window.innerHeight, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0);
}

function sectionAt(point: Point, pathname: string, existing: string | null, ignoreOverlay = false) {
  const element = ignoreOverlay
    ? document.elementsFromPoint(point.x, point.y).find(node => !node.closest("[data-companion-ui]"))
    : document.elementFromPoint(point.x, point.y);
  if (!element) return null;
  if (element.closest("[data-companion-ui]")) return existing;
  if (element.closest("header,footer")) return null;
  if (pathname === "/writing") return element.closest("main") ? "writing" : null;
  if (pathname !== "/") return null;
  const section = element.closest("[id]");
  for (let node: Element | null = section; node; node = node.parentElement) {
    if (SECTIONS.includes(node.id) && node.id !== "writing") return node.id;
  }
  return null;
}

export function useCompanion(pathname: string, chatOpen: boolean, launcher: RefObject<HTMLButtonElement | null>) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [offer, setOffer] = useState<Offer | null>(null);
  const machine = useRef(companionState());
  const point = useRef<Point | null>(null);
  const pointerOutside = useRef(false);
  const keyboardMode = useRef(false);
  const existingOffer = useRef<Offer | null>(null);

  const syncOffer = useCallback((section: string | null, pos: Point | null = null) => {
    if (existingOffer.current?.section === section || (!existingOffer.current && !section)) return;
    if (!section && document.activeElement?.closest("[data-companion-offer]")) {
      launcher.current?.focus({ preventScroll: true });
    }
    const next = section ? { section, point: pos } : null;
    existingOffer.current = next;
    setOffer(next);
  }, [launcher]);

  const persist = useCallback(() => {
    try { sessionStorage.setItem(VISIT_KEY, JSON.stringify(visitSnapshot(machine.current))); } catch {}
  }, []);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(VISIT_KEY);
      if (saved) machine.current = companionState(JSON.parse(saved) ?? {});
    } catch {}
    try {
      setEnabled(localStorage.getItem(OPT_OUT) !== "yes" && localStorage.getItem("doduronbi-agent-follow") !== "off");
    } catch { setEnabled(true); }
    setReady(true);
  }, []);

  const dismiss = useCallback((snooze = true) => {
    machine.current = dismissCompanion(machine.current, Date.now(), snooze);
    persist();
    syncOffer(null);
  }, [persist, syncOffer]);

  const changeEnabled = useCallback((value: boolean) => {
    setEnabled(value);
    dismiss(false);
    try {
      localStorage.setItem(OPT_OUT, value ? "no" : "yes");
      if (value) localStorage.setItem("doduronbi-agent-follow", "on");
    } catch {}
  }, [dismiss]);

  useEffect(() => {
    point.current = null;
    dismiss(false);
    if (!ready || !enabled || chatOpen) return;
    const fine = window.matchMedia(FINE_POINTER);
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        pointerOutside.current = false;
        keyboardMode.current = false;
        point.current = { x: event.clientX, y: event.clientY };
      }
    };
    const onLeave = () => { point.current = null; pointerOutside.current = true; keyboardMode.current = false; dismiss(false); };
    const onPointerLeave = (event: PointerEvent) => { if (fine.matches && event.pointerType === "mouse") onLeave(); };
    const onKeyboard = (event: KeyboardEvent) => {
      if (existingOffer.current || event.target instanceof Element && event.target.closest("[data-companion-ui]")) return;
      pointerOutside.current = false; keyboardMode.current = true; point.current = null;
    };
    const onVisibility = () => { if (document.hidden) dismiss(false); };
    const tick = () => {
      const active = !document.hidden && document.hasFocus() && !(fine.matches && pointerOutside.current);
      const pos = fine.matches ? point.current : null;
      const section = pos ? sectionAt(pos, pathname, machine.current.offer) : !fine.matches || keyboardMode.current ? visibleSection(pathname) : null;
      const next = advanceCompanion(machine.current, { section, now: Date.now(), active });
      if (next !== machine.current) {
        const shown = next.offered.length !== machine.current.offered.length;
        machine.current = next;
        if (shown) persist();
        syncOffer(next.offer, pos);
      }
    };
    const onScroll = () => {
      const anchor = existingOffer.current?.point;
      if (machine.current.offer && (anchor ? sectionAt(anchor, pathname, null, true) : visibleSection(pathname)) !== machine.current.offer) dismiss(false);
      tick();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", onKeyboard);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    const interval = window.setInterval(tick, 200);
    tick();
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKeyboard);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname, chatOpen, enabled, ready, dismiss, persist, syncOffer]);

  return { offer, enabled, dismiss, changeEnabled };
}
