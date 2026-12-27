import * as catalog from "./catalog.mjs";
import type { Article, ArticleSummary } from "./types";

export const previewWriting = catalog.previewWriting;
export const getArticles = catalog.getArticles as () => ArticleSummary[];
export const getArticle = catalog.getArticle as (slug: string) => Article | undefined;
export const getNextArticle = catalog.getNextArticle as (article: ArticleSummary) => ArticleSummary | undefined;
export const partLabel = catalog.partLabel as (part: number) => string;
