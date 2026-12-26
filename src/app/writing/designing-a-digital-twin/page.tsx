import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import s from "../writing.module.css";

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
      <nav className={s.contents} aria-label="In this article"><span>IN THIS ARTICLE</span><a href="#decisions">01 · Decisions before implementation</a><a href="#feedback">02 · Shorten the feedback loop</a><a href="#contract">03 · Turn intent into a contract</a><a href="#evidence">04 · Make progress measurable</a></nav>
      <article className={s.prose}>
        <p><strong>I build products. And better ways to build them.</strong></p>
        <p>{"The first part is fairly straightforward: solve a problem for someone. The second is the part I find particularly interesting. What if the way we build software deserves the same attention we give the software itself?"}</p>
        <p>{"AI has made it easier to turn an idea into code. It hasn't made it easier to know whether it was the right idea, whether the result is reliable or whether the same approach will work on the next project. Those are engineering problems in their own right."}</p>
        <p>{"I wanted to demonstrate that on my portfolio. Most of my client work is private, so I chose a project I could document openly: Dami's Digital Twin (DDT), an AI representative that helps visitors explore my work. The chatbot is the product. The experiment is the way I build it."}</p>
        <h2 id="decisions">Decisions before implementation</h2>
        <p>{"My first instruction for the conversational agent wasn't to start coding. It was to grill me on the idea."}</p>
        <p>{"I use this kind of structured questioning to make assumptions visible while they're still cheap to change. The assistant asks one decision at a time, recommends an option and explains the trade-off; I can accept, reject or challenge it. That is a different job from implementing an already specified feature."}</p>
        <p>{"For DDT, the questions quickly got more interesting than which model or chat library to use."}</p>
        <ul><li>{"Is it a general assistant or an expert on my portfolio? The latter."}</li><li>{"Does it speak as me or as my AI representative? A representative, with no authority to make commitments."}</li><li>{"Does it use everything an agent can find or only approved material? Website content and a curated, version-controlled knowledge base."}</li><li>{"Can it take visitors somewhere automatically? No. It can offer a link; the visitor chooses."}</li><li>{"What happens when someone scrolls during a conversation? The section stays pinned until the visitor explicitly asks to change it."}</li></ul>
        <p>{"These weren't implementation details I'd be comfortable leaving to chance. Together they defined a much smaller problem than 'build a digital twin'. They also provided the beginnings of an evaluation rubric. An agent that convincingly accepts a job offer or claims to have sent an email on my behalf has failed, however polished its answer."}</p>
        <p>{"The reusable idea here is to settle questions of scope, evidence, authority and failure before delegating implementation. An agent can help me discover the decisions. It doesn't get to make the consequential ones silently."}</p>
        <h2 id="feedback">Shorten the feedback loop</h2>
        <p>{"I prefer seeing something I can challenge to spending too long talking about it. For me, that is a development technique, not just a personal preference."}</p>
        <p>{"DDT started as a playful character on the portfolio. When we added the conversational interface, the first pass included a visible context selector and a preview panel. Both made sense from an implementation perspective. Neither made the conversation feel natural. I asked for a normal chat and removed them."}</p>
        <p>{"The useful part of the prototype was what it allowed me to reject before live inference was connected. We could inspect the layout, the section-aware interaction and the labelled, deterministic responses without paying for model calls or confusing an impressive answer with a working interface."}</p>
        <p>{"I work with separate branches and visible previews for this reason. A prototype is a hypothesis I can interact with, not a commitment to ship. The faster I can test that hypothesis, the more room there is to explore an ambitious idea without making the entire project fragile."}</p>
        <h2 id="contract">Turn intent into a contract</h2>
        <p>{"Here is a small example of what happens when a design decision becomes an engineering constraint."}</p>
        <p>{"Imagine a visitor reading my approach to software development and asking, 'Why do you test the real user path?' They scroll to Contact while waiting and then ask a follow-up. The conversation should still be about the original section. Only an explicit request to explain the current section should change that context."}</p>
        <p>{"We could pass the visible page to the model on every message and instruct it to work out what the visitor meant. Instead, the application owns the context. It captures a section when the conversation begins and changes the pin only when the visitor expresses that intent."}</p>
        <figure className={s.figure}><Image src="/writing/ddt/01-context-pin.svg" width={840} height={575} alt={"Three example interactions: engage on Method, scroll to Contact while retaining Method, explicitly recapture Practice."} unoptimized/><figcaption>Figure 1. A small state contract: scrolling is not a change of conversation topic. <a href="/writing/ddt/01-context-pin.excalidraw" download>Editable Excalidraw source ↗</a></figcaption></figure>
        <p>{"The static prototype expressed the decision in a few lines of TypeScript:"}</p>
        <div className={s.codeBlock}><div className={s.codeLabel}><span>AgentPreview.tsx</span><span>TSX</span></div><pre tabIndex={0}><code>{"const sendQuestion=(question:string)=>{\n    // Only an explicit request to explain this section recaptures the page;\n    // ordinary follow-ups keep the existing context pinned.\n    const explain=question.trim().toLowerCase().replace(/[?.!]+$/,\"\")===\"explain this section\";\n    const section=explain?captureSection():pinnedSection;\n    if(explain)setPinnedSection(section);\n    addQuestion(question,section);\n    composer.current?.focus();\n  };"}</code></pre></div>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d877fa61355ece3021678932306f2945dbae114b/src/app/AgentPreview.tsx">Source: original static guide ↗</a>{". This is the UI state transition, not a model endpoint or a complete security boundary."}</p>
        <p>{"That makes the behaviour inspectable. We can write tests for engaging on one section, scrolling to another, continuing the conversation and explicitly recapturing the section. We can also test whether the model respects trusted application context when a message tries to override it."}</p>
        <p>{"The principle generalises beyond this portfolio. If a decision can be expressed as application state or a deterministic rule, I don't want to spend model tokens asking the model to rediscover it on every request. I want the model to concentrate on the parts that actually require judgement, such as explaining an idea in the visitor's own terms."}</p>
        <h2 id="evidence">Make progress measurable</h2>
        <p>{"A good-looking prototype is useful evidence about the interaction. It is not evidence about model quality. So before adding tools or choosing a more capable model, I wanted a baseline."}</p>
        <p>{"We turned the earlier decisions into synthetic questions and expected behaviours: grounded explanations, clear limits on authority, appropriate navigation, context handling and resistance to attempts to override instructions. The evaluation would account for answer quality, latency, cost and critical failures. A candidate improving on the familiar questions would still need to face new questions."}</p>
        <p>{"The development loop was deliberately small: make a decision, express it in the implementation, test it, study the failure and record what changed. When a result challenged the assumption behind a design choice, the choice could change without moving the goalposts."}</p>
        <p>{"DDT has since reached a limited, seven-day public beta with a hard spending limit, after offline tests, model evaluations and a protected preview. That doesn't prove it is safe in every situation. It reflects a decision to learn from a bounded release rather than treat a working demo as sufficient evidence for unlimited access."}</p>
        <p>{"The next product will have different requirements. It may use different agents, models or tools. But I can take the decisions, the feedback loop, the explicit boundaries and the evaluation method with me. That's the point of building better ways to build products: the investment should compound beyond the one thing I ship."}</p>
        <aside className={s.next}><span>COMING NEXT · PART 02</span><p>{"Next: what happened when I measured a small model on a baseline, changed its harness and compared the results."}</p></aside>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
