import { loadArticles, isVisible } from "./content.mjs";
import type { Article, ArticleSummary } from "./types";

// Transitional summaries: Parts 02 and 03 remain on their reviewed JSX pages
// until the owner approves the engine and their content migration.
const legacy: ArticleSummary[] = [
  {
    slug: "better-harness-smaller-model",
    title: "Make the harness earn its place.",
    description: "Measuring what a small model could already do, changing its harness, and comparing the results.",
    abstract: "Measure the baseline, change the harness, then compare the models. What twenty paired questions taught me about cost and quality.",
    author: "Damilola Oduronbi", series: "BUILDING DDT", part: 2,
    category: "ARCHITECTURE AND COST", status: "draft", readingMinutes: 7,
  },
  {
    slug: "passed-first-eval-failed-fresh",
    title: "My agent passed the comparative eval. Then I gave it fresh questions.",
    description: "How fresh failures changed the harness, the release gate and the size of the beta.",
    abstract: "How fresh failures changed the harness, the release gate and the size of the beta.",
    author: "Damilola Oduronbi", series: "BUILDING DDT", part: 3,
    category: "EVALUATION AND RELEASE JUDGMENT", status: "draft", readingMinutes: 7,
  },
];

export const previewWriting = () =>
  process.env.VERCEL_ENV === "preview" || process.env.NODE_ENV === "development";

function markdownArticles() {
  return loadArticles() as Article[];
}

export function getArticles(): ArticleSummary[] {
  const markdown = markdownArticles();
  return [...markdown, ...legacy.filter((item) => !markdown.some((a) => a.slug === item.slug))]
    .filter((item) => isVisible(item, previewWriting()))
    .sort((a, b) => (a.series ?? "").localeCompare(b.series ?? "") || (a.part ?? 0) - (b.part ?? 0) || a.slug.localeCompare(b.slug));
}

export function getArticle(slug: string) {
  return markdownArticles().find((a) => a.slug === slug && isVisible(a, previewWriting()));
}

export function getNextArticle(article: ArticleSummary) {
  if (!article.series || !article.part) return undefined;
  return getArticles().find((item) => item.series === article.series && (item.part ?? 0) > article.part!);
}

export const partLabel = (part: number) => "PART " + String(part).padStart(2, "0");
