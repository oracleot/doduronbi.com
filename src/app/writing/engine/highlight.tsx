import type { ArticleCode } from "@/lib/writing/types";
import { highlightTokens } from "@/lib/writing/highlight.mjs";
import type { CSSProperties, ReactNode } from "react";
import css from "./engine.module.css";

export const codeKey = (language: string, code: string) => language + "\0" + code;

// Keep the original token text. No generated HTML or inline script is evaluated.
async function highlight({ language, code }: ArticleCode): Promise<ReactNode> {
  const lines = await highlightTokens(language, code);
  if (!lines) return code;
  return lines.map((line, i) => <span key={i}>
    {line.map((token, j) => <span key={j} className={css.token}
      style={{
        "--code-dark": token.variants.dark?.color,
        "--code-light": token.variants.light?.color,
      } as CSSProperties}>{token.content}</span>)}
    {i < lines.length - 1 ? "\n" : null}
  </span>);
}

export async function highlightedCodes(codes: ArticleCode[]) {
  return new Map(await Promise.all(codes.map(async (item) =>
    [codeKey(item.language, item.code), await highlight(item)] as const)));
}
