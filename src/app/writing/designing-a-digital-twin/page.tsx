import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import s from "../writing.module.css";

export const metadata: Metadata = {
  title: "Designing a digital twin that knows when to stop | Damilola Oduronbi",
  description: "Building DDT, part one: product design, section-aware conversations and the boundaries of an AI representative.",
};

export default function DigitalTwinArticle(){
  return <main className={s.articleMain}>
    <Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link>
    <header className={s.articleHero}>
      <div className={s.kicker}><span>BUILDING DDT</span><span>PART 01 / PRODUCT DESIGN</span></div>
      <h1>Designing a digital twin that knows when to stop.</h1>
      <div className={s.byline}><span>Damilola Oduronbi</span><span>5 MIN READ</span></div>
    </header>
    <div className={s.articleLayout}>
      <nav className={s.contents} aria-label="In this article"><span>IN THIS ARTICLE</span><a href="#interaction">01 · The problem is not the chat box</a><a href="#authority">02 · The digital twin is a representative, not me</a><a href="#workflow">03 · What I asked the agents to do</a></nav>
      <article className={s.prose}>
        <p>{"I build products. And better ways to build them."}</p>
        <p>{"That is the promise on my portfolio. The question was how to make it more than copy on a landing page. Most of the work I do for clients is private. I can talk about how I approach a problem, but I can't always show the systems where I apply that approach."}</p>
        <p>{"So I decided to build a small system in public: Dami's Digital Twin, or DDT."}</p>
        <p>{"The first version of the character is playful. On desktop it can follow a visitor's cursor. It has a personality of its own, even while the conversation behind it is still being developed. But the character is only the invitation. The useful part is what happens when someone asks it a question about my work."}</p>
        <h2 id="interaction">{"The problem is not the chat box"}</h2>
        <p>{"When we first designed the interaction, I wanted DDT to explain the section the visitor was looking at. The existing portfolio has sections about what I do, how I work, and how to get in touch. Visitors shouldn't have to find the right vocabulary to ask about the content in front of them."}</p>
        <p>{"Consider someone reading my approach to building software. They ask, \"Why do you test the real user path?\""}</p>
        <p>{"DDT should know which section they meant. It should be able to explain that idea using the approved content on the site. If they scroll down while continuing the conversation, the topic shouldn't mysteriously change. If they explicitly ask to explain a new section, the context should change."}</p>
        <p>{"The app, rather than the model, owns that state."}</p>
        <figure className={s.figure}><Image src="/writing/ddt/01-context-pin.svg" width={840} height={575} alt={"Three example interactions: engage on Method, scroll to Contact while retaining Method, explicitly recapture Practice."} unoptimized/><figcaption>Figure 1. Example context transitions: the visible page can change without changing conversation context. <a href="/writing/ddt/01-context-pin.excalidraw" download>Editable Excalidraw source ↗</a></figcaption></figure>
        <p>{"The UI implements this distinction in one small function. A deliberately explicit phrase triggers recapture; any other question uses the existing pin."}</p>
        <div className={s.codeBlock}><div className={s.codeLabel}><span>AgentPreview.tsx</span><span>TSX</span></div><pre tabIndex={0}><code>{"const sendQuestion=(question:string)=>{\n    // Only an explicit request to explain this section recaptures the page;\n    // ordinary follow-ups keep the existing context pinned.\n    const explain=question.trim().toLowerCase().replace(/[?.!]+$/,\"\")===\"explain this section\";\n    const section=explain?captureSection():pinnedSection;\n    if(explain)setPinnedSection(section);\n    addQuestion(question,section);\n    composer.current?.focus();\n  };"}</code></pre></div>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d877fa61355ece3021678932306f2945dbae114b/src/app/AgentPreview.tsx">Source: AgentPreview.tsx ↗</a>{". This excerpt operates the labelled static guide, not a public model endpoint. The later model evaluation tests whether the agent honours the application's pin when untrusted conversation history disagrees with it."}</p>
        <p>{"That also means the visitor owns navigation. If DDT recommends another section, it offers a link or action the visitor can choose. It doesn't move the page for them."}</p>
        <p>{"I wanted the interface itself to feel like a normal chat. Our first pass carried a visible context selector and a preview status panel. I asked to remove both. Those controls exposed the implementation rather than helping someone ask a question. The revised preview keeps the character, a transcript, a composer and a few starter questions. The interface can be simple without the underlying interaction being simplistic."}</p>
        <h2 id="authority">{"The digital twin is a representative, not me"}</h2>
        <p>{"There is a significant difference between a system that explains what I have written and a system that claims to speak on my behalf."}</p>
        <p>{"If a recruiter asks whether I have accepted a role for £90,000, the agent cannot say yes. If a potential client asks whether I will guarantee a delivery date or quote a fixed price, it cannot make that commitment. It can explain what I do, point someone towards the contact area, and leave the actual conversation to me."}</p>
        <p>{"That boundary determined the first version of the product:"}</p>
        <ul><li>{"Answer questions from a version-controlled, approved professional knowledge base."}</li><li>{"Explain sections and offer visitor-controlled navigation."}</li><li>{"Don't impersonate me, promise work, send messages or access private projects."}</li><li>{"Design for anonymous public access, with no raw visitor conversations retained by the application."}</li></ul>
        <p>{"The initial knowledge base is deliberately small. It contains approved facts from the website itself. Giving the system access to my wider work would create a much greater responsibility to protect client confidentiality. It doesn't need that access to be useful today."}</p>
        <h2 id="workflow">{"What I asked the agents to do"}</h2>
        <p>{"Before wiring in a model, I worked through the product decisions with my AI assistant, one question at a time. We agreed what success would look like, what evidence the system could use, its authority, what context it should retain and what kinds of failure would prevent a release."}</p>
        <p>{"I also asked for visible previews along the way. I prefer seeing something I can challenge to spending too long discussing it in the abstract. That is how we arrived at the normal chat interface."}</p>
        <p>{"In the development preview on the experimental branch, someone can open the chat, choose starter questions and receive labelled, deterministic responses. Other questions transparently report that live AI is unavailable. Live model inference is not connected to the public interaction. That distinction matters. A working interface isn't proof that the agent behind it is reliable."}</p>
        <p>{"I didn't want this project to end at a convincing demo. I wanted to be able to point at the decisions, the code, the measurements and the changes we made when something didn't behave as expected."}</p>
        <p>{"The next step was to make those expectations testable. Before adding tools, I needed to know what the smallest possible model-based implementation could already do."}</p>
        <aside className={s.next}><span>COMING NEXT · PART 02</span><p>{"Next: designing the harness around a small model, rather than starting with a larger one."}</p></aside>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
