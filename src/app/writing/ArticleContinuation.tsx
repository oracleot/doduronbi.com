import Link from "next/link";
import s from "./writing.module.css";

export function NextArticle({part,title,description,href}:{part:string;title:string;description:string;href:string}){
  return <aside className={s.next} aria-label="Next article">
    <span className={s.nextKicker}>NEXT · {part}</span>
    <Link href={href} className={s.nextCard}>
      <div><h3>{title}</h3><p>{description}</p></div>
      <span className={s.nextArrow} aria-hidden="true">↗</span>
    </Link>
  </aside>;
}

export function SeriesArticles({articles}:{articles:{part:string;title:string;href:string}[]}){
  return <aside className={s.next} aria-label="Other articles in this series">
    <span className={s.nextKicker}>BUILDING DDT · SERIES</span>
    {articles.map(({part,title,href})=><Link key={href} href={href} className={s.seriesCard}><span className={s.seriesPart}>{part}</span><span>{title}</span><span className={s.seriesArrow} aria-hidden="true">↗</span></Link>)}
  </aside>;
}
