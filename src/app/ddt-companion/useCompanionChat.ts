"use client";

import { useEffect, useRef, useState } from "react";
import knowledge from "../../../content/ddt/knowledge.json";
import { mapPreviewAnswer, parsePreviewMode, previewErrorMessage } from "@/lib/ddt/preview-client.mjs";

export type Turn = { role: "user" | "assistant"; text: string; links?: { href: string; title: string }[]; navigationNotice?: string };
type History = { role: "user" | "assistant"; content: string }[];
type Question = { text: string; section: string | null };
type Mode = "loading" | "mock" | "live" | "static" | "unavailable";

const endpoint = "/api/ddt/companion";
const greeting: Turn = { role: "assistant", text: "Hi, I’m DDT, Dami’s AI representative. Ask me about his work, his approach, or how to get in touch." };

export function useCompanionChat() {
  const [turns, setTurns] = useState<Turn[]>([greeting]);
  const [mode, setMode] = useState<Mode>("loading");
  const [access, setAccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Question | null>(null);
  const history = useRef<History>([]);
  const lock = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    fetch(endpoint, {cache: "no-store", signal: controller.signal})
      .then(async response => response.ok ? parsePreviewMode(await response.json()) : "unavailable")
      .then(value => { if (!controller.signal.aborted) setMode(value === "beta" ? "unavailable" : value as Mode); })
      .catch(() => { if (!controller.signal.aborted) setMode("unavailable"); });
    return () => { mounted.current = false; controller.abort(); };
  }, []);

  const send = async (value: string, section: string | null = null) => {
    const text = value.trim().slice(0, 1000);
    if (!text || lock.current) return false;
    setError("");
    if (mode !== "mock" && mode !== "live") {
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
    try {
      const response = await fetch(endpoint, {
        method: "POST", cache: "no-store",
        headers: {"Content-Type": "application/json", ...(mode === "live" ? {Authorization: "Bearer " + access.trim()} : {})},
        body: JSON.stringify({section: section ?? "top", engagement: section ? "explain" : "chat", question: text, history: previousHistory}),
      });
      const result = await response.json();
      if (!mounted.current) return true;
      if (!response.ok) {
        if (response.status === 401 && mode === "live") {
          setAccess("");
          setPending({text, section});
          setTurns(previous => previous.slice(0, -1));
        }
        setError(previewErrorMessage(response.status, result.error));
        return true;
      }
      const answer = mapPreviewAnswer(result, knowledge, mode);
      history.current = [...previousHistory, {role: "user", content: text}, {role: "assistant", content: answer.text}].slice(-6) as History;
      setTurns(previous => [...previous, {role: "assistant", ...answer}]);
    } catch {
      if (mounted.current) setError("DDT could not answer. Nothing was automatically retried. Please try again later.");
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
    return true;
  };

  const reset = () => {
    if (lock.current) return;
    history.current = [];
    setTurns([greeting]);
    setPending(null);
    setError("");
  };
  return { turns, mode, access, setAccess, busy, error, pending, send, reset };
}
