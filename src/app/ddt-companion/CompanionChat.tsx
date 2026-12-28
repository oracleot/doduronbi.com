"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import s from "../intent.module.css";
import css from "./companion.module.css";
import { companionPrompts, companionReply } from "@/lib/ddt/companion-mock.mjs";
import knowledge from "../../../content/ddt/knowledge.json";

export type Turn = { role: "user" | "assistant"; text: string; links?: { href: string; title: string }[] };
export const greeting: Turn = { role: "assistant", text: "Hi, I’m DDT, Dami’s AI representative. Ask me about his work, his approach, or how to get in touch." };

export function answerTurn(question: string, section: string | null = null): Turn[] {
  return [{ role: "user", text: question }, { role: "assistant", ...companionReply(question, knowledge, section) }];
}

type Props = {
  turns: Turn[];
  setTurns: React.Dispatch<React.SetStateAction<Turn[]>>;
  onClose: () => void;
  enabled: boolean;
  changeEnabled: (enabled: boolean) => void;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  fullScreen: boolean;
};

export function CompanionChat({ turns, setTurns, onClose, enabled, changeEnabled, expanded, setExpanded, fullScreen }: Props) {
  const [draft, setDraft] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => { dismiss.current?.focus(); }, []);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [turns]);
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
      const elements = [...panel.current.querySelectorAll<HTMLElement>("button:not([disabled]),a[href],textarea")].filter(el => el.getClientRects().length);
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
    const question = value.trim().slice(0, 1000);
    if (!question) return;
    setTurns(previous => [...previous, ...answerTurn(question)]);
    setDraft("");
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
        <button className={s.chatIcon} type="button" onClick={() => { setTurns([greeting]); setDraft(""); }} aria-label="New chat">+</button>
        <button className={s.chatIcon + " " + css.expand} type="button" onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Collapse DDT" : "Expand DDT"}>{expanded ? "↙" : "↗"}</button>
        <button ref={dismiss} className={s.chatIcon} type="button" onClick={onClose} aria-label="Close DDT">×</button>
      </div>
    </div>
    <div ref={transcript} className={s.chatTranscript} role="log" aria-label="Conversation" aria-live="polite">
      <div className={s.chatThread}>
        {turns.map((turn, index) => <div key={index} className={turn.role === "user" ? s.chatUserTurn : s.chatAssistantTurn}>
          {turn.role === "assistant" && <span className={s.chatSpeaker}>DDT</span>}
          <p>{turn.text}</p>
          {turn.links?.map(link => <Link key={link.href} href={link.href} className={s.chatSource} onClick={onClose}>{link.title} <span aria-hidden="true">↗</span></Link>)}
        </div>)}
      </div>
    </div>
    <div className={s.chatBottom}>
      <p className={css.mockLabel}>INTERACTION PROTOTYPE · No live model or paid calls</p>
      <div className={s.chatSuggestions} aria-label="Suggested questions">
        {companionPrompts.map(prompt => <button type="button" key={prompt} onClick={() => send(prompt)}>{prompt}</button>)}
      </div>
      <form className={s.chatComposer} onSubmit={submit}>
        <textarea aria-label="Message DDT" placeholder="Ask about Dami…" maxLength={1000} rows={2} value={draft} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
        <button className={s.chatSend} type="submit" disabled={!draft.trim()} aria-label="Send message">↑</button>
      </form>
      <div className={s.chatFineprint}>
        <span>Predefined answers · no chat storage</span>
        <button type="button" onClick={() => changeEnabled(!enabled)}>{enabled ? "Turn off proactive offers" : "Turn on proactive offers"}</button>
      </div>
    </div>
  </div>;
}
