import s from "./section.module.css";

export function Chapter({number,title}:{number:string;title:string}){
  return <div className={s.chapter}><span>({number})</span><span>{title}</span><span className={s.chapterLine}/></div>;
}
