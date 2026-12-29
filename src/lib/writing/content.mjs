import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseDocument } from "yaml";
import { analyzeMarkdown } from "./markdown.mjs";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const textFields = ["title", "description", "abstract", "tldr", "author", "category"];

export function parseArticle(source, slug) {
  if (!slugPattern.test(slug)) throw new Error("Invalid article slug");
  const match = /^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error("Missing article frontmatter: " + slug);
  const doc = parseDocument(match[1], { uniqueKeys: true });
  if (doc.errors.length || doc.warnings.length) throw new Error("Invalid frontmatter: " + slug);
  const data = doc.toJS({ maxAliasCount: 0 });
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid article metadata");
  for (const key of Object.keys(data)) {
    if (![...textFields, "series", "part", "status"].includes(key)) throw new Error("Unknown metadata field: " + key);
  }
  for (const field of textFields) {
    if (typeof data[field] !== "string" || !data[field].trim()) throw new Error("Missing metadata: " + field);
  }
  if (data.tldr.length > 450 || /[\r\n]/.test(data.tldr.trim())) {
    throw new Error("TL;DR must be one short paragraph (450 characters or fewer)");
  }
  if (data.series !== undefined || data.part !== undefined) {
    if (typeof data.series !== "string" || !data.series.trim()
      || !Number.isInteger(data.part) || data.part < 1) throw new Error("Series and positive part must be provided together");
  }
  if (!["draft", "published"].includes(data.status)) throw new Error("Invalid article status");
  const markdown = match[2].trim();
  if (!markdown) throw new Error("Empty article: " + slug);
  return { slug, ...data, markdown, ...analyzeMarkdown(markdown) };
}

export function loadArticles(directory = join(process.cwd(), "content/writing")) {
  const articles = readdirSync(directory)
    .filter((file) => file.endsWith(".md"))
    .map((file) => parseArticle(readFileSync(join(directory, file), "utf8"), file.slice(0, -3)));
  const parts = new Set();
  for (const article of articles) {
    if (!article.series) continue;
    const key = article.series + ":" + article.part;
    if (parts.has(key)) throw new Error("Duplicate series part: " + key);
    parts.add(key);
  }
  return articles.sort((a, b) => (a.series ?? "").localeCompare(b.series ?? "") || (a.part ?? 0) - (b.part ?? 0) || a.slug.localeCompare(b.slug));
}

export function isVisible(article, preview) {
  return article.status === "published" || preview;
}
