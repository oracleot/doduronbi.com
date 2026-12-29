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
