"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import knowledge from "../../../content/ddt/knowledge.json";
import s from "../intent.module.css";
import css from "./companion.module.css";
import { CompanionOffer } from "./CompanionOffer";
import { CompanionChat } from "./CompanionChat";
import { useCompanionChat } from "./useCompanionChat";
import { useCompanion } from "./useCompanion";

export default function CompanionPrototype({ publicBeta = false }: {publicBeta?: boolean}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [phone, setPhone] = useState(false);
  const chat = useCompanionChat(publicBeta);
  const [footerVisible, setFooterVisible] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const { offer, enabled, dismiss, changeEnabled } = useCompanion(pathname, open || chat.busy || !!chat.pending || (chat.mode !== "mock" && chat.mode !== "live" && chat.mode !== "beta" && !(publicBeta && chat.mode === "static")), launcher);
  const entry = knowledge.entries.find(item => item.section === offer?.section);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const sync = () => setPhone(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const observer = new IntersectionObserver(([item]) => setFooterVisible(item.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { setOpen(false); setExpanded(false); }, [pathname]);

  const close = useCallback(() => {
    setOpen(false); setExpanded(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }, []);
  const openChat = () => {
    dismiss(false);
    setOpen(true);
  };
  const accept = () => {
    if (!entry) return;
    dismiss(false);
    // This is a named, explicit question, not a persistent section restriction.
    void chat.send(`Explain “${entry.title}”`, entry.section);
    setOpen(true);
  };
  const decline = useCallback(() => { dismiss(true); }, [dismiss]);

  return <>
    {offer && entry && !open && <CompanionOffer offer={offer} label={entry.title} publicBeta={chat.mode === "beta"} onYes={accept} onNo={decline} onDisable={() => changeEnabled(false)} launcher={launcher} />}
    <aside className={s.agentDock + " " + css.dock} data-companion-ui data-footer-visible={footerVisible && !offer} data-open={open} data-fullscreen={open && (phone || expanded)} aria-label="Dami’s Digital Twin">
      {open && <CompanionChat chat={chat} publicBeta={publicBeta} enabled={enabled} changeEnabled={changeEnabled} onClose={close} expanded={expanded} setExpanded={setExpanded} fullScreen={phone || expanded} />}
      <button ref={launcher} className={s.agentLauncher} aria-label="Engage DDT, Dami’s Digital Twin" aria-expanded={open} aria-controls={open ? "companion-chat" : undefined} type="button" onClick={openChat}>
        <span className={s.agentAvatar + " " + css.idleAvatar} data-approached={!!offer} aria-hidden="true">
          <Image src="/images/dami-bot.webp" width={80} height={80} alt="" className={s.agentCharacter} />
        </span>
        <span className={s.agentChip}><span aria-hidden="true" className={s.agentDot} />ENGAGE DDT</span>
      </button>
    </aside>
  </>;
}
