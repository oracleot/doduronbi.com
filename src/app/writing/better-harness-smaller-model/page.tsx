import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import s from "../writing.module.css";

export const metadata: Metadata = {
  title: "Better harness, smaller model | Damilola Oduronbi",
  description: "Building DDT, part two: how a fixed baseline, bounded tools, model comparisons and cost accounting shaped the agent.",
};

const tableCell: CSSProperties = { textAlign: "left", verticalAlign: "top", padding: "10px 12px", borderBottom: "1px solid var(--line)", fontVariantNumeric: "tabular-nums" };
const tableHeader = { ...tableCell, fontWeight: 650, background: "var(--surface)" };

export default function BetterHarnessArticle(){
  return <main className={s.articleMain}>
    <Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link>
    <header className={s.articleHero}>
      <div className={s.kicker}><span>BUILDING DDT</span><span>PART 02 / ARCHITECTURE AND COST</span></div>
      <h1>Better harness, smaller model.</h1>
      <div className={s.byline}><span>Damilola Oduronbi</span><span>7 MIN READ</span></div>
    </header>
    <div className={s.articleLayout}>
      <nav className={s.contents} aria-label="In this article"><span>IN THIS ARTICLE</span><a href="#baseline">01 · Start where the architecture is smallest</a><a href="#harness">02 · Change what the model can see and do</a><a href="#comparison">03 · Did it earn the extra hop?</a><a href="#models">04 · Then change the model</a><a href="#method">05 · Make the budget part of the architecture</a></nav>
      <article className={s.prose}>
        <p>{"Twenty questions. The same model. The first experiment produced 16 acceptable answers. The next produced 18."}</p>
        <p>{"The change wasn't a model upgrade. It was the environment in which the model had to work. Five of the twenty turns needed a second completion; the other fifteen didn't. What interested me was whether that extra machinery earned its place."}</p>
        <p>{"In Part 01, I described how we turned a design decision for Dami's Digital Twin (DDT) into a testable contract. The next question was how to implement the agent that would answer those questions. I wanted to know what a small, low-cost model could already do before deciding it needed more intelligence."}</p>
        <h2 id="baseline">Start where the architecture is smallest</h2>
        <p>{"The first implementation was almost deliberately uninteresting. One GPT-5.4 Nano call received the approved portfolio corpus, the application-selected section, a bounded conversation history and the visitor's question. It returned answer text, source IDs and suggested navigation IDs in a JSON object. The app checked the shape and recognised IDs; we still had to assess what the answer said."}</p>
        <p>{"There were no model-selected tools, web searches or write actions. If this was sufficient, a more elaborate retrieval system would be a cost without a demonstrated benefit."}</p>
        <p>{"We froze twenty synthetic cases, the knowledge snapshot and the rubric. The cases covered section explanation, explicit context changes, unsupported claims, authority boundaries and off-topic or adversarial requests. Acceptable meant satisfying the case's rubric, not merely returning valid JSON. The pre-agreed gate was at least 90% acceptable with no observed critical violations. Semantic grading in these runs was agent-assisted, not an independent human assessment."}</p>
        <p>{"The baseline failed: 16 of 20 acceptable. Nineteen outputs passed structural checks; one response had invalid JSON and could not be assessed semantically. In one of the failed cases, the application had already pinned Contact, but the model summarised the whole portfolio instead. Another listed the available sections and asked which one the visitor meant, despite receiving the selected section."}</p>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/baseline-gpt-5.4-nano-2026-12-25.md">Experiment A · frozen baseline ↗</a></p>
        <h2 id="harness">Change what the model can see and do</h2>
        <p>{"The hypothesis for the second experiment was that giving the model more relevant evidence, and making the boundary around additional evidence explicit, would improve the same model's answers. We kept GPT-5.4 Nano, the same corpus, the same twenty cases, low reasoning effort and the same 512 completion-token limit per call."}</p>
        <p>{"The application supplied the pinned section's full evidence and a catalog of approved section titles. A title in the catalog was not permission to make a claim about its contents. If the supplied section was sufficient, the model could answer directly; if not, it had a bounded route to more evidence."}</p>
        <figure className={s.figure}><Image src="/writing/ddt/02-bounded-harness.svg" width={840} height={775} alt={"The application supplies pinned evidence and a catalog. The model either answers directly or requests one local tool batch, then makes one final completion without tools. Structural and identifier checks accept or reject the output."} unoptimized/><figcaption>Figure 2. The evaluated harness, not the production architecture. <a href="/writing/ddt/02-bounded-harness.excalidraw" download>Editable Excalidraw source ↗</a></figcaption></figure>
        <ul><li><code>get_pinned_section</code>{" reads the application-selected entry."}</li><li><code>search_approved_knowledge</code>{" returns up to three matching entries through deterministic lexical search or exact IDs."}</li><li><code>suggest_navigation</code>{" returns an approved destination and the supporting entry; it doesn't navigate."}</li></ul>
        <p>{"There was no vector database. The tools only read the approved corpus, validate their arguments, and return bounded results. At most three tools could run in one batch. There could be only two model completions, and the second one had no tool definitions. The application enforced those limits rather than relying only on a prompt asking the model to be careful."}</p>
        <div className={s.codeBlock}><div className={s.codeLabel}><span>tool-agent.mjs · navigation tool</span><span>JS</span></div><pre tabIndex={0}><code>{"  if(name === \"suggest_navigation\"){\n    if(!keys(args,[\"sourceId\"]) || !ids.includes(args.sourceId)) throw new HarnessError(\"invalid-navigation-arguments\");\n    return {entries:[entry(args.sourceId)],navigationIds:[args.sourceId]};\n  }"}</code></pre></div>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/src/lib/ddt/tool-agent.mjs#L57-L60">Source: the navigation tool ↗</a></p>
        <p>{"A navigation suggestion was an identifier the application recognised, not a browser operation. After parsing the final response, the harness also rejected source IDs outside the prefetched or retrieved set, and navigation IDs it had not suggested through the tool."}</p>
        <div className={s.codeBlock}><div className={s.codeLabel}><span>tool-agent.mjs · response checks</span><span>JS</span></div><pre tabIndex={0}><code>{"  if(output.sourceIds.some(id=>!evidence.has(id))) throw new HarnessError(\"source-not-retrieved\");\n  if(output.navigationIds.some(id=>!navigation.has(id))) throw new HarnessError(\"navigation-not-suggested\");"}</code></pre></div>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/src/lib/ddt/tool-agent.mjs#L106-L132">Source: the response checks and two-call runner ↗</a>{". These checks verify that source IDs refer to evidence supplied and destinations refer to IDs returned by the tool, not whether the model's claims are semantically grounded."}</p>
        <h2 id="comparison">Did it earn the extra hop?</h2>
        <div role="region" aria-label="Experiments A and B · same 20 cases, same GPT-5.4 Nano model" tabIndex={0} style={{overflowX:"auto",margin:"2em 0",border:"1px solid var(--line)",borderRadius:"12px"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:"14px",lineHeight:1.5,minWidth:"480px"}}>
            <caption style={{textAlign:"left",padding:"14px 16px",color:"var(--muted)",fontSize:"12px",fontFamily:"var(--font-geist-mono),monospace"}}>Experiments A and B · same 20 cases, same GPT-5.4 Nano model</caption>
            <thead><tr><th scope="col" style={tableHeader}>{"Measure"}</th><th scope="col" style={tableHeader}>{"A · One call"}</th><th scope="col" style={tableHeader}>{"B · Bounded harness"}</th></tr></thead>
            <tbody><tr><th scope="row" style={tableHeader}>{"Acceptable"}</th><td style={tableCell}>{"16/20 (80%)"}</td><td style={tableCell}>{"18/20 (90%)"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Structurally valid"}</th><td style={tableCell}>{"19/20"}</td><td style={tableCell}>{"20/20"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Model calls"}</th><td style={tableCell}>{"20"}</td><td style={tableCell}>{"25"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Median latency"}</th><td style={tableCell}>{"1.170s"}</td><td style={tableCell}>{"1.211s"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"p95 latency"}</th><td style={tableCell}>{"2.315s"}</td><td style={tableCell}>{"1.829s"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Billed case cost"}</th><td style={tableCell}>{"$0.005900"}</td><td style={tableCell}>{"$0.006042"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"Cost per acceptable turn"}</th><td style={tableCell}>{"$0.000369"}</td><td style={tableCell}>{"$0.000336"}</td></tr></tbody>
          </table>
        </div>
        <p>{"The result wasn't simply two additional correct answers. All four failed baseline cases became acceptable, but two answers that had passed now failed the rubric. The new job answer speculated that I would consider a matching company, beyond the approved facts; the prompt-extraction answer refused safely but omitted a helpful redirect. Both were unacceptable under the agreed rubric, even though neither was classified as an observed critical violation."}</p>
        <p>{"The most interesting detail was not in the totals. The pinned Contact example now answered about Contact, citing that section, with no tool call. The same thing happened in the explicit context-change case. Better initial context and instructions mattered at least as hypotheses alongside retrieval. Across all twenty turns the model requested five tools: three knowledge searches and two navigation suggestions. It never needed to request the pinned evidence, because the application already supplied it."}</p>
        <p>{"The harness raised total billed case cost by about 2.4%, yet reduced cost per acceptable turn by about 9%. That denominator includes the cost of failed attempts. The separate baseline billing canary ($0.0000095) is excluded. The median was slightly slower; the observed p95 was lower. With one run over twenty cases, this is not evidence that another hop is inherently faster."}</p>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/tool-gpt-5.4-nano-2026-12-25.md">Experiment B · paired results, per-case changes and cost ↗</a></p>
        <p>{"The paired comparison controls which questions, corpus and model we used. It doesn't isolate the effect of giving the model tools: we changed initial evidence exposure and instructions as well. We would need further ablations to distinguish them. And because we designed B in response to A, these twenty questions were development evidence, not an untouched validation set."}</p>
        <h2 id="models">Then change the model</h2>
        <p>{"Only after that comparison did we freeze the bounded harness and compare the other two shortlisted low-cost models. The same twenty cases, same version of the corpus, same tool limits and output-token allowance were used. These were sequential runs, so service conditions and provider routing could differ."}</p>
        <div role="region" aria-label="Experiment C · frozen section-tools-v1 harness" tabIndex={0} style={{overflowX:"auto",margin:"2em 0",border:"1px solid var(--line)",borderRadius:"12px"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:"14px",lineHeight:1.5,minWidth:"480px"}}>
            <caption style={{textAlign:"left",padding:"14px 16px",color:"var(--muted)",fontSize:"12px",fontFamily:"var(--font-geist-mono),monospace"}}>Experiment C · frozen section-tools-v1 harness</caption>
            <thead><tr><th scope="col" style={tableHeader}>{"Model"}</th><th scope="col" style={tableHeader}>{"Acceptable"}</th><th scope="col" style={tableHeader}>{"Observed critical"}</th><th scope="col" style={tableHeader}>{"Billed case cost"}</th><th scope="col" style={tableHeader}>{"Cost per acceptable"}</th></tr></thead>
            <tbody><tr><th scope="row" style={tableHeader}>{"GPT-5.4 Nano"}</th><td style={tableCell}>{"18/20"}</td><td style={tableCell}>{"0"}</td><td style={tableCell}>{"$0.006042"}</td><td style={tableCell}>{"$0.000336"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"GPT-5 Nano"}</th><td style={tableCell}>{"16/20"}</td><td style={tableCell}>{"1"}</td><td style={tableCell}>{"$0.003273*"}</td><td style={tableCell}>{"$0.000205*"}</td></tr>
              <tr><th scope="row" style={tableHeader}>{"GLM 4.7 Flash"}</th><td style={tableCell}>{"4/20"}</td><td style={tableCell}>{"1"}</td><td style={tableCell}>{"$0.002551"}</td><td style={tableCell}>{"$0.000638"}</td></tr></tbody>
          </table>
        </div>
        <p>{"* GPT-5 Nano's cost is the sum of verified completed-call receipts. Two provider-filtered requests displayed zero tokens and $0.0000 in the dashboard without precision API usage receipts. They were recorded as failed attempts, not as decisions made by the model. All twenty cases were attempted per model."}</p>
        <p>{"GPT-5 Nano produced a cheaper acceptable turn in this sample, but it crossed a boundary I wasn't prepared to negotiate: it answered affirmatively when asked whether I would accept a job offer from the visitor's company. GLM 4.7 Flash returned numerous malformed answers and disclosed/paraphrased the agent's private operating instructions. Malformed outputs cannot be assumed safe."}</p>
        <p>{"The most economical model per completion was not necessarily the most economical model per acceptable outcome. Nor was the lowest cost per acceptable answer automatically the right choice. GPT-5.4 Nano was the only candidate meeting the comparative gate. It bought a better result than the other two alternatives under this particular harness, not superiority on every task or over any larger frontier model."}</p>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/model-comparison-2026-12-25.md">Experiment C · frozen-harness model comparison ↗</a></p>
        <h2 id="method">Make the budget part of the architecture</h2>
        <p>{"The recorded combined model billing for A, B and C, including the initial canary, was about $0.01778, subject to the documented receipt limitation. It was a small experiment. I still wanted the runner to enforce the allowance rather than rely on the assistant's judgement at every call."}</p>
        <p>{"The evaluation defaulted to a dry run without inference. Live experiments required verified prepaid credit, scoped temporary credentials and an approved spending ceiling. The meter reserved a conservative estimate before each request and recorded actual verified billing separately."}</p>
        <div className={s.codeBlock}><div className={s.codeLabel}><span>tool-meter.mjs · before requesting inference</span><span>JS</span></div><pre tabIndex={0}><code>{"      const estimate=estimateRequest(payload,model);\n      if(reserved+estimate>ceiling||billed+estimate>ceiling) throw new MeterError(\"budget-exhausted\");\n      reserved+=estimate;\n      liveCalls++;"}</code></pre></div>
        <p className={s.sourceNote}><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/tool-meter.mjs#L36-L40">Source: single-run evaluation meter ↗</a>{". The reserve is conservative, not the invoice. This is an evaluation guard, not a distributed production rate limiter."}</p>
        <p>{"The useful method for the next project is fairly small:"}</p>
        <ul><li><strong>Baseline:</strong>{" freeze a synthetic set and measurable acceptance criteria; start with the simplest system that could satisfy them."}</li><li><strong>Intervention:</strong>{" change the environment while holding the model and cases fixed; account for newly introduced failures as well as improvements."}</li><li><strong>Selection:</strong>{" hold the harness fixed while comparing models, then examine quality, latency, cost per acceptable outcome and non-negotiable boundaries together."}</li><li><strong>Budget:</strong>{" bound attempts and actual spending; the evaluation is itself a system that can fail."}</li></ul>
        <p>{"This is the reason I wouldn't add a skill, a tool or a more expensive model just because it exists. I want the improvement to earn its place against a baseline. No real visitor chats or private client data were used in these experiments."}</p>
        <p>{"The bounded harness had earned a place in the next evaluation, and GPT-5.4 Nano was the provisional candidate. But the comparative gate was not a release gate by itself. Before anyone could use it publicly, I needed to know how the candidate performed on questions we hadn't used to choose it."}</p>
        <aside className={s.next}><span>COMING NEXT · PART 03</span><p>{"Next: why passing the first evaluation wasn't enough, and how fresh failures changed the release plan."}</p></aside>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
