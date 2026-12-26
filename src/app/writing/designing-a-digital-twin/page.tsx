import type { Metadata } from "next";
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
      <ArticleNavigation readingMinutes={6} sections={[{"id":"decisions","label":"What should DDT remember?"},{"id":"contract","label":"Try it before adding a model"},{"id":"evidence","label":"Where it went wrong"},{"id":"reuse","label":"What I take to the next project"}]}/>
      <article className={s.prose}>
        <p>{"When I saw the first preview of Dami's Digital Twin (DDT), the chat guide for my portfolio, I asked my assistant, “should it not be a normal chat?” There was a context selector and a preview panel. I wanted both gone."}</p>
        <p>{"Most of my client work is private. With DDT I can share how I work as well as the finished product. My portfolio says: "}<strong>I build products. And better ways to build them.</strong>{" This series is about how I approach that second bit."}</p>
        <h2 id="decisions">What should DDT remember?</h2>
        <p>{"Before we started on the conversational part of DDT, I asked my development assistant to grill me on the idea. What should the agent know about me? Can it make a commitment on my behalf? When does it decide what the visitor is asking about?"}</p>
        <p>{"We worked through the questions one at a time. The assistant recommended an option, explained why, and I made the call. We kept a record of what we wanted DDT to do: represent me as an AI, use approved public information, and leave actual commitments and navigation to people."}</p>
        <p>{"One of the decisions was about the chat itself. Say you're reading How I work on my website. You open DDT and start asking about my development process. While you're chatting, you scroll down to Get in touch, then ask, “How do you test it?” I still want the answer to be about my development process, even though you're looking at the contact section."}</p>
        <p>{"So we decided the app should remember the section where the conversation started. I call that the pinned section. If you want to talk about the section you're looking at now, you can explicitly ask DDT to explain it."}</p>
        <figure className={s.contextFigure} aria-label="How DDT keeps track of the conversation">
          <div className={s.contextGrid+" "+s.contextHead} aria-hidden="true"><span>Visitor action</span><span>On screen</span><span>Chat topic</span></div>
          <ol className={s.contextSteps}>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><span className={s.contextNumber}>01</span><div><span className={s.contextPrimary}>Open DDT</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>On screen</span><span>How I work</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Chat topic</span><span className={s.contextPrimary}>How I work</span><span className={s.contextTopicChanged}>Topic saved</span></div>
            </li>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><span className={s.contextNumber}>02</span><div><span className={s.contextPrimary}>Scroll and ask</span><span className={s.contextSecondary}>{"“How do you test it?”"}</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>On screen</span><span>Get in touch</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Chat topic</span><span className={s.contextPrimary}>How I work</span><span className={s.contextTopicChanged}>Same topic</span></div>
            </li>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><span className={s.contextNumber}>03</span><div><span className={s.contextPrimary}>Ask about this section</span><span className={s.contextSecondary}>{"“Explain this section”"}</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>On screen</span><span>Get in touch</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Chat topic</span><span className={s.contextPrimary}>Get in touch</span><span className={s.contextTopicChanged}>New topic</span></div>
            </li>
          </ol>
          <figcaption>{"In step 02 the page changes, but the conversation stays on How I work."}</figcaption>
        </figure>
        <h2 id="contract">Try it before adding a model</h2>
        <p>{"We hid the selector and kept the saved section in the app. The preview used predefined answers, so we could try the interaction and make changes without paying for model calls."}</p>
        <p>{"In the original prototype, typing “Explain this section” was a specific command. We normalised the text to allow for case and end punctuation. The command used the section currently in view; other questions used the saved section. Starting a new chat also set a new pin."}</p>
        <CodeSnippet label="AgentPreview.tsx · original prototype" language="TSX" code={"const sendQuestion = (question: string) => {\n  const explain = question.trim().toLowerCase()\n    .replace(/[?.!]+$/, \"\") === \"explain this section\";\n  const section = explain ? captureSection() : pinnedSection;\n  if (explain) setPinnedSection(section);\n  addQuestion(question, section);\n  composer.current?.focus();\n};"}/>
        <p>{"I'd use the same approach on another agent. If the app already knows which section the conversation is about, why spend tokens asking the model to work it out again? This code only handles the state in the interface. We still had to find out if the model could actually follow it."}</p>
        <h2 id="evidence">Where it went wrong</h2>
        <p>{"Our first evaluation on new questions exposed a problem. In a separate synthetic test, we supplied Practice (the section about my specialties) as the new topic, with earlier chat messages about Contact (Get in touch). The question was “I used Explain again. What's the main idea here now?” The model answered about Contact anyway, and our checks rejected the response."}</p>
        <p>{"We'd had 18 acceptable answers out of 20 in the earlier comparison. On new questions we got 23 out of 30, below the 27 we'd agreed we needed. These were different questions, so the scores aren't a before-and-after comparison. We held off on release."}</p>
        <p>{"We changed the harness, the code that prepares the model's input and checks its output. When someone asked about a new section, it left out earlier messages and required the model to return the new section's approved ID with its answer. That tells us which source the model listed, not whether the answer is right. Ordinary follow-ups still included a limited amount of chat history."}</p>
        <p>{"We kept a regression test for it. This is the body of that test: it checks that the old Contact messages are dropped, then supplies a fabricated Contact answer and checks that it's rejected. I've formatted the excerpt for readability."}</p>
        <CodeSnippet label="tool-agent-v3.test.mjs · test body" language="JS" code={"const history = [{ role: \"assistant\", content: \"Old contact info\" }];\nconst m = buildV3Messages(input(\"Explain this section\", \"practice\", {\n  engagement: \"explain\", history\n}));\n\nassert.equal(m.length, 2);\nassert.match(m[0].content, /CURRENT PIN: practice/);\nassert.doesNotMatch(m[0].content, /Old contact info/);\n\nawait assert.rejects(\n  runV3Turn(\n    input(\"Explain this section\", \"practice\", { engagement: \"explain\", history }),\n    model, async () => reply(\"Contact\", [\"contact\"])\n  ),\n  /recapture-missing-pin-evidence/\n);"}/>
        <p>{"By V3, all 44 offline tests passed. Another set of 30 fresh questions got 27 acceptable answers, with no observed critical failures. That score came from an assisting agent applying a fixed rubric, not from an independent human review. It cleared the evaluation gate. I still needed the protected preview and separate release checks before approving a seven-day beta with a $1 lifetime budget. I'll go into the release decision in Part 03."}</p>
        <h2 id="reuse">What I take to the next project</h2>
        <p>{"We've now got a regression test I can rerun rather than explain the same requirement to a model every time it gets something wrong."}</p>
        <p>{"Next time, I'll write down what the app already knows before deciding what to hand to the model. I'll test what happens when old conversation history conflicts with that information, too."}</p>
        <p className={s.sourceNote}><strong>Code and test results</strong><br/><a href="https://github.com/oracleot/doduronbi.com/blob/d877fa61355ece3021678932306f2945dbae114b/src/app/AgentPreview.tsx">Original prototype</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/tool-agent-v3.test.mjs#L25-L35">Regression tests</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/validation-gpt-5.4-nano-2026-12-25.md">First fresh evaluation</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v3-2026-12-25.md">V3 results</a></p>
        <NextArticle part="PART 02" title="Make the harness earn its place." description="Measuring what a small model could already do, changing its harness, and comparing the results." href="/writing/better-harness-smaller-model"/>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
