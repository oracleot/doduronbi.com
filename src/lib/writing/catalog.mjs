import { loadArticles, isVisible } from "./content.mjs";

export function previewWriting() {
  // Explicit production takes precedence even if a local environment is misconfigured.
  if (process.env.VERCEL_ENV === "production") return false;
  return process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development";
}

let cachedCatalog;

function readCatalog() {
  const articles = loadArticles();
  return { articles, bySlug: new Map(articles.map((article) => [article.slug, article])) };
}

function markdownCatalog() {
  // Dev edits should be seen on reload; builds and deployed processes use immutable content.
  if (process.env.NODE_ENV === "development") return readCatalog();
  return cachedCatalog ??= readCatalog();
}

export function getArticles() {
  const { articles } = markdownCatalog();
  return articles
    .filter((item) => isVisible(item, previewWriting()))
    .sort((a, b) => (a.series ?? "").localeCompare(b.series ?? "") || (a.part ?? 0) - (b.part ?? 0) || a.slug.localeCompare(b.slug));
}

export function getArticle(slug) {
  const article = markdownCatalog().bySlug.get(slug);
  return article && isVisible(article, previewWriting()) ? article : undefined;
}

export function getNextArticle(article) {
  if (!article.series || !article.part) return undefined;
  return getArticles().find((item) => item.series === article.series && (item.part ?? 0) > article.part);
}

export const partLabel = (part) => "PART " + String(part).padStart(2, "0");
