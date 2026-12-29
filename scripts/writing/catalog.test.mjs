import test from "node:test";
import assert from "node:assert/strict";
import { previewWriting, getArticles, getArticle, getNextArticle } from "../../src/lib/writing/catalog.mjs";

const slug = "designing-a-digital-twin";

function withMode(vercel, node, check) {
  const previous = { VERCEL_ENV: process.env.VERCEL_ENV, NODE_ENV: process.env.NODE_ENV };
  process.env.VERCEL_ENV = vercel;
  process.env.NODE_ENV = node;
  try {
    check();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("production never serves draft articles, including when NODE_ENV is development", () => {
  for (const node of ["production", "development"]) {
    withMode("production", node, () => {
      assert.equal(previewWriting(), false);
      assert.ok(getArticles().every((article) => article.status === "published"));
      for (const id of [slug, "better-harness-smaller-model", "passed-first-eval-failed-fresh"]) {
        assert.equal(getArticle(id), undefined);
      }
    });
  }
});

test("preview exposes only Part One and reuses parsed Markdown", () => {
  withMode("preview", "production", () => {
    assert.equal(previewWriting(), true);
    assert.deepEqual(getArticles().map((article) => article.slug), [slug]);
    const article = getArticle(slug);
    assert.ok(article?.markdown);
    assert.equal(article.status, "draft");
    assert.strictEqual(getArticle(slug), article);
    assert.equal(getNextArticle(article), undefined);
    for (const removed of ["better-harness-smaller-model", "passed-first-eval-failed-fresh"]) {
      assert.equal(getArticle(removed), undefined);
      assert.ok(!getArticles().some((entry) => entry.slug === removed));
    }
  });
});

test("cached preview content does not change production visibility", () => {
  withMode("preview", "production", () => assert.ok(getArticle(slug)));
  withMode("production", "production", () => {
    assert.equal(previewWriting(), false);
    assert.equal(getArticle(slug), undefined);
    assert.ok(getArticles().every((article) => article.status === "published"));
  });
});

test("each approved draft has its own short nonempty TL;DR", () => {
  withMode("preview", "production", () => {
    const articles = getArticles();
    const summaries = articles.map((article) => article.tldr);
    assert.equal(new Set(summaries).size, articles.length);
    for (const summary of summaries) {
      assert.ok(typeof summary === "string" && summary.length > 0 && summary.length <= 450);
    }
  });
});
