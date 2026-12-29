import type { Metadata } from "next";
import Link from "next/link";
import type { Article } from "@/lib/writing/types";
import { getNextArticle, partLabel } from "@/lib/writing/catalog";
import { ArticleTldr } from "../ArticleTldr";
import { ArticleNavigation } from "../ArticleNavigation";
import { NextArticle } from "../ArticleContinuation";
import { ArticleMarkdown } from "./ArticleMarkdown";
import s from "../writing.module.css";

export function articleMetadata(article: Article): Metadata {
  return {
    title: article.title.replace(/\.$/, "") + " | " + article.author,
    description: article.description,
    robots: article.status === "draft" ? { index: false, follow: false } : undefined,
  };
}

function BackLink() {
  return <Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link>;
}

export async function ArticlePage({ article }: { article: Article }) {
  const next = getNextArticle(article);
  return <main className={s.articleMain}>
    <BackLink />
    <header className={s.articleHero}>
      <div className={s.kicker}>
        <span>{article.series ?? "FIELD NOTES"}</span>
        <span>{article.part ? partLabel(article.part) + " / " : ""}{article.category}</span>
      </div>
      <h1>{article.title}</h1>
      <div className={s.byline}>
        <span>{article.author}</span><span>{article.readingMinutes} MIN READ</span>
      </div>
    </header>
    <div className={s.articleLayout}>
      <ArticleNavigation sections={article.sections} readingMinutes={article.readingMinutes} />
      <article className={s.prose}>
        <ArticleTldr summary={article.tldr} />
        <ArticleMarkdown article={article} />
        {next?.part && <NextArticle part={partLabel(next.part)} title={next.title} description={next.description}
          href={"/writing/" + next.slug} />}
      </article>
    </div>
    <div className={s.articleEnd}><BackLink /></div>
  </main>;
}
