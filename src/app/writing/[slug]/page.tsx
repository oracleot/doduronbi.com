import { notFound } from "next/navigation";
import { getArticle, getArticles } from "@/lib/writing/catalog";
import { ArticlePage, articleMetadata } from "../engine/ArticlePage";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getArticles().filter((article) => getArticle(article.slug))
    .map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const article = getArticle((await params).slug);
  if (!article) notFound();
  return articleMetadata(article);
}

export default async function WritingArticle({ params }: Props) {
  const article = getArticle((await params).slug);
  if (!article) notFound();
  return <ArticlePage article={article} />;
}
