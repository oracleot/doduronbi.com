import Link from "next/link";
import s from "../intent.module.css";

export default function Writing(){
  return <main className={s.writingMain}>
      <Link href="/"><span aria-hidden="true">←</span> Back to home</Link>
      <h1>Writing.</h1>
      <p>Notes on building software, working with AI and design.</p>
      <div className={s.writingEmpty}>No articles published yet.</div>
    </main>;
}
