import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { previewWriting, getArticles, getArticle, getNextArticle } from "../../src/lib/writing/catalog.mjs";

const slug = "designing-a-digital-twin";
const partTwoSlug = "better-harness-smaller-model";
const partThreeSlug = "passed-first-eval-failed-fresh";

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

test("production lists only published Part One, including when NODE_ENV is development", () => {
  for (const node of ["production", "development"]) {
    withMode("production", node, () => {
      assert.equal(previewWriting(), false);
      assert.deepEqual(getArticles().map((article) => article.slug), [slug]);
      assert.equal(getArticle(slug)?.status, "published");
      assert.equal(getNextArticle(getArticle(slug)), undefined);
      for (const id of ["better-harness-smaller-model", "passed-first-eval-failed-fresh"]) {
        assert.equal(getArticle(id), undefined);
      }
    });
  }
});

test("preview exposes Part One and both continuation drafts, reusing parsed Markdown", () => {
  withMode("preview", "production", () => {
    assert.equal(previewWriting(), true);
    assert.deepEqual(getArticles().map((article) => article.slug), [slug, partTwoSlug, partThreeSlug]);
    const article = getArticle(slug);
    assert.ok(article?.markdown);
    assert.equal(article.status, "published");
    assert.strictEqual(getArticle(slug), article);
    const partTwo = getArticle(partTwoSlug);
    assert.equal(partTwo.status, "draft");
    assert.equal(partTwo.part, 2);
    const toolSource = readFileSync("src/lib/ddt/tool-agent.mjs", "utf8");
    assert.equal(partTwo.codes.length, 1);
    assert.ok(toolSource.includes(partTwo.codes[0].code));
    assert.strictEqual(getNextArticle(article), partTwo);
    const partThree = getArticle(partThreeSlug);
    assert.equal(partThree.status, "draft");
    assert.equal(partThree.part, 3);
    assert.strictEqual(getNextArticle(partTwo), partThree);
    assert.equal(getNextArticle(partThree), undefined);
  });
});

test("an unpublished future part stays hidden in production even after preview caches it", async () => {
  const originalDirectory = process.cwd();
  const source = readFileSync("content/writing/" + slug + ".md", "utf8");
  const fixture = mkdtempSync(join(tmpdir(), "writing-catalog-"));
  try {
    const directory = join(fixture, "content", "writing");
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, slug + ".md"), source);
    writeFileSync(join(directory, "future-draft.md"), source
      .replace("status: published", "status: draft")
      .replace("part: 1\n", "part: 2\n")
      .replace(/^title:.*$/m, 'title: "Future draft"'));
    process.chdir(fixture);
    const isolated = await import("../../src/lib/writing/catalog.mjs?visibility-fixture");
    withMode("preview", "production", () => {
      assert.deepEqual(isolated.getArticles().map((article) => article.slug), [slug, "future-draft"]);
      assert.equal(isolated.getArticle("future-draft").status, "draft");
      assert.equal(isolated.getNextArticle(isolated.getArticle(slug)).slug, "future-draft");
    });
    for (const node of ["production", "development"]) {
      withMode("production", node, () => {
        assert.equal(isolated.previewWriting(), false);
        assert.deepEqual(isolated.getArticles().map((article) => article.slug), [slug]);
        assert.equal(isolated.getArticle("future-draft"), undefined);
        assert.equal(isolated.getNextArticle(isolated.getArticle(slug)), undefined);
      });
    }
  } finally {
    process.chdir(originalDirectory);
    rmSync(fixture, { recursive: true, force: true });
  }
});

test("each visible article has its own short nonempty TL;DR", () => {
  withMode("preview", "production", () => {
    const articles = getArticles();
    const summaries = articles.map((article) => article.tldr);
    assert.equal(new Set(summaries).size, articles.length);
    for (const summary of summaries) {
      assert.ok(typeof summary === "string" && summary.length > 0 && summary.length <= 450);
    }
  });
});
