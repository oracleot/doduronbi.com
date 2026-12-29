import Link from "next/link";
import { getArticles } from "@/lib/writing/catalog";
import s from "./editorial-shell.module.css";
import w from "./writing.module.css";

export default function Writing() {
  const articles = getArticles();
  const groups = Array.from(articles.reduce((result, article) => {
    const key = article.series ?? "FIELD NOTES";
    result.set(key, [...(result.get(key) ?? []), article]);
    return result;
  }, new Map<string, typeof articles>()));
  return <main className={s.writingMain}>
    <Link href="/"><span aria-hidden="true">←</span> Back to home</Link>
    <h1>Writing.</h1>
    <p>Notes on building software, working with AI and design.</p>
    {articles.length === 0 && <div className={s.writingEmpty}>No articles published yet.</div>}
    {groups.map(([series, entries], index) => <section key={series} className={w.index} aria-label={series}>
      <div className={w.indexHeader}><span>FIELD NOTES / {String(index + 1).padStart(3, "0")}</span>{series !== "FIELD NOTES" && <span>{series}</span>}</div>
      {entries.map((article, i) => <Link key={article.slug} className={w.articleCard} href={"/writing/" + article.slug}>
        <span className={w.cardNumber} aria-hidden="true">{String(article.part ?? i + 1).padStart(2, "0")}.</span>
        <div>
          <span className={w.cardTag}>{article.category} · {article.readingMinutes} MIN READ</span>
          <h2>{article.title}</h2><p>{article.abstract}</p>
        </div>
        <span className={w.cardArrow} aria-hidden="true">↗</span>
      </Link>)}
    </section>)}
  </main>;
}
