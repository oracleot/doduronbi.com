import { createElement as h } from "react";
import { codeKey } from "../../../lib/writing/highlight.mjs";

function domProps({ node, ...props }) {
  void node;
  return props;
}

function codeBlock({ node, children, ...props }, highlights, CodeSnippet) {
  const child = node?.children[0];
  if (child?.type !== "element" || child.tagName !== "code") {
    return h("pre", props, children);
  }
  // remark-rehype appends one newline; preserve all authored whitespace before it.
  const code = child.children.map((c) => c.type === "text" ? c.value : "")
    .join("").replace(/\n$/, "");
  const language = String(child.properties["data-code-language"] ?? "text");
  const label = String(child.properties["data-code-title"] ?? language.toUpperCase() + " example");
  return h(CodeSnippet, {
    label,
    language: language.toUpperCase(),
    code,
    highlighted: highlights.get(codeKey(language, code)),
  });
}

function isExternal(href) {
  return typeof href === "string" && /^(?:https?:)?\/\//i.test(href);
}

// The same component mapping is used in the Next page and server-rendered tests.
// Inject components/styles so the render path can be tested without CSS-module loaders.
/** @returns {import("react-markdown").Components} */
export function createWritingComponents({ highlights, CodeSnippet, ContextFlow, styles, css }) {
  return {
    p: ({ node, ...props }) => h("p", {
      ...props,
      className: node?.properties["data-writing-block"] === "source-note" ? styles.sourceNote : undefined,
    }),
    div: ({ node, ...props }) => {
      if (node?.properties["data-writing-block"] === "context-flow") {
        return h(ContextFlow, JSON.parse(String(node.properties["data-flow"])));
      }
      return h("div", props);
    },
    pre: (props) => codeBlock(props, highlights, CodeSnippet),
    code: (props) => h("code", { ...domProps(props), className: css.inlineCode }),
    blockquote: (props) => h("blockquote", { ...domProps(props), className: css.quote }),
    ol: (props) => h("ol", { ...domProps(props), className: css.orderedList }),
    a: (props) => h("a", {
      ...domProps(props),
      className: css.link,
      rel: isExternal(props.href) ? "noopener noreferrer" : undefined,
    }),
    table: (props) => h("div", { className: css.markdownTable }, h("table", domProps(props))),
    hr: (props) => h("hr", { ...domProps(props), className: css.rule }),
    img: ({ alt, ...props }) => h("img", {
      ...domProps(props),
      alt: alt ?? "",
      className: css.image,
      loading: "lazy",
    }),
  };
}
