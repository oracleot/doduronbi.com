import ReactMarkdown, { type Components } from "react-markdown";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import { remarkWriting } from "@/lib/writing/markdown.mjs";
import type { Article } from "@/lib/writing/types";
import { CodeSnippet } from "../CodeSnippet";
import { ContextFlow, type Flow } from "./ContextFlow";
import { codeKey, highlightedCodes } from "./highlight";
import s from "../writing.module.css";
import css from "./engine.module.css";

function domProps<T extends { node?: unknown }>(props: T) {
  const { node, ...rest } = props;
  void node;
  return rest;
}

export async function ArticleMarkdown({ article }: { article: Article }) {
  const highlights = await highlightedCodes(article.codes);
  const components: Components = {
    p: ({ node, ...props }) => <p {...props}
      className={node?.properties["data-writing-block"] === "source-note" ? s.sourceNote : undefined} />,
    div: ({ node, ...props }) => {
      if (node?.properties["data-writing-block"] === "context-flow") {
        const flow = JSON.parse(String(node.properties["data-flow"])) as Flow;
        return <ContextFlow {...flow} />;
      }
      return <div {...props} />;
    },
    pre: ({ node, children, ...props }) => {
      const child = node?.children[0];
      if (child?.type !== "element" || child.tagName !== "code") return <pre {...props}>{children}</pre>;
      const code = child.children.map((c) => c.type === "text" ? c.value : "").join("").replace(/\n$/, "");
      const language = String(child.properties["data-code-language"] ?? "text");
      const label = String(child.properties["data-code-title"] ?? language.toUpperCase() + " example");
      return <CodeSnippet label={label} language={language.toUpperCase()} code={code}
        highlighted={highlights.get(codeKey(language, code))} />;
    },
    code: (props) => <code {...domProps(props)} className={css.inlineCode} />,
    blockquote: (props) => <blockquote {...domProps(props)} className={css.quote} />,
    ol: (props) => <ol {...domProps(props)} className={css.orderedList} />,
    h3: (props) => <h3 {...domProps(props)} className={css.heading3} />,
    a: (props) => <a {...domProps(props)} className={css.link} />,
    table: (props) => <div className={css.markdownTable}><table {...domProps(props)} /></div>,
    hr: (props) => <hr {...domProps(props)} className={css.rule} />,
    img: ({ alt, ...props }) => {
      // Article assets are ordinary Markdown images, not executable markup.
      // eslint-disable-next-line @next/next/no-img-element
      return <img {...domProps(props)} alt={alt ?? ""} className={css.image} />;
    },
  };
  return <ReactMarkdown skipHtml remarkPlugins={[remarkGfm, remarkDirective, remarkWriting]}
    components={components}>{article.markdown}</ReactMarkdown>;
}
