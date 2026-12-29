"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import windowStyles from "./chat-window.module.css";
import transcriptStyles from "./chat-transcript.module.css";
import composerStyles from "./chat-composer.module.css";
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
  const { turns, mode, access, setAccess, busy, revealing, error, pending, reset } = chat;
  const canSend = !busy && !pending && (mode === "mock" || mode === "live" || mode === "beta" || (publicBeta && mode === "static"));
  const [draft, setDraft] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => { dismiss.current?.focus(); }, []);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [turns, busy, revealing, error, pending]);
  useEffect(() => {
    if (!fullScreen) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dock = panel.current?.closest("[data-ddt-dock]");
    const site = dock?.closest("[data-theme]") ?? dock?.parentElement;
    const siblings: HTMLElement[] = [];
    for (let branch = dock; branch && branch !== site; branch = branch.parentElement) {
      for (const sibling of branch.parentElement?.children ?? []) {
        if (sibling instanceof HTMLElement && sibling !== branch) siblings.push(sibling);
      }
    }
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
    if (chat.send(value)) setDraft("");
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(draft);
  };

  return <div ref={panel} data-companion-ui className={windowStyles.agentPanel + " " + windowStyles.chatPanel + (fullScreen ? " " + windowStyles.agentPanelExpanded : "")}
    id="companion-chat" role={fullScreen ? "dialog" : "region"} aria-modal={fullScreen ? true : undefined} aria-labelledby="companion-chat-title">
    <div className={windowStyles.chatHeader}>
      <div className={windowStyles.chatIdentity}>
        <span className={windowStyles.chatAvatar}><Image src="/images/dami-bot.webp" width={42} height={42} alt="" /></span>
        <div><h2 id="companion-chat-title">DDT{mode === "beta" && <span className={css.betaBadge}>Beta</span>}</h2><span>Dami’s Digital Twin</span></div>
      </div>
      <div className={windowStyles.agentWindowActions}>
        <button className={windowStyles.chatIcon} type="button" disabled={busy} onClick={() => { reset(); setDraft(""); }} aria-label="New chat">+</button>
        <button className={windowStyles.agentExpand + " " + windowStyles.chatIcon + " " + css.expand} type="button" onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Collapse DDT" : "Expand DDT"} aria-pressed={expanded} title={expanded ? "Collapse" : "Expand"}>
          <svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{expanded ? <path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6" /> : <path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6" />}</svg>
        </button>
        <button ref={dismiss} className={windowStyles.chatIcon} type="button" onClick={onClose} aria-label="Close DDT">×</button>
      </div>
    </div>
    <div ref={transcript} className={transcriptStyles.chatTranscript} role="log" aria-label="Conversation" aria-live="polite">
      <div className={transcriptStyles.chatThread}>
        {turns.map((turn, index) => <div key={index} className={turn.role === "user" ? transcriptStyles.chatUserTurn : transcriptStyles.chatAssistantTurn}>
          {turn.role === "assistant" && <span className={transcriptStyles.chatSpeaker}>DDT</span>}
          <p>{turn.text}</p>
          {turn.navigationNotice && <p>{turn.navigationNotice}</p>}
          {turn.links?.map(link => <Link key={link.href} href={link.href} className={transcriptStyles.chatSource} onClick={onClose}>{link.title} <span aria-hidden="true">↗</span></Link>)}
        </div>)}
        {pending && <div className={transcriptStyles.chatUserTurn}><p>{pending.text}</p></div>}
        {revealing !== null && <div className={transcriptStyles.chatAssistantTurn} aria-hidden="true"><span className={transcriptStyles.chatSpeaker}>DDT</span><p>{revealing}</p></div>}
        {busy && revealing === null && <p role="status">DDT is thinking…</p>}
        {error && <p role="status">{error}</p>}
      </div>
    </div>
    <div className={composerStyles.chatBottom}>
      {mode !== "beta" && <p className={css.mockLabel}>{mode === "mock" ? "PREVIEW SIMULATION · No live model or paid calls" : mode === "live" ? "PROTECTED LIVE PREVIEW · GPT-5.4 Nano" : publicBeta && mode === "static" ? "STATIC PORTFOLIO GUIDE · No live AI" : mode === "loading" ? "Checking answer availability…" : "Live answers unavailable"}</p>}
      {mode === "beta" && <p className={composerStyles.chatNotice}>Questions and recent messages are sent to an AI provider. DDT does not save chats; don’t share personal or confidential information. <Link href="/ddt-privacy" onClick={onClose}>Privacy</Link></p>}
      {mode === "live" && <div className={css.access}>
        <label htmlFor="companion-access">Preview access code</label>
        <input id="companion-access" type="password" autoComplete="off" maxLength={128} value={access} disabled={busy} onChange={event => setAccess(event.target.value)} />
        {pending && <button type="button" disabled={!access.trim() || busy} onClick={() => void chat.send(pending.text, pending.section)}>Unlock and send</button>}
      </div>}
      <div className={composerStyles.chatSuggestions} aria-label="Suggested questions">
        {companionPrompts.map(prompt => <button type="button" key={prompt} disabled={!canSend} onClick={() => send(prompt)}>{prompt}</button>)}
      </div>
      <form className={composerStyles.chatComposer} onSubmit={submit}>
        <textarea aria-label="Message DDT" placeholder="Ask about Dami…" maxLength={1000} disabled={!canSend} rows={2} value={draft} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
        <button className={composerStyles.chatSend} type="submit" disabled={!canSend || !draft.trim()} aria-label="Send message">↑</button>
      </form>
      <div className={composerStyles.chatFineprint}>
        <span>{mode === "live" ? "Questions and recent messages sent to model provider; no app chat storage. Avoid private information." : mode === "beta" ? "No app chat storage" : publicBeta && mode === "static" ? "Predefined answers · No chat storage" : "Simulated answers · no chat storage"}</span>
        <button type="button" onClick={() => changeEnabled(!enabled)}>{enabled ? "Turn off proactive offers" : "Turn on proactive offers"}</button>
      </div>
    </div>
  </div>;
}
