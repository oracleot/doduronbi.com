export type Section = { id: string; label: string };
export type ArticleCode = { language: string; title: string; code: string };
export type ArticleSummary = {
  slug: string;
  title: string;
  description: string;
  abstract: string;
  tldr: string;
  author: string;
  series?: string;
  part?: number;
  category: string;
  status: "draft" | "published";
  readingMinutes: number;
};
export type Article = ArticleSummary & {
  markdown: string;
  sections: Section[];
  codes: ArticleCode[];
};
