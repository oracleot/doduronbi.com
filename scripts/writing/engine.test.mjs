import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeMarkdown } from "../../src/lib/writing/markdown.mjs";
import { loadArticles, parseArticle, isVisible } from "../../src/lib/writing/content.mjs";

const slug = "designing-a-digital-twin";
const source = readFileSync("content/writing/" + slug + ".md", "utf8");

test("the revised article keeps stable section links and the exact companion timing excerpt", () => {
  const article = parseArticle(source, slug);
  assert.deepEqual(article.sections.map(({ id }) => id), ["why-ddt", "proactive-help", "testing-without-model", "better-ways"]);
  const helper = "const tick = (state, section, now, active = true) => advanceCompanion(state, { section, now, active });";
  const body = "let state = tick(companionState(), \"practice\", 0);\nstate = tick(state, \"practice\", DWELL_MS - 1);\nassert.equal(state.offer, null);\nstate = tick(state, \"practice\", DWELL_MS);\nassert.equal(state.offer, \"practice\");";
  const excerpt = helper + "\n\n" + body;
  assert.deepEqual(article.codes, [{ language: "js", title: "companion.test.mjs · timing test excerpt", code: excerpt }]);
  const companionTest = readFileSync("scripts/ddt/companion.test.mjs", "utf8");
  assert.ok(companionTest.includes(helper));
  assert.ok(companionTest.includes(body.split("\n").map((line) => "  " + line).join("\n")));
  assert.ok(article.readingMinutes >= 1);
  assert.equal(article.status, "published");
});

test("authoring ordinary Markdown produces stable, unique anchors and code details", () => {
  const result = analyzeMarkdown([
    "A **paragraph** with [a link](https://example.com).",
    "## A question?",
    "## A question?",
    "## Explicit heading {#stable}",
    "```js title=\"sample.js\"",
    "const x = 1;",
    "```",
  ].join("\n"));
  assert.deepEqual(result.sections, [
    { id: "a-question", label: "A question?" },
    { id: "a-question-2", label: "A question?" },
    { id: "stable", label: "Explicit heading" },
  ]);
  assert.deepEqual(result.codes, [{ language: "js", title: "sample.js", code: "const x = 1;" }]);
});

test("reading estimates grow with article length", () => {
  assert.equal(analyzeMarkdown("a").readingMinutes, 1);
  assert.equal(analyzeMarkdown("word ".repeat(361)).readingMinutes, 3);
});

test("rejects unknown directives, invalid schema, duplicate IDs and raw HTML", () => {
  for (const bad of [
    ":::unknown\ntext\n:::",
    "::unknown",
    "# H1",
    "### H3",
    "###### H6",
    "## Title {#Bad_Id}",
    "## Title {#foo:bar}",
    "## Title {#bad**x**}",
    "## Title {#missing",
    ":::context-flow\ntext\n:::",
    ":::source-note\nfirst\n\nsecond\n:::",
    "## A {#same}\n\n## B {#same}",
    "<script>alert(1)</script>",
    "```js invalid\ncode\n```",
  ]) assert.throws(() => analyzeMarkdown(bad));
});

test("draft metadata deliberately excludes drafts from production", () => {
  const draft = parseArticle(source.replace("status: published", "status: draft"), slug);
  assert.equal(draft.status, "draft");
  assert.equal(isVisible(draft, false), false);
  assert.equal(isVisible(draft, true), true);
  assert.equal(isVisible(parseArticle(source, slug), false), true);
  assert.throws(() => parseArticle(source, "../private"));
  assert.throws(() => parseArticle(source.replace("status: published", "status: unknown"), slug));
  assert.throws(() => parseArticle(source.replace("part: 1", "part: 1\npart: 2"), slug));
  assert.ok(loadArticles().some((article) => article.slug === slug));
});

test("context comparison rejects markup nested in cells", () => {
  for (const invalid of ["<b>hello</b>", "**bold**", "[link](https://example.com)"]) {
    assert.throws(() => analyzeMarkdown([
      ':::context-flow{label="Flow" caption="Caption"}',
      "| Visitor action | Example question | On screen | Chat topic | Status |",
      "| --- | --- | --- | --- | --- |",
      "| Open | " + invalid + " | Practice | Practice | Saved |",
      ":::",
    ].join("\n")));
  }
});

test("standalone articles do not need a series or part", () => {
  const standalone = parseArticle(source.replace("series: BUILDING DDT\npart: 1\n", ""), "standalone");
  assert.equal(standalone.series, undefined);
  assert.equal(standalone.part, undefined);
  assert.throws(() => parseArticle(source.replace("part: 1\n", ""), slug));
});

test("colon words, ratios and times are normal text, even inside a heading", () => {
  const result = analyzeMarkdown("Ratio was 3:1. Meeting at 10:30am. :word\n\n## 10:30am sync");
  assert.deepEqual(result.sections, [{ id: "10-30am-sync", label: "10:30am sync" }]);
});

test("images require real positive integer dimensions", () => {
  assert.doesNotThrow(() => analyzeMarkdown('![Diagram](/example.png "width=1200 height=800")'));
  for (const invalid of [
    "![Diagram](/example.png)",
    '![Diagram](/example.png "width=0 height=800")',
    '![Diagram](/example.png "width=100 height=2.5")',
    "![Diagram][example]\n\n[example]: /example.png",
  ]) assert.throws(() => analyzeMarkdown(invalid));
});

test("escaped braces and inline-code heading examples remain literal", () => {
  const { sections } = analyzeMarkdown("## Escaped \\{#example\\}\n\n## Code `{#example}`");
  assert.deepEqual(sections.map(({ label }) => label), ["Escaped {#example}", "Code {#example}"]);
});

test("TL;DR metadata is required and must fit one short paragraph", () => {
  const article = parseArticle(source, slug);
  assert.ok(article.tldr.length > 0 && article.tldr.length <= 450);
  assert.throws(() => parseArticle(source.replace(/^tldr:.*\n/m, ""), slug));
  assert.throws(() => parseArticle(source.replace(/^tldr:.*$/m, 'tldr: ""'), slug));
  assert.throws(() => parseArticle(source.replace(/^tldr:.*$/m, 'tldr: "' + "x".repeat(451) + '"'), slug));
});
