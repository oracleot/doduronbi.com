import s from "./tldr.module.css";

export function ArticleTldr({ summary }: { summary: string }) {
  return (
    <aside className={s.tldr} aria-label="TL;DR">
      <span className={s.label} aria-hidden="true">TL;DR</span>
      <p>{summary}</p>
    </aside>
  );
}
