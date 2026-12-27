import ReactMarkdown, { type Components } from "react-markdown";
import { writingRemarkPlugins } from "@/lib/writing/markdown.mjs";
import type { Article } from "@/lib/writing/types";
import { CodeSnippet } from "../CodeSnippet";
import { ContextFlow } from "./ContextFlow";
import { highlightedCodes } from "./highlight";
import { createWritingComponents } from "./components.mjs";
import s from "../writing.module.css";
import css from "./engine.module.css";

export async function ArticleMarkdown({ article }: { article: Article }) {
  const highlights = await highlightedCodes(article.codes);
  const components: Components = createWritingComponents({
    highlights,
    CodeSnippet,
    ContextFlow,
    styles: s,
    css,
  });
  return <ReactMarkdown skipHtml remarkPlugins={writingRemarkPlugins}
    components={components}>{article.markdown}</ReactMarkdown>;
}
