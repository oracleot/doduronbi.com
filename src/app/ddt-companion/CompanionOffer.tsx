"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import css from "./companion.module.css";

type Offer = { section: string; point: { x: number; y: number } | null };
type Props = {
  offer: Offer;
  label: string;
  publicBeta?: boolean;
  onYes: () => void;
  onNo: () => void;
  onDisable: () => void;
  launcher: React.RefObject<HTMLButtonElement | null>;
};

export function CompanionOffer({ offer, label, publicBeta = false, onYes, onNo, onDisable, launcher }: Props) {
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const position = () => {
      const node = card.current;
      if (!node) return;
      const origin = launcher.current?.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const point = offer.point;
      const bottom = !point && origin ? origin.top - 10 : window.innerHeight - 12;
      node.style.setProperty("--offer-max-height", `${Math.max(80, bottom - header - 12)}px`);
      const width = node.offsetWidth, height = node.offsetHeight;
      const maxX = Math.max(12, window.innerWidth - width - 12);
      const maxY = Math.max(header + 12, bottom - height);
      const desiredX = point ? (point.x + width + 22 < window.innerWidth ? point.x + 12 : point.x - width - 12) : maxX;
      const desiredY = point ? point.y - height / 2 : maxY;
      let x = Math.max(12, Math.min(maxX, desiredX));
      let y = Math.max(header + 12, Math.min(maxY, desiredY));
      if (origin && point && x + width > origin.left && y + height > origin.top && y < origin.bottom) {
        if (origin.left - width - 12 >= 12) x = origin.left - width - 12;
        else y = Math.max(header + 12, origin.top - height - 12);
      }
      node.style.setProperty("--offer-x", `${x}px`);
      node.style.setProperty("--offer-y", `${y}px`);
      node.style.setProperty("--from-x", `${(origin?.left ?? x) - x}px`);
      node.style.setProperty("--from-y", `${(origin?.top ?? y) - y}px`);
    };
    position();
    window.addEventListener("resize", position);
    return () => window.removeEventListener("resize", position);
  }, [offer, launcher]);

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && card.current?.contains(document.activeElement)) { event.preventDefault(); onNo(); }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onNo]);

  return (
    <div ref={card} data-companion-ui data-companion-offer className={css.offer} data-mobile={offer.point === null}
      style={{ "--offer-x": "12px", "--offer-y": "100px" } as CSSProperties}
      role="region" aria-label="DDT contextual offer">
      <Image className={css.offerAvatar} src="/images/dami-bot.webp" width={58} height={58} alt="" />
      <div className={css.bubble}>
        <span className={css.kicker}>DDT · {label}</span>
        <p aria-live="polite">Want me to explain this section?</p>
        {publicBeta && <div className={css.offerPrivacy}>Live AI beta · Section question sent to an AI provider. <Link href="/ddt-privacy">Privacy</Link></div>}
        <div className={css.offerActions}>
          <button type="button" className={css.primary} onClick={onYes}>Yes, please</button>
          <button type="button" onClick={onNo}>No, thanks</button>
        </div>
        <button type="button" className={css.optOut} onClick={onDisable}>Don’t offer again</button>
      </div>
    </div>
  );
}
