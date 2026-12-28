"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import s from "../intent.module.css";
import css from "./companion.module.css";
import { companionPrompts } from "@/lib/ddt/companion-mock.mjs";
import type { useCompanionChat } from "./useCompanionChat";

type Props = {
  chat: ReturnType<typeof useCompanionChat>;
  publicBeta: boolean;
  onClose: () => void;
  enabled: boolean;
  changeEnabled: (enabled: boolean) => void;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  fullScreen: boolean;
};

export function CompanionChat({ chat, publicBeta, onClose, enabled, changeEnabled, expanded, setExpanded, fullScreen }: Props) {
  const { turns, mode, access, setAccess, busy, error, pending, reset } = chat;
  const canSend = !busy && !pending && (mode === "mock" || mode === "live" || mode === "beta" || (publicBeta && mode === "static"));
  const [draft, setDraft] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => { dismiss.current?.focus(); }, []);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [turns, busy, error, pending]);
  useEffect(() => {
    if (!fullScreen) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dock = panel.current?.closest("aside");
    const siblings = Array.from(dock?.parentElement?.children ?? []).filter((element): element is HTMLElement => element instanceof HTMLElement && element !== dock);
    const previous = siblings.map(element => [element, element.inert] as const);
    siblings.forEach(element => { element.inert = true; });
    return () => {
      document.body.style.overflow = old;
      previous.forEach(([element, inert]) => { element.inert = inert; });
    };
  }, [fullScreen]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
      if (event.key !== "Tab" || !fullScreen || !panel.current) return;
      const elements = [...panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),a[href],textarea:not([disabled]),input:not([disabled])")].filter(el => el.getClientRects().length);
      const first = elements[0], last = elements.at(-1);
      if (event.shiftKey && (document.activeElement === first || !panel.current.contains(document.activeElement)) && last) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.current.contains(document.activeElement)) && first) {
        event.preventDefault(); first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose, fullScreen]);

  const send = (value: string) => {
    if (!canSend || !value.trim()) return;
    void chat.send(value).then(accepted => { if (accepted) setDraft(""); });
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(draft);
  };

  return <div ref={panel} data-companion-ui className={s.agentPanel + " " + s.chatPanel + (fullScreen ? " " + s.agentPanelExpanded : "")}
    id="companion-chat" role={fullScreen ? "dialog" : "region"} aria-modal={fullScreen ? true : undefined} aria-labelledby="companion-chat-title">
    <div className={s.chatHeader}>
      <div className={s.chatIdentity}>
        <span className={s.chatAvatar}><Image src="/images/dami-bot.webp" width={42} height={42} alt="" /></span>
        <div><h2 id="companion-chat-title">DDT</h2><span>Dami’s Digital Twin</span></div>
      </div>
      <div className={s.agentWindowActions}>
        <button className={s.chatIcon} type="button" disabled={busy} onClick={() => { reset(); setDraft(""); }} aria-label="New chat">+</button>
        <button className={s.chatIcon + " " + css.expand} type="button" onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Collapse DDT" : "Expand DDT"}>{expanded ? "↙" : "↗"}</button>
        <button ref={dismiss} className={s.chatIcon} type="button" onClick={onClose} aria-label="Close DDT">×</button>
      </div>
    </div>
    <div ref={transcript} className={s.chatTranscript} role="log" aria-label="Conversation" aria-live="polite">
      <div className={s.chatThread}>
        {turns.map((turn, index) => <div key={index} className={turn.role === "user" ? s.chatUserTurn : s.chatAssistantTurn}>
          {turn.role === "assistant" && <span className={s.chatSpeaker}>DDT</span>}
          <p>{turn.text}</p>
          {turn.navigationNotice && <p>{turn.navigationNotice}</p>}
          {turn.links?.map(link => <Link key={link.href} href={link.href} className={s.chatSource} onClick={onClose}>{link.title} <span aria-hidden="true">↗</span></Link>)}
        </div>)}
        {pending && <div className={s.chatUserTurn}><p>{pending.text}</p></div>}
        {busy && <p role="status">DDT is thinking…</p>}
        {error && <p role="status">{error}</p>}
      </div>
    </div>
    <div className={s.chatBottom}>
      <p className={css.mockLabel}>{mode === "mock" ? "PREVIEW SIMULATION · No live model or paid calls" : mode === "live" ? "PROTECTED LIVE PREVIEW · GPT-5.4 Nano" : mode === "beta" ? "PUBLIC BETA · Live AI" : publicBeta && mode === "static" ? "STATIC PORTFOLIO GUIDE · No live AI" : mode === "loading" ? "Checking answer availability…" : "Live answers unavailable"}</p>
      {mode === "beta" && <p className={s.chatNotice}>Questions and recent messages are sent to an AI provider. DDT does not save chats; don’t share personal or confidential information. <Link href="/ddt-privacy" onClick={onClose}>Privacy</Link></p>}
      {mode === "live" && <div className={css.access}>
        <label htmlFor="companion-access">Preview access code</label>
        <input id="companion-access" type="password" autoComplete="off" maxLength={128} value={access} disabled={busy} onChange={event => setAccess(event.target.value)} />
        {pending && <button type="button" disabled={!access.trim() || busy} onClick={() => void chat.send(pending.text, pending.section)}>Unlock and send</button>}
      </div>}
      <div className={s.chatSuggestions} aria-label="Suggested questions">
        {companionPrompts.map(prompt => <button type="button" key={prompt} disabled={!canSend} onClick={() => send(prompt)}>{prompt}</button>)}
      </div>
      <form className={s.chatComposer} onSubmit={submit}>
        <textarea aria-label="Message DDT" placeholder="Ask about Dami…" maxLength={1000} disabled={!canSend} rows={2} value={draft} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
        <button className={s.chatSend} type="submit" disabled={!canSend || !draft.trim()} aria-label="Send message">↑</button>
      </form>
      <div className={s.chatFineprint}>
        <span>{mode === "live" ? "Questions and recent messages sent to model provider; no app chat storage. Avoid private information." : mode === "beta" ? "Public beta · No app chat storage" : publicBeta && mode === "static" ? "Predefined answers · No chat storage" : "Simulated answers · no chat storage"}</span>
        <button type="button" onClick={() => changeEnabled(!enabled)}>{enabled ? "Turn off proactive offers" : "Turn on proactive offers"}</button>
      </div>
    </div>
  </div>;
}
