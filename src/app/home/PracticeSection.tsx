import { Code2, GitBranch, ShieldCheck, type LucideIcon } from "lucide-react";
import s from "./practice.module.css";
import { Chapter } from "./Chapter";
import { InkLine } from "./InkLine";

interface DisciplineCardProps {
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
  tag: string;
}

function DisciplineCard({ number, icon: Icon, title, description, tag }: DisciplineCardProps) {
  return (
    <article>
      <div className={s.cardTop}>
        <span>{number}</span>
        <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      <span className={s.tag}>{tag}</span>
    </article>
  );
}

export function PracticeSection() {
  return (
    <section id="practice" className={s.practice} aria-labelledby="practice-title">
      <Chapter number="02" title="WHAT I DO" />
      <div className={s.practiceHeading}>
        <h2 id="practice-title">Three disciplines.<br/><em>One outcome.</em></h2>
        <span className={s.practiceAnnotation}><InkLine kind="practice"/>ENGINEERING × AI × DESIGN</span>
      </div>
      <div className={s.disciplines}>
        <DisciplineCard
          number="01"
          icon={Code2}
          title="Product engineering"
          description="I start by understanding how people work, then design, build and test software that makes their jobs easier."
          tag="Architecture / delivery / quality"
        />
        <DisciplineCard
          number="02"
          icon={GitBranch}
          title="Agent engineering"
          description="I design the skills, tools, limits and review steps that guide AI agents. I test whether each change improves the result enough to justify its cost."
          tag="Skills / evals / orchestration"
        />
        <DisciplineCard
          number="03"
          icon={ShieldCheck}
          title="Creative systems"
          description="I work on visual design and code together, down to how an interface moves and responds."
          tag="Design / interaction / craft"
        />
      </div>
    </section>
  );
}
