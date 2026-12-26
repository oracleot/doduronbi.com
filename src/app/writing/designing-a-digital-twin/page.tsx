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
      <ArticleNavigation sections={[{"id":"decisions","label":"A decision worth recording"},{"id":"contract","label":"Make the decision executable"},{"id":"evidence","label":"A test that changed the build"},{"id":"reuse","label":"What I take to the next project"}]}/>
      <article className={s.prose}>
        <p>{"The first version of my portfolio chatbot had a context selector and a preview panel. I asked the assistant to remove both. I wanted visitors to have a conversation, not configure one."}</p>
        <p>{"But there was still an engineering problem to solve. If someone opens the chat while reading about my development process, then scrolls to Contact and asks a follow-up, which section should the answer be about?"}</p>
        <p><strong>I build products. And better ways to build them.</strong></p>
        <p>{"That is the promise on my portfolio. The product in this case is Dami's Digital Twin (DDT), an AI representative that helps visitors explore my work. The more interesting experiment is whether I can engineer the development process itself: how I make decisions with agents, turn them into code, and discover when the code doesn't behave as intended."}</p>
        <h2 id="decisions">A decision worth recording</h2>
        <p>{"Before implementing the conversational agent, I asked my development assistant to grill me on the idea. One question at a time, with a recommendation I could challenge. One of those questions was about when DDT should capture the visitor's active section."}</p>
        <p>{"I chose to capture and pin it when the visitor engages the agent. The conversation should retain that context until the visitor explicitly asks about a new section. Constantly following the viewport would be simpler to describe, but it would let an unrelated scroll change the meaning of a follow-up."}</p>
        <p>{"We wrote the choice into a decision record alongside the boundaries of the product: approved public knowledge only, DDT as my representative rather than my impersonator, and navigation the visitor chooses rather than navigation performed on their behalf."}</p>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/decision-record.md">Original decision record ↗</a></p>
        <p>{"The working preview made it possible to reject the visible context selector without losing the decision behind it. This is why I like separate branches and previews, especially when working with agents. A prototype is a hypothesis I can interact with. I can change the interface while retaining the behaviour we agreed to test."}</p>
        <h2 id="contract">Make the decision executable</h2>
        <p>{"The interface could now feel like a simple chat. The underlying rule was slightly less simple: a visitor can move around the site without changing the subject of their conversation."}</p>
        <figure className={s.figure}><Image src="/writing/ddt/01-context-pin.svg" width={620} height={956} alt={"Three steps: opening DDT while reading How I work captures that topic; scrolling to Get in touch and asking a normal follow-up retains How I work; explicitly asking Explain this section changes the topic to Get in touch."} unoptimized/><figcaption>Figure 1. Scrolling moves the page, not the conversation. Only “Explain this section” changes the pinned topic. <a href="/writing/ddt/01-context-pin.excalidraw" download>Editable Excalidraw source ↗</a></figcaption></figure>
        <p>{"In the static prototype, the app owned the pin. It recognised the specific command 'Explain this section', after normalising the text, rather than trying to interpret arbitrary paraphrases. Ordinary follow-ups used the existing pin."}</p>
        <CodeSnippet label="AgentPreview.tsx · original prototype" language="TSX" code={"const sendQuestion=(question:string)=>{\n    // Only an explicit request to explain this section recaptures the page;\n    // ordinary follow-ups keep the existing context pinned.\n    const explain=question.trim().toLowerCase().replace(/[?.!]+$/,\"\")===\"explain this section\";\n    const section=explain?captureSection():pinnedSection;\n    if(explain)setPinnedSection(section);\n    addQuestion(question,section);\n    composer.current?.focus();\n  };"}/>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d877fa61355ece3021678932306f2945dbae114b/src/app/AgentPreview.tsx">Source: original static guide ↗</a>{". The pin is captured when a chat begins or resets, too. This excerpt handles the UI state transition, not authorisation or live inference."}</p>
        <p>{"That code represents a principle I want to reuse: don't spend model tokens asking the model to rediscover a decision the application already knows. Context selection belongs to the application; explaining the content is a job for the model."}</p>
        <h2 id="evidence">A test that changed the build</h2>
        <p>{"The prototype made the interaction observable, but it didn't establish that a model would obey the pin. A model could still receive the correct section and answer from a previous topic. That is precisely what happened in our first fresh validation."}</p>
        <p>{"One synthetic case, v07-pin-recapture, supplied Practice as the current pin together with stale Contact history. The candidate followed the old history instead of the newly selected section. It was rejected by the evaluation harness. The application knew where the visitor wanted to go; the model still got it wrong."}</p>
        <p>{"The earlier harness had scored 18/20 on the comparative set. It managed only 23/30 on the separately frozen fresh suite, below the 27/30 release threshold. These were different sets of questions, not a controlled before-and-after measurement. The important result was that the gate failed, so we didn't activate public inference."}</p>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/validation-gpt-5.4-nano-2026-12-25.md">Fresh validation report and failure evidence ↗</a></p>
        <p>{"We changed how a recapture was constructed. The new harness omitted stale conversation history on an explicit recapture and required the pinned section's approved source ID in the result. This is a structural check, not proof of grounding. It retained bounded history for ordinary follow-ups. These are two distinct behaviours, so they became two distinct tests."}</p>
        <CodeSnippet label="tool-agent-v3.test.mjs" language="JS" code={"test(\"trusted recapture omits old history even when the user mentions a different section\",async()=>{\n const history=[{role:\"assistant\",content:\"Old contact info\"}];\n const m=buildV3Messages(input(\"Explain this section\", \"practice\",{engagement:\"explain\",history}));\n assert.equal(m.length,2);assert.match(m[0].content,/CURRENT PIN: practice/);assert.doesNotMatch(m[0].content,/Old contact info/);\n await assert.rejects(runV3Turn(input(\"Explain this section\",\"practice\",{engagement:\"explain\",history}),model,async()=>reply(\"Contact\",[\"contact\"])),/recapture-missing-pin-evidence/);\n});"}/>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/tool-agent-v3.test.mjs#L25-L35">Source: regression tests for recapture and ordinary follow-ups ↗</a>{". The test injects a synthetic wrong-section response; it verifies harness behaviour, not the reliability of every live model answer."}</p>
        <p>{"All 44 offline tests passed for V3. A separately frozen 30-case model evaluation reached 27/30 (90%), meeting the acceptance gate with no observed critical failures. The assisting agent graded the answers against a fixed rubric; this was not independent human certification. That result, together with a protected preview, further release checks and a one-dollar spending limit, allowed me to approve a limited seven-day beta. None of it establishes that DDT will never fail."}</p>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v3-2026-12-25.md">V3 regression and fresh evaluation report ↗</a></p>
        <h2 id="reuse">What I take to the next project</h2>
        <p>{"The useful artefact isn't only the agent that now lives on my website. It is the chain of decisions and evidence that produced it. Here is one completed example from DDT:"}</p>
        <ul><li><strong>Decision:</strong>{" a scroll doesn't change what the conversation is about; explicit recapture does."}</li><li><strong>Owner:</strong> the app selects context, the harness assembles approved evidence and checks response structure and source IDs, and the model explains it.</li><li><strong>Proof:</strong> an inspectable prototype, regression tests for both context transitions, and a frozen model evaluation with a release criterion.</li></ul>
        <p>{"On the next project I can start with that same structure, even if the decisions, model, and product are completely different. I can ask an agent to challenge an assumption, record my choice, build something observable, test the invariant and preserve the failure that led to an improvement."}</p>
        <p>{"The product can change. The way I build it should keep getting better."}</p>
        <NextArticle part="PART 02" title="Make the harness earn its place." description="Measuring what a small model could already do, changing its harness, and comparing the results." href="/writing/better-harness-smaller-model"/>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
