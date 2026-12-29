import type { Metadata } from "next";
import type { ArticleSummary } from "@/lib/writing/types";
import { canonicalUrl, publicPageMetadata, siteName, writingPage } from "./site";
import { person } from "./identity";

export const articlePath = (slug: string) => `${writingPage.path}/${slug}`;

export function articleMetadata(article: ArticleSummary): Metadata {
  const title = `${article.title.replace(/\.$/, "")} | ${article.author}`;
  if (article.status === "draft") {
    return {
      title,
      description: article.description,
      robots: { index: false, follow: false },
      alternates: null,
      openGraph: null,
      twitter: null,
    };
  }
  return publicPageMetadata({
    path: articlePath(article.slug),
    title,
    description: article.description,
  }, "article");
}

export function articleStructuredData(article: ArticleSummary) {
  const url = canonicalUrl(articlePath(article.slug));
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: url,
    author: article.author === siteName
      ? { "@type": "Person", "@id": person["@id"], name: person.name, url: person.url }
      : { "@type": "Person", name: article.author },
  };
}
