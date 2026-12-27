import test from "node:test";
import assert from "node:assert/strict";
import { loadArticles } from "../../src/lib/writing/content.mjs";
import { highlightTokens } from "../../src/lib/writing/highlight.mjs";

test("every migrated code excerpt receives both themes without changing any text", async () => {
  const article = loadArticles().find((item) => item.slug === "designing-a-digital-twin");
  for (const { language, code } of article.codes) {
    const tokens = await highlightTokens(language, code);
    assert.ok(tokens?.flat().length > 10);
    assert.equal(tokens.map((line) => line.map((token) => token.content).join("")).join("\n"), code);
    assert.ok(tokens.flat().some((token) => token.variants.light?.color !== token.variants.dark?.color));
  }
});

test("unknown languages use original text without interpreting it", async () => {
  assert.equal(await highlightTokens("unknown-language", "<script>alert(1)</script>"), null);
  assert.equal(await highlightTokens("text", "hello"), null);
});
