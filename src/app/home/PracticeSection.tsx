import { Code2, GitBranch, ShieldCheck, type LucideIcon } from "lucide-react";
import s from "../intent.module.css";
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
          description="I turn messy operational workflows into software people can actually use, from discovery and design through delivery and verification."
          tag="Architecture / delivery / quality"
        />
        <DisciplineCard
          number="02"
          icon={GitBranch}
          title="Agent engineering"
          description="I build the system around the model: reusable skills, tool boundaries, review loops and cost awareness. The model is a choice, not the whole system."
          tag="Skills / evals / orchestration"
        />
        <DisciplineCard
          number="03"
          icon={ShieldCheck}
          title="Creative systems"
          description="I bring visual identity, interaction and engineering together. I care as much about the person operating the software as the person seeing the result."
          tag="Design / interaction / craft"
        />
      </div>
    </section>
  );
}
