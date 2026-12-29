import s from "../writing.module.css";

type Row = [string, string, string, string, string];
export type Flow = { label: string; caption: string; rows: Row[] };

export function ContextFlow({ label, caption, rows }: Flow) {
  return <figure className={s.contextFigure} aria-label={label}>
    <div className={s.contextGrid + " " + s.contextHead} aria-hidden="true">
      <span>Visitor action</span><span>On screen</span><span>Chat topic</span>
    </div>
    <ol className={s.contextSteps}>
      {rows.map(([action, example, screen, topic, status], index) =>
        <li className={s.contextGrid} key={index}>
          <div className={s.contextAction}>
            <span className={s.contextNumber}>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <span className={s.contextPrimary}>{action}</span>
              {example && <span className={s.contextSecondary}>{example}</span>}
            </div>
          </div>
          <div className={s.contextTopic}>
            <span className={s.contextLabel}>On screen</span><span>{screen}</span>
          </div>
          <div className={s.contextTopic}>
            <span className={s.contextLabel}>Chat topic</span><span className={s.contextPrimary}>{topic}</span>
            <span className={s.contextTopicChanged}>{status}</span>
          </div>
        </li>
      )}
    </ol>
    <figcaption>{caption}</figcaption>
  </figure>;
}
