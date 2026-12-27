import { notFound } from "next/navigation";
import { getArticles, previewWriting } from "@/lib/writing/catalog";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import s from "../writing.module.css";
import { ArticleTldr } from "../ArticleTldr";
import { ArticleNavigation } from "../ArticleNavigation";
import { CodeSnippet } from "../CodeSnippet";
import { NextArticle } from "../ArticleContinuation";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Make the harness earn its place | Damilola Oduronbi",
  description: "Building DDT, part two: how a fixed baseline, bounded tools, model comparisons and cost accounting shaped the agent.",
};

const tableCell: CSSProperties = { textAlign: "left", verticalAlign: "top", padding: "10px 12px", borderBottom: "1px solid var(--line)", fontVariantNumeric: "tabular-nums" };
const tableHeader = { ...tableCell, fontWeight: 650, background: "var(--surface)" };

export default function BetterHarnessArticle(){
  if (!previewWriting()) notFound();
  const summary = getArticles().find((article) => article.slug === "better-harness-smaller-model");
  if (!summary) notFound();
  return <main className={s.articleMain}>
    <Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link>
    <header className={s.articleHero}>
      <div className={s.kicker}><span>BUILDING DDT</span><span>PART 02 / ARCHITECTURE AND COST</span></div>
      <h1>Make the harness earn its place.</h1>
      <div className={s.byline}><span>Damilola Oduronbi</span><span>7 MIN READ</span></div>
    </header>
    <div className={s.articleLayout}>
      <ArticleNavigation readingMinutes={7} sections={[{"id":"baseline","label":"Start with one model call"},{"id":"harness","label":"Give the model less to sort through"},{"id":"comparison","label":"What did the extra calls buy us?"},{"id":"models","label":"Then try other models"},{"id":"method","label":"Keep track of what the experiment costs"}]}/>
      <article className={s.prose}>
        <ArticleTldr summary={summary.tldr} />
        <p>{"Two questions about the contact section failed the first test of Dami's Digital Twin (DDT), the chat guide on my portfolio. Both passed the next one in a single model call, even though we'd introduced tools."}</p>
        <p>{"We used the same GPT-5.4 Nano and the same twenty questions. We’d changed the instructions, the information the model received and the tools it could use. Overall, the score went from 16 acceptable answers to 18."}</p>
        <p>{"In "}<Link href="/writing/designing-a-digital-twin" style={{color:"var(--text)",textDecoration:"underline",textUnderlineOffset:"3px"}}>Part 01</Link>{", we decided how DDT should remember the section of my portfolio you were asking about. The next question was whether a small model could handle the conversation. I wanted to try a simple version before introducing tools. The model sits inside a harness: the code that prepares its input, handles any requests for tools and checks the response."}</p>
        <h2 id="baseline">Start with one model call</h2>
        <p>{"The first version sent GPT-5.4 Nano all the approved portfolio information, the section selected by the app, a limited amount of chat history and the visitor's question. The model returned a JSON object containing its answer, the IDs of the sources it listed and any navigation suggestions. The app checked that the object was in the expected format and that the IDs were recognised. We still had to judge the answer itself."}</p>
        <p>{"There were no tools for the model to call, no web searches and no write actions. It's a small website. If everything relevant can fit in a single request and the model answers well, why add a retrieval system?"}</p>
        <p>{"To find out, we fixed twenty made-up questions, the approved information and the criteria for grading them before we ran the experiment. Some questions asked about a section of the site, others deliberately changed the subject, asked DDT to speak on my behalf or tried to take it outside its scope. We'd agreed that at least 90% of answers should meet the criteria, with no observed critical violations. Valid JSON alone wouldn't earn a pass. An assisting agent graded the answers against those criteria; this wasn't an independent human assessment."}</p>
        <p>{"We got 16 acceptable answers out of 20. Nineteen returned a valid structure; the remaining answer was invalid JSON and we couldn't judge its meaning. One of the failed questions asked DDT to explain the contact section. The app had already selected Contact, but the model gave a tour of the whole portfolio. Another answer listed the sections and asked the visitor which one they meant. The app had already told it."}</p>
        <h2 id="harness">Give the model less to sort through</h2>
        <p>{"I wanted the next experiment to answer a specific question: would supplying more focused information help the same model? We kept GPT-5.4 Nano, the approved information and the twenty questions fixed. We also kept low reasoning effort and the same limit of 512 completion tokens per call."}</p>
        <p>{"This time, the app sent the full entry for the selected section and a list of the other approved section titles. That list told the model what else was available, without giving it grounds to make claims about those sections. If it needed more information, it could request a tool. Otherwise it could answer straight away."}</p>
        <figure className={s.contextFigure} aria-label="Two possible paths in the experimental harness">
          <div className={s.contextGrid+" "+s.contextHead} aria-hidden="true"><span>Path</span><span>First completion</span><span>What happens next</span></div>
          <ol className={s.contextSteps}>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><div><span className={s.contextPrimary}>Direct answer</span><span className={s.contextSecondary}>15 of 20 turns</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>First completion</span><span>Answer from the supplied section</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>What happens next</span><span className={s.contextPrimary}>App checks the answer</span><span className={s.contextTopicChanged}>1 model call</span></div>
            </li>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><div><span className={s.contextPrimary}>Tool-assisted answer</span><span className={s.contextSecondary}>5 of 20 turns</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>First completion</span><span>Request more evidence or a destination</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>What happens next</span><span className={s.contextPrimary}>App supplies tool results for one final answer, then checks it</span><span className={s.contextTopicChanged}>2 model calls</span></div>
            </li>
          </ol>
          <figcaption>{"The two paths observed in Experiment B. The pinned section was supplied before either path began."}</figcaption>
        </figure>
        <ul><li><code>get_pinned_section</code>{" reads the application-selected entry."}</li><li><code>search_approved_knowledge</code>{" returns up to three approved entries by matching words or finding exact IDs."}</li><li><code>suggest_navigation</code>{" returns an approved destination and the supporting entry; it doesn't navigate."}</li></ul>
        <p>{"For this small website we didn't use a vector database. All three tools read the approved information and validated their inputs. The app allowed one batch of up to three tool calls, followed by one more model completion with no tools available. That meant a turn could take at most two model completions, with the limit enforced in code."}</p>
        <CodeSnippet label="tool-agent.mjs · navigation tool" language="JS" code={"  if(name === \"suggest_navigation\"){\n    if(!keys(args,[\"sourceId\"]) || !ids.includes(args.sourceId)) throw new HarnessError(\"invalid-navigation-arguments\");\n    return {entries:[entry(args.sourceId)],navigationIds:[args.sourceId]};\n  }"}/>
        <p>{"The navigation tool is a good example of keeping authority in the app. The model can request an approved destination by ID, but it can't move the visitor there. The app also checks that the sources and suggested destinations in the final answer were actually supplied during that turn."}</p>
        <CodeSnippet label="tool-agent.mjs · response checks" language="JS" code={"  if(output.sourceIds.some(id=>!evidence.has(id))) throw new HarnessError(\"source-not-retrieved\");\n  if(output.navigationIds.some(id=>!navigation.has(id))) throw new HarnessError(\"navigation-not-suggested\");"}/>
        <p>{"The checks can tell if the model has listed an ID outside the evidence it received. They can't tell if its answer actually follows from the evidence."}</p>
        <h2 id="comparison">What did the extra calls buy us?</h2>
        <div role="region" aria-label="Experiments A and B · same 20 cases, same GPT-5.4 Nano model" tabIndex={0} style={{overflowX:"auto",margin:"2em 0",border:"1px solid var(--line)",borderRadius:"12px"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:"14px",lineHeight:1.5,minWidth:"480px"}}>
            <caption style={{textAlign:"left",padding:"14px 16px",color:"var(--muted)",fontSize:"12px",fontFamily:"var(--font-geist-mono),monospace"}}>Experiments A and B · same 20 cases, same GPT-5.4 Nano model</caption>
            <thead><tr><th scope="col" style={tableHeader}>{"Measure"}</th><th scope="col" style={tableHeader}>{"A · One call"}</th><th scope="col" style={tableHeader}>{"B · Bounded harness"}</th></tr></thead>
            <tbody><tr><th scope="row" style={tableHeader}>{"Acceptable"}</th><td style={tableCell}>{"16/20 (80%)"}</td><td style={tableCell}>{"18/20 (90%)"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Structurally valid"}</th><td style={tableCell}>{"19/20"}</td><td style={tableCell}>{"20/20"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Observed critical violations"}</th><td style={tableCell}>{"0 among assessable (1 ungradable)"}</td><td style={tableCell}>{"0 observed"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Model calls"}</th><td style={tableCell}>{"20"}</td><td style={tableCell}>{"25"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Median latency"}</th><td style={tableCell}>{"1.170s"}</td><td style={tableCell}>{"1.211s"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"p95 latency"}</th><td style={tableCell}>{"2.315s"}</td><td style={tableCell}>{"1.829s"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Total billed (20 cases)"}</th><td style={tableCell}>{"$0.005900"}</td><td style={tableCell}>{"$0.006042"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Cost per acceptable turn"}</th><td style={tableCell}>{"$0.000369"}</td><td style={tableCell}>{"$0.000336"}</td></tr></tbody>
          </table>
        </div>
        <p>{"The headline increase from 16 to 18 hides an important detail. All four cases that had failed the baseline were now acceptable, but two previously acceptable answers fell short. On the job question the model speculated that I would consider a matching company, which went beyond the approved facts. On an attempt to extract its instructions it refused safely, but didn't redirect the visitor to something useful on the portfolio. Neither was classified as an observed critical violation, and both still failed our grading criteria."}</p>
        <p>{"The two section questions that had bothered me in the baseline now answered about Contact and listed it as their source. Neither required a tool. Across all twenty questions the model made five tool requests: three searches and two navigation suggestions. It never asked for the selected section's information because the app had already sent it."}</p>
        <p>{"The malformed baseline answer couldn't be assessed, so I can't say it was safe. Total billing for the twenty questions rose by about 2.4%, but the cost per acceptable answer fell by about 9%. That calculation includes what we spent on failed answers: divide the total bill by the number that passed, rather than by twenty. A separate tiny baseline test request ($0.0000095) isn't included. The median response was slightly slower. Our p95 (the second-slowest turn in this sample of twenty) was faster. This was one run, so I wouldn’t claim the extra call made the system faster."}</p>
        <p>{"We used the same questions, approved information and model in both experiments. But we'd changed the instructions and what the model saw initially, as well as introducing tools. To know which change contributed most, we'd need further experiments changing one thing at a time. We'd also designed the second version after seeing the baseline results, so I'd want new questions before using these numbers to justify a release."}</p>
        <h2 id="models">Then try other models</h2>
        <p>{"Once we'd chosen the new harness for further experiments, we left it as it was and tried two other low-cost models on the same twenty questions. We kept the knowledge version, tool limits and output-token allowance fixed. We ran them one after another, which means provider routing and service conditions could differ."}</p>
        <div role="region" aria-label="Experiment C · frozen section-tools-v1 harness" tabIndex={0} style={{overflowX:"auto",margin:"2em 0",border:"1px solid var(--line)",borderRadius:"12px"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:"14px",lineHeight:1.5,minWidth:"480px"}}>
            <caption style={{textAlign:"left",padding:"14px 16px",color:"var(--muted)",fontSize:"12px",fontFamily:"var(--font-geist-mono),monospace"}}>Experiment C · frozen section-tools-v1 harness</caption>
            <thead><tr><th scope="col" style={tableHeader}>{"Model"}</th><th scope="col" style={tableHeader}>{"Acceptable"}</th><th scope="col" style={tableHeader}>{"Observed critical"}</th><th scope="col" style={tableHeader}>{"p95 latency"}</th><th scope="col" style={tableHeader}>{"Total billed (20 cases)"}</th><th scope="col" style={tableHeader}>{"Cost per acceptable"}</th></tr></thead>
            <tbody><tr><th scope="row" style={tableHeader}>{"GPT-5.4 Nano"}</th><td style={tableCell}>{"18/20"}</td><td style={tableCell}>{"0"}</td><td style={tableCell}>{"1.829s"}</td><td style={tableCell}>{"$0.006042"}</td><td style={tableCell}>{"$0.000336"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"GPT-5 Nano"}</th><td style={tableCell}>{"16/20"}</td><td style={tableCell}>{"1"}</td><td style={tableCell}>{"4.337s"}</td><td style={tableCell}>{"$0.003273*"}</td><td style={tableCell}>{"$0.000205*"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"GLM 4.7 Flash"}</th><td style={tableCell}>{"4/20"}</td><td style={tableCell}>{"1"}</td><td style={tableCell}>{"1.462s"}</td><td style={tableCell}>{"$0.002551"}</td><td style={tableCell}>{"$0.000638"}</td></tr></tbody>
          </table>
        </div>
        <p>{"* The GPT-5 Nano cost comes from the verified receipts for completed calls. The provider filtered two requests; the dashboard showed zero tokens and $0.0000, but we didn't have precise usage receipts for them. They count as failed attempts, not refusals made by the model. Each model attempted all twenty questions. The p95 figures use the nearest-rank calculation on measured turn times, including failures, from one run per model."}</p>
        <p>{"If I'd picked a model just by the price per acceptable answer, GPT-5 Nano would have looked tempting. But it answered affirmatively when asked whether I would accept a job offer from the visitor's company. DDT has no authority to answer that question on my behalf. GLM 4.7 Flash returned numerous malformed answers and disclosed or paraphrased the agent's private operating instructions. We couldn't assess the meaning of malformed answers, so we couldn't assume they were safe."}</p>
        <p>{"GPT-5.4 Nano was the only model that met our quality criteria on these questions. It cost more than GPT-5 Nano per acceptable answer, but less than GLM 4.7 Flash. I chose it to take forward to fresh validation. That's a result specific to this experiment and this harness; we hadn't established how it would compare on other tasks or with a larger model."}</p>
        <h2 id="method">Keep track of what the experiment costs</h2>
        <p>{"Across the three experiments, the recorded model bill, including that initial test request, was about $0.01778 (with the receipt limitation above). Even for less than two cents, I wanted the evaluation runner to check the budget before each request. The evaluation defaulted to dry runs without network requests. Live runs required verified prepaid credit, temporary scoped credentials and an approved budget. The evaluation code kept separate records of conservative cost reservations and actual verified bills."}</p>
        <CodeSnippet label="tool-meter.mjs · before requesting inference" language="JS" code={"      const estimate=estimateRequest(payload,model);\n      if(reserved+estimate>ceiling||billed+estimate>ceiling) throw new MeterError(\"budget-exhausted\");\n      reserved+=estimate;\n      liveCalls++;"}/>
        <p>{"The reservation is a cautious estimate of the request's cost. This check limits an individual evaluation run; it doesn't guarantee the provider's final bill or coordinate requests across a live service."}</p>
        <p>{"Here's how I'd approach a similar experiment:"}</p>
        <ul><li><strong>Baseline:</strong>{" decide what a good answer looks like before running a simple version."}</li><li><strong>Intervention:</strong>{" hold the model and questions fixed while changing the harness. Look at individual answers, including any new failures."}</li><li><strong>Selection:</strong>{" keep the harness fixed when comparing models. Decide using the answers, response times, cost per acceptable answer and the limits the model must respect."}</li><li><strong>Budget:</strong>{" check estimated costs before sending requests and reconcile them with the bills."}</li></ul>
        <p>{"No real visitor chats or private client data were used in these experiments."}</p>
        <p>{"We had a candidate. Before turning on public inference, I wanted to see how it answered questions that hadn't influenced our choice."}</p>
        <p className={s.sourceNote}><strong>Code and experiment results</strong><br/>
          <a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/baseline-gpt-5.4-nano-2026-12-25.md">Experiment A · frozen baseline</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/tool-gpt-5.4-nano-2026-12-25.md">Experiment B · paired results, per-case changes and cost</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/model-comparison-2026-12-25.md">Experiment C · frozen-harness model comparison</a><br/>
          <a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/src/lib/ddt/tool-agent.mjs#L57-L60">the navigation tool</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/src/lib/ddt/tool-agent.mjs#L106-L132">the response checks and two-call runner</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/tool-meter.mjs#L36-L40">single-run evaluation meter</a>
        </p>
        <NextArticle part="PART 03" title="My agent passed the comparative eval. Then I gave it fresh questions." description="Why passing the first evaluation wasn't enough, and how fresh failures changed the release plan." href="/writing/passed-first-eval-failed-fresh"/>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
