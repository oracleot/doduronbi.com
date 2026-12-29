import { useEffect, type RefObject } from 'react';

type PreviewWindowOptions = {
  open: boolean;
  fullScreen: boolean;
  pathname: string;
  close: () => void;
  setOpen: (value: boolean) => void;
  setExpanded: (value: boolean) => void;
  dismiss: RefObject<HTMLButtonElement>;
  transcript: RefObject<HTMLDivElement>;
  panel: RefObject<HTMLDivElement>;
  turns: readonly unknown[];
  pending: boolean;
};

export function useAgentPreviewWindow({
  open,
  fullScreen,
  pathname,
  close,
  setOpen,
  setExpanded,
  dismiss,
  transcript,
  panel,
  turns,
  pending,
}: PreviewWindowOptions) {
  useEffect(() => {
    if (open) dismiss.current?.focus();
  }, [open, dismiss]);
  useEffect(() => {
    if (open && transcript.current)
      transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [open, turns, pending, transcript]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab' || !fullScreen || !panel.current) return;
      const stops = Array.from(
        panel.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']"
        )
      ).filter((el) => el.getClientRects().length > 0);
      if (!stops.length) return;
      const first = stops[0],
        last = stops[stops.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !panel.current.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !panel.current.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, fullScreen, close, panel]);
  useEffect(() => {
    if (!open || !fullScreen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, [open, fullScreen]);
  useEffect(() => {
    setOpen(false);
    setExpanded(false);
  }, [pathname, setOpen, setExpanded]);
}
