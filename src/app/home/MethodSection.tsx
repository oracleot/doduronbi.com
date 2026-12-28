import s from "../intent.module.css";
import { HarnessStack } from "../HarnessStack";
import { Chapter } from "./Chapter";
import { InkLine } from "./InkLine";

const principles = [
  {
    title: "Define the outcome.",
    description: "Before handing a task to an agent, I define what success looks like and how to check it.",
  },
  {
    title: "Set up the agent.",
    description: "I give it the context, tools and limits it needs for the task. I leave out instructions that don't help.",
  },
  {
    title: "Test what helps.",
    description: "I compare changes to skills and the agent's setup against a baseline using the same tasks. Quality comes first, then cost and speed.",
  },
  {
    title: "Test the experience.",
    description: "I test the actual user journey before shipping, including how it looks, responds and handles mistakes.",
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
