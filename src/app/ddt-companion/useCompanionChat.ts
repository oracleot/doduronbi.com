"use client";

import { useEffect, useRef, useState } from "react";
import knowledge from "../../../content/ddt/knowledge.json";
import { revealValidatedAnswer } from "@/lib/ddt/progressive-answer.mjs";
import { mapPreviewAnswer, previewErrorMessage } from "@/lib/ddt/preview-client.mjs";
import { companionEndpoint, companionClientMode, betaTerminalError, staticCompanionReply, betaClientError } from "@/lib/ddt/companion-client.mjs";

export type Turn = { role: "user" | "assistant"; text: string; links?: { href: string; title: string }[]; navigationNotice?: string };
type History = { role: "user" | "assistant"; content: string }[];
type Question = { text: string; section: string | null };
type Mode = "loading" | "mock" | "live" | "beta" | "static" | "unavailable";

const greeting: Turn = { role: "assistant", text: "Hi, I’m DDT, Dami’s AI representative. Ask me about his work, his approach, or how to get in touch." };

export function useCompanionChat(publicBeta = false) {
  const endpoint = companionEndpoint(publicBeta);
  const [turns, setTurns] = useState<Turn[]>([greeting]);
  const [mode, setMode] = useState<Mode>("loading");
  const [access, setAccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [revealing, setRevealing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Question | null>(null);
  const history = useRef<History>([]);
  const lock = useRef(false);
  const mounted = useRef(true);
  const expiresAt = useRef<number | null>(null);
  const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    fetch(endpoint, {cache: "no-store", signal: controller.signal})
      .then(async response => response.ok ? await response.json() : {mode: "unavailable"})
      .then(value => {
        if (controller.signal.aborted) return;
        const nextMode = companionClientMode(value, publicBeta);
        if (nextMode === "beta" && Number.isSafeInteger(value.endsAt)) {
          expiresAt.current = value.endsAt * 1000;
          const delay = expiresAt.current! - Date.now();
          if (delay <= 0) { setMode("static"); return; }
          expiryTimer.current = setTimeout(() => setMode("static"), delay);
        }
        setMode(nextMode as Mode);
      })
      .catch(() => { if (!controller.signal.aborted) setMode("unavailable"); });
    return () => {
      mounted.current = false;
      controller.abort();
      if (expiryTimer.current !== null) clearTimeout(expiryTimer.current);
    };
  }, [endpoint, publicBeta]);

  const send = (value: string, section: string | null = null): boolean => {
    const text = value.trim().slice(0, 1000);
    if (!text || lock.current) return false;
    setError("");
    if (mode === "static" && publicBeta) {
      // A new, explicit user question uses only local, approved portfolio data.
      // The previously failed paid question is never silently replayed.
      const answer = staticCompanionReply(text, knowledge, section);
      setTurns(previous => [...(section ? [greeting] : previous), {role: "user", text}, {role: "assistant", ...answer}]);
      history.current = [];
      return true;
    }
    if (mode === "beta" && expiresAt.current !== null && Date.now() >= expiresAt.current) {
      setMode("static");
      setError("The live beta has ended. Ask again to use the static portfolio guide.");
      return false;
    }
    if (mode !== "mock" && mode !== "live" && mode !== "beta") {
      setError("DDT answers are temporarily unavailable. Please try again after refreshing.");
      return false;
    }
    if (mode === "live" && !access.trim()) {
      setPending({text, section});
      return true;
    }
    lock.current = true;
    setBusy(true);
    setPending(null);
    setTurns(previous => [...(section ? [greeting] : previous), {role: "user", text}]);
    if (section) history.current = [];
    const previousHistory = history.current.slice(-6);
    void complete();
    return true;

    async function complete() {
      try {
        const response = await fetch(endpoint, {
          method: "POST", cache: "no-store",
          headers: {"Content-Type": "application/json", ...(mode === "live" ? {Authorization: "Bearer " + access.trim()} : {})},
          body: JSON.stringify({section: section ?? "top", engagement: section ? "explain" : "chat", question: text, history: previousHistory}),
        });
        const result = await response.json();
        if (!mounted.current) return;
        if (!response.ok) {
          if (response.status === 401 && mode === "live") {
            setAccess("");
            setPending({text, section});
            setTurns(previous => previous.slice(0, -1));
          }
          if (mode === "beta") {
            if (betaTerminalError(response.status, result.error)) {
              setMode("static");
              history.current = [];
            } else if (response.status === 401 && result.error === "beta-session-required") {
              // Renew the signed session only; do not re-submit the question.
              try {
                const session = await fetch(endpoint, {cache: "no-store"});
                if (session.ok && companionClientMode(await session.json(), true) === "static" && mounted.current) setMode("static");
              } catch {}
            }
            if (mounted.current) setError(betaClientError(response.status, result.error));
          } else setError(previewErrorMessage(response.status, result.error));
          return;
        }
        const answer = mapPreviewAnswer(result, knowledge, mode);
        // Only validated, fully accounted-for responses reach this presentation step.
        const complete = await revealValidatedAnswer(answer.text, setRevealing, {
          active: () => mounted.current,
          skip: () => document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
        if (!complete || !mounted.current) return;
        history.current = [...previousHistory, {role: "user", content: text}, {role: "assistant", content: answer.text.slice(0, 1600)}].slice(-6) as History;
        setTurns(previous => [...previous, {role: "assistant", ...answer}]);
      } catch {
        if (mounted.current) setError("DDT could not answer. Nothing was automatically retried. Please try again later.");
      } finally {
        lock.current = false;
        if (mounted.current) { setRevealing(null); setBusy(false); }
      }
    }
  };

  const reset = () => {
    if (lock.current) return;
    history.current = [];
    setTurns([greeting]);
    setPending(null);
    setError("");
  };
  return { turns, mode, access, setAccess, busy, revealing, error, pending, send, reset };
}
