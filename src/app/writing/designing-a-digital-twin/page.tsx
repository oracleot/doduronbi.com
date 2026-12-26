import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import s from "../writing.module.css";
import { ArticleNavigation } from "../ArticleNavigation";
import { CodeSnippet } from "../CodeSnippet";
import { NextArticle } from "../ArticleContinuation";

export const metadata: Metadata = {
  title: "Designing the way I build with agents | Damilola Oduronbi",
  description: "Building DDT, part one: treating the development process as something to engineer, using explicit decisions, fast feedback and testable boundaries.",
};

export default function DigitalTwinArticle(){
  return <main className={s.articleMain}>
    <Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link>
    <header className={s.articleHero}>
      <div className={s.kicker}><span>BUILDING DDT</span><span>PART 01 / ENGINEERING THE PROCESS</span></div>
      <h1>Designing the way I build with agents.</h1>
      <div className={s.byline}><span>Damilola Oduronbi</span><span>6 MIN READ</span></div>
    </header>
    <div className={s.articleLayout}>
      <ArticleNavigation sections={[{"id":"decisions","label":"What should DDT remember?"},{"id":"contract","label":"Try it before adding a model"},{"id":"evidence","label":"Where it went wrong"},{"id":"reuse","label":"What I take to the next project"}]}/>
      <article className={s.prose}>
        <p>{"When the first DDT chat preview came through, I asked my assistant, “should it not be a normal chat?” We'd put a context selector and a preview panel in there. I asked for both to go."}</p>
        <p>{"Most of my client work is private. Dami's Digital Twin (DDT) gives me a project where I can show the process as well as the finished product. My portfolio says: "}<strong>I build products. And better ways to build them.</strong>{" This series is about how I approach that second bit."}</p>
        <h2 id="decisions">What should DDT remember?</h2>
        <p>{"Before we started on the conversational part of DDT, I asked my development assistant to grill me on the idea. What should the agent know about me? Can it make a commitment on my behalf? When does it decide what the visitor is asking about?"}</p>
        <p>{"We worked through the questions one at a time. The assistant recommended an option, explained why, and I made the call. We kept a record of those decisions: DDT represents me, can only use approved public information, and cannot take actions or make commitments on my behalf."}</p>
        <p>{"One of the decisions was about the chat itself. Say you're reading How I work on my website. You open DDT and start asking about my development process. While you're chatting, you scroll down to Get in touch, then ask, “How do you test it?” I still want the answer to be about my development process, even though you're looking at the contact section."}</p>
        <p>{"So we decided the app should remember the section where the conversation started. I call that the pinned section. If you want to talk about the section you're looking at now, you can explicitly ask DDT to explain it."}</p>
        <figure className={s.figure}><Image src="/writing/ddt/01-context-pin.svg" width={620} height={956} alt={"Three steps: opening DDT while reading How I work starts a conversation about it. After scrolling to Get in touch and asking how I test it, the chat stays on How I work. Asking Explain this section explicitly changes the chat topic to Get in touch."} unoptimized/><figcaption>{"After scrolling to Get in touch, a follow-up still refers to How I work. Asking DDT to explain the current section changes the topic. "}<a href="/writing/ddt/01-context-pin.excalidraw" download>Editable diagram ↗</a></figcaption></figure>
        <h2 id="contract">Try it before adding a model</h2>
        <p>{"Once we'd agreed how the conversation should work, I could get rid of the visible selector without losing that functionality. The preview used predefined answers, so we could try the interaction and make changes without paying for model calls."}</p>
        <p>{"In the original prototype, typing “Explain this section” was a specific command. We normalised the text to allow for case and end punctuation. The command used the section currently in view; other questions used the saved section. Starting a new chat also set a new pin."}</p>
        <CodeSnippet label="AgentPreview.tsx · original prototype" language="TSX" code={"const sendQuestion = (question: string) => {\n  const explain = question.trim().toLowerCase()\n    .replace(/[?.!]+$/, \"\") === \"explain this section\";\n  const section = explain ? captureSection() : pinnedSection;\n  if (explain) setPinnedSection(section);\n  addQuestion(question, section);\n  composer.current?.focus();\n};"}/>
        <p>{"I'd use the same approach on another agent. If the app already knows which section the conversation is about, why spend tokens asking the model to work it out again? This code only handles the state in the interface. We still had to find out if the model could actually follow it."}</p>
        <h2 id="evidence">Where it went wrong</h2>
        <p>{"One of the problems in our first evaluation on fresh questions was almost the reverse of the example above. In a synthetic case, the visitor had asked to switch to Practice, while the conversation contained old Contact history. We sent the correct section to the model, but it answered about Contact anyway. The result failed our checks."}</p>
        <p>{"We'd got 18 acceptable answers out of 20 on the comparative set. The new set scored 23/30, when we'd agreed we needed 27/30. They were different questions, so I wouldn't read those scores as a direct comparison. But the fresh result wasn't good enough for release. We went back to the code."}</p>
        <p>{"For a request to explain a new section, we changed the harness to leave the old conversation out of the model's input. We also required the answer to cite the approved source ID for the new section. That checks the reference is present; it doesn't prove the answer is factually correct. Ordinary follow-ups still got bounded history."}</p>
        <p>{"We kept a regression test for it. Here's the test where we provide old Contact history, select Practice, then feed the harness a fabricated Contact answer and check that it rejects it. I've formatted the excerpt for readability."}</p>
        <CodeSnippet label="tool-agent-v3.test.mjs · regression test" language="JS" code={"test(\"trusted recapture omits old history even when the user mentions a different section\", async () => {\n  const history = [{ role: \"assistant\", content: \"Old contact info\" }];\n  const m = buildV3Messages(input(\"Explain this section\", \"practice\", {\n    engagement: \"explain\", history\n  }));\n  assert.equal(m.length, 2);\n  assert.match(m[0].content, /CURRENT PIN: practice/);\n  assert.doesNotMatch(m[0].content, /Old contact info/);\n  await assert.rejects(\n    runV3Turn(\n      input(\"Explain this section\", \"practice\", { engagement: \"explain\", history }),\n      model, async () => reply(\"Contact\", [\"contact\"])\n    ),\n    /recapture-missing-pin-evidence/\n  );\n});"}/>
        <p>{"By V3, all 44 offline tests passed. Another set of 30 fresh questions reached 27 acceptable answers, with no observed critical failures. An assisting agent graded those answers against a fixed rubric, so I wouldn't treat that as independent human certification. It was enough to go on to the next stage of testing. After a protected preview and separate release checks, I approved a seven-day beta with a $1 lifetime budget. I'll go into the release decision in Part 03."}</p>
        <h2 id="reuse">What I take to the next project</h2>
        <p>{"What I'd like to retain from this project is the way those decisions survived the initial conversation. I made a choice about the experience, the assistant built a prototype, and an evaluation revealed a problem the prototype alone couldn't show us. We kept that failure as a regression test."}</p>
        <p>{"The next time I'm building an agent, I'll start by asking what the app can reliably decide and what really needs a model. And I'll have something concrete to test before I get carried away adding more capabilities."}</p>
        <p className={s.sourceNote}><strong>Further reading, if you want to dig into the implementation:</strong><br/><a href="https://github.com/oracleot/doduronbi.com/blob/d877fa61355ece3021678932306f2945dbae114b/src/app/AgentPreview.tsx">Original prototype</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/tool-agent-v3.test.mjs#L25-L35">Regression tests</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/validation-gpt-5.4-nano-2026-12-25.md">First fresh evaluation</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v3-2026-12-25.md">V3 results</a></p>
        <NextArticle part="PART 02" title="Make the harness earn its place." description="Measuring what a small model could already do, changing its harness, and comparing the results." href="/writing/better-harness-smaller-model"/>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
