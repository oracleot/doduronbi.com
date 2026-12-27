"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import s from "./writing.module.css";

type Props = {
  label: string;
  language: string;
  code: string;
  highlighted?: ReactNode;
};

export function CodeSnippet({ label, language, code, highlighted }: Props) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const pre = useRef<HTMLPreElement>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = async () => {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      // Keep a selectable text alternative if clipboard permissions are denied.
      pre.current?.focus();
      setStatus("error");
    }
    timer.current = setTimeout(() => setStatus("idle"), 2400);
  };

  const copied = status === "copied";
  const feedback = copied
    ? "Copied to clipboard."
    : status === "error"
      ? "Clipboard unavailable. Select the code to copy manually."
      : "";

  return (
    <div className={s.codeBlock}>
      <div className={s.codeLabel}>
        <span className={s.codeFilename}>{label}</span>
        <div className={s.codeTools}>
          <span className={s.codeLanguage}>{language}</span>
          <button
            type="button"
            className={s.copyCode}
            aria-label={copied ? "Code copied" : `Copy code from ${label}`}
            onClick={copy}
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>
      <pre ref={pre} tabIndex={0} aria-label={`${language} code: ${label}`}>
        <code>{highlighted ?? code}</code>
      </pre>
      <span className={s.codeStatus} role="status">{feedback}</span>
    </div>
  );
}
