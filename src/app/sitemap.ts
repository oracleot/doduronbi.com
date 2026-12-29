import type { MetadataRoute } from "next";
import { articlePath } from "@/lib/seo/article";
import { canonicalUrl, homePage, privacyPage, writingPage } from "@/lib/seo/site";
import { getArticles } from "@/lib/writing/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const publishedPaths = getArticles()
    .filter(({ status }) => status === "published")
    .map(({ slug }) => articlePath(slug));
  const paths = [homePage.path, writingPage.path, privacyPage.path, ...publishedPaths];
  return paths.map((path) => ({ url: canonicalUrl(path) }));
}
