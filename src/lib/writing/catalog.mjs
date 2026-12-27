import { loadArticles, isVisible } from "./content.mjs";

// Transitional summaries: Parts 02 and 03 remain on their reviewed JSX pages
// until the owner approves the engine and their content migration.
const legacy = [
  {
    slug: "better-harness-smaller-model",
    title: "Make the harness earn its place.",
    description: "Measuring what a small model could already do, changing its harness, and comparing the results.",
    abstract: "Measure the baseline, change the harness, then compare the models. What twenty paired questions taught me about cost and quality.",
    tldr: "Changing the harness around GPT-5.4 Nano took my portfolio chatbot from 16 to 18 acceptable answers on the same 20 synthetic questions. The two contact questions that improved needed no tool calls. I show how to compare the harness before comparing models, and account for the cost of failed answers.",
    author: "Damilola Oduronbi", series: "BUILDING DDT", part: 2,
    category: "ARCHITECTURE AND COST", status: "draft", readingMinutes: 7,
  },
  {
    slug: "passed-first-eval-failed-fresh",
    title: "My agent passed the comparative eval. Then I gave it fresh questions.",
    description: "How fresh failures changed the harness, the release gate and the size of the beta.",
    abstract: "How fresh failures changed the harness, the release gate and the size of the beta.",
    tldr: "A score of 18/20 looked promising, but only 23 answers met the criteria on a new set of 30 questions. I walk through how those failures led me to handle predictable navigation requests in code and remove a retrieval tool, then explain why a passing evaluation still wasn't enough to skip live checks. The result was a seven-day beta with a $1 spending cap.",
    author: "Damilola Oduronbi", series: "BUILDING DDT", part: 3,
    category: "EVALUATION AND RELEASE JUDGMENT", status: "draft", readingMinutes: 7,
  },
];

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
  const { articles, bySlug } = markdownCatalog();
  return [...articles, ...legacy.filter((item) => !bySlug.has(item.slug))]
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
