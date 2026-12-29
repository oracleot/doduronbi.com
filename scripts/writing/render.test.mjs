import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { createWritingComponents } from "../../src/app/writing/engine/components.mjs";
import { analyzeMarkdown, writingRemarkPlugins } from "../../src/lib/writing/markdown.mjs";
import { loadArticles } from "../../src/lib/writing/content.mjs";
import { codeKey, highlightTokens } from "../../src/lib/writing/highlight.mjs";

function render(markdown, highlights = new Map()) {
  const snippets = [];
  const flows = [];
  const components = createWritingComponents({
    highlights,
    CodeSnippet: (props) => {
      snippets.push(props);
      return h("pre", null, h("code", null, props.highlighted ?? props.code));
    },
    ContextFlow: (props) => {
      flows.push(props);
      return h("figure", { "aria-label": props.label }, props.caption);
    },
    styles: { sourceNote: "source-note-test" },
    css: { image: "image-test", link: "link-test" },
  });
  const markup = renderToStaticMarkup(h(ReactMarkdown, {
    skipHtml: true,
    remarkPlugins: writingRemarkPlugins,
    components,
  }, markdown));
  return { markup, snippets, flows };
}

test("the revised article renders its exact code excerpt and matching anchor IDs", async () => {
  const article = loadArticles().find(({ slug }) => slug === "designing-a-digital-twin");
  const highlights = new Map();
  for (const { language, code } of article.codes) {
    const tokens = await highlightTokens(language, code);
    assert.ok(tokens);
    highlights.set(codeKey(language, code), h("span", { "data-highlighted": language }, code));
  }
  const { markup, snippets } = render(article.markdown, highlights);
  assert.equal(snippets.length, 1);
  for (let i = 0; i < snippets.length; i++) {
    const expected = article.codes[i];
    assert.equal(snippets[i].code, expected.code);
    assert.equal(snippets[i].label, expected.title);
    assert.equal(snippets[i].language, expected.language.toUpperCase());
    assert.strictEqual(snippets[i].highlighted, highlights.get(codeKey(expected.language, expected.code)));
    assert.match(markup, new RegExp('data-highlighted="' + expected.language + '"'));
  }
  const anchors = [...markup.matchAll(/<h2 id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(anchors, article.sections.map(({ id }) => id));
});

test("the actual rendering map still recognizes both custom block types", () => {
  const input = [
    ':::context-flow{label="Flow" caption="Example flow"}',
    "| Visitor action | Example question | On screen | Chat topic | Status |",
    "| --- | --- | --- | --- | --- |",
    "| Open | What is this? | Practice | Practice | Saved |",
    "| Scroll | Tell me more | Contact | Practice | Same topic |",
    "| Ask | How can I contact you? | Contact | Contact | New topic |",
    ":::",
    "",
    ":::source-note",
    "**References** [Example](https://example.com)",
    ":::",
  ].join("\n");
  const { markup, flows } = render(input);
  assert.equal(flows.length, 1);
  assert.equal(flows[0].rows.length, 3);
  assert.equal(flows[0].label, "Flow");
  assert.match(markup, /class="source-note-test"/);
});

test("colon prose renders literally without losing text or treating it as a directive", () => {
  const input = "Ratio was 3:1. Meeting at 10:30am. :unknown[text]\n\n## 10:30am sync";
  const { markup } = render(input);
  assert.match(markup, /Ratio was 3:1\. Meeting at 10:30am\. :unknown\[text\]/);
  assert.match(markup, /<h2 id="10-30am-sync">10:30am sync<\/h2>/);
  assert.deepEqual(analyzeMarkdown(input).sections.map(({ id }) => id), ["10-30am-sync"]);
});

test("external links have safe rel and images retain their dimensions and lazy loading", () => {
  const { markup } = render('[External](https://example.com) and [Local](/writing)\n\n![Diagram](/img.png "width=1200 height=800")');
  assert.match(markup, /<a href="https:\/\/example\.com"[^>]*rel="noopener noreferrer"/);
  assert.doesNotMatch(markup, /<a href="\/writing"[^>]*rel=/);
  assert.match(markup, /<img[^>]*width="1200"[^>]*height="800"[^>]*loading="lazy"/);
});
