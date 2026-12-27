import s from "../intent.module.css";
import { HarnessStack } from "../HarnessStack";
import { Chapter } from "./Chapter";
import { InkLine } from "./InkLine";

const principles = [
  {
    title: "Specify the outcome.",
    description: "Turn fuzzy goals into observable requirements before handing work to an agent.",
  },
  {
    title: "Design the environment.",
    description: "Give models the context, tools and constraints they need. Remove instructions that only add friction.",
  },
  {
    title: "Measure, don't assume.",
    description: "Compare skills and harnesses on actual tasks against a baseline. Quality first, then cost and speed.",
  },
  {
    title: "Craft the last mile.",
    description: "Software is only as good as the experience it delivers. Test the real user path, not just the code.",
  },
];

export function MethodSection() {
  return (
    <section className={s.method} id="method">
      <Chapter number="03" title="HOW I WORK" />
      <div className={s.methodHead}>
        <span className={s.methodEyebrow}>AI IS A MATERIAL. NOT A SUBSTITUTE FOR TASTE.<InkLine kind="method"/></span>
        <div className={s.methodVisual}><HarnessStack /></div>
        <h2>Better<br/>harness.<br/><em>Better work.</em></h2>
      </div>
      <div className={s.manifesto}>
        <div className={s.manifestoIntro}>
          <span>MY ENGINEERING PRINCIPLE</span>
          <p>Make the right action easier than the wrong one. Then verify the result.</p>
        </div>
        <ol>
          {principles.map((principle, index) => (
            <li key={principle.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
