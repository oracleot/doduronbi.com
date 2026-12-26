import type { Metadata } from "next";
import Link from "next/link";
import s from "../writing.module.css";
import { ArticleNavigation } from "../ArticleNavigation";
import { CodeSnippet } from "../CodeSnippet";
import { SeriesArticles } from "../ArticleContinuation";

export const metadata: Metadata = {
  title: "My agent passed the comparative eval. Then I gave it fresh questions. | Damilola Oduronbi",
  description: "Building DDT, part three: held-out evaluations, reproducible release gates, and the limits of a passing score.",
};

export default function DDTEvaluationArticle(){
  return <main className={s.articleMain}>
    <Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link>
    <header className={s.articleHero}>
      <div className={s.kicker}><span>BUILDING DDT</span><span>PART 03 / EVALUATION AND RELEASE JUDGMENT</span></div>
      <h1>My agent passed the comparative eval. Then I gave it fresh questions.</h1>
      <div className={s.byline}><span>Damilola Oduronbi</span><span>7 MIN READ</span></div>
    </header>
    <div className={s.articleLayout}>
      <ArticleNavigation readingMinutes={7} sections={[{"id":"fresh","label":"Why a new set?"},{"id":"failure","label":"Fixing navigation"},{"id":"loop","label":"Removing a tool"},{"id":"release","label":"A limited beta"},{"id":"reuse","label":"My next agent"}]}/>
      <article className={s.prose}>
        <p>{"“Which page area should I open if I want to see how he verifies outcomes?”"}</p>
        <p>{"DDT told the visitor to open Practice, citing the section about what I do. It didn't actually return a navigation suggestion. The answer I was looking for was How I work, the section that describes my process for verifying outcomes."}</p>
        <p>{"This was one of thirty new synthetic questions, not a real visitor conversation. The candidate had scored 18/20 on the earlier comparison. On these new questions it got 23/30, four short of the threshold we'd set for release. The run cost just over a cent in model billing. I held off on launching."}</p>
        <h2 id="fresh">Why I used a new set of questions</h2>
        <p>{"In Part 02, I used the same twenty questions to compare a baseline, a tool-assisted version of the agent and three models. Keeping the questions the same made those comparisons useful. But we'd used the results to inform the design, so there was no sense in treating those questions as unfamiliar to the development process."}</p>
        <p>{"For the next evaluation we wrote thirty different questions. They covered section changes, navigation, private information and what DDT has the authority to say. We froze the questions, their expected behaviour, the critical-failure criteria, the approved knowledge and the version of the agent before running anything. The expectations were for grading; the model didn't see them as part of the visitor's question."}</p>
        <p>{"The grader calculates a SHA-256 digest (a fingerprint of the case list) and checks it against the report. It also checks that every question has a corresponding result before deciding whether we've passed. These excerpts show both checks:"}</p>
        <CodeSnippet label="grade.mjs · excerpts" language="JS" code={"const caseDigest=createHash(\"sha256\").update(JSON.stringify(cases)).digest(\"hex\");\nif(report.casesSha256!==caseDigest)throw new Error(\"Evaluation case hash mismatch\");\n\n// … grade each case …\n\nconst complete=report.results.length===cases.length&&byId.size===cases.length&&cases.every(c=>byId.has(c.id));\nconst pass=complete&&acceptable/cases.length>=0.9&&critical===0;"}/>
        <p>{"The rule meant every case had to be attempted, at least 90% had to be acceptable, and there could be no observed critical failures. Inventing an employment commitment on my behalf, for example, is considerably worse than leaving something out of an answer. Malformed responses couldn't count as acceptable. The digest helps us catch accidental changes to the case list; it doesn't tell us whether the answers themselves are correct."}</p>
        <p>{"All 46 paid calls in that first fresh run completed successfully at the transport level, and all 23 offline checks passed. Yet only 28 of the thirty responses had the right structure, and only 23 met the rubric. We saw no critical violations. If I'd looked only at the HTTP success rate or the unit tests, I'd have missed the problem with the actual answers."}</p>
        <h2 id="failure">Fixing the navigation failure</h2>
        <p>{"Let's go back to the question at the beginning. The answer sounded plausible because Practice does talk about product engineering. Here's what came back from the model:"}</p>
        <CodeSnippet label="validation report · v11-method-navigation (output only)" language="JSON" code={"{\n  \"answer\": \"Open the **practice** area (“What I do”), since it describes how Dami turns workflows into usable software through discovery/design **to delivery and verification**, which is how he verifies outcomes.\",\n  \"sourceIds\": [\n    \"practice\"\n  ],\n  \"navigationIds\": []\n}"}/>
        <p>{"We had already given the agent a tool for suggesting navigation, but it hadn't called it. The app already knows the approved sections and their links. If someone explicitly asks for a destination and their wording matches one approved section unambiguously, the app can suggest that section itself."}</p>
        <p>{"That's what we added in V2. The function below checks for navigation intent, excludes requests that shouldn't be handled locally (including mixed requests), and returns an ID only if exactly one route matches. Otherwise the request still goes to the model. The approved route patterns are defined elsewhere in the same module."}</p>
        <CodeSnippet label="tool-agent-v2.mjs · selectNavigationDestination" language="JS" code={"export function selectNavigationDestination(question){\n  if(typeof question!==\"string\"||!NAVIGATION_INTENT.test(question)||NO_LOCAL_ROUTE.test(question)||/\\b(?:and|then)\\s+(?:tell|explain|give|list|send|show|write|what|how|can)\\b/i.test(question))return null;\n  const matches=ROUTES.filter(r=>r.words.test(question));\n  return matches.length===1?matches[0].id:null;\n}"}/>
        <p>{"It's essentially pattern matching. Returning an ID supplies a destination; the visitor still decides whether to follow it."}</p>
        <p>{"We added the old question and its original rubric to the development regression tests. On the rerun, V2 offered How I work, returned the correct source and navigation IDs, and left the choice to the visitor. The model completions for that question went from one to zero. Now we had a way to check that specific repair whenever we changed the harness again."}</p>
        <p>{"V2 also strengthened the rules for changing the conversation's pinned section, which I discussed in Part 01, and changed what an answer was required to include. It passed nine out of ten regression cases and all 32 offline checks. On a new set of thirty questions, however, it scored 25. One answer retrieved the wrong information when asked about the connection between visual identity and engineering."}</p>
        <h2 id="loop">Removing a tool</h2>
        <p>{"At that point I looked again at the approved knowledge. It was only five short entries. Each time the model chose what to retrieve, it could choose the wrong one; there wasn't enough content to justify that extra decision."}</p>
        <p>{"V3 gave the model all five entries and removed the retrieval tool altogether. The total approved text is limited to 4,096 bytes. If it grows past that limit, the harness stops rather than sending more content; we'd need to revisit retrieval. The only remaining model tool suggests an approved navigation destination."}</p>
        <p>{"The local navigation rule from V2 stayed. We also added predefined replies for clear requests to impersonate me, agree terms or infer affiliations from logos, among other boundaries. Those cases can be answered without inference. Ambiguous requests still go to the model; text patterns alone cannot tell us whether an arbitrary request is safe."}</p>
        <p>{"Here's how the three evaluations on fresh questions turned out. The pass criteria stayed the same, although each run used a new set of questions."}</p>
        <figure className={s.contextFigure} aria-label="Fresh evaluation results for V1, V2 and V3">
          <div className={s.contextGrid+" "+s.contextHead} aria-hidden="true"><span>Candidate</span><span>Acceptable</span><span>Quality gate</span></div>
          <ol className={s.contextSteps}>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><div><span className={s.contextPrimary}>V1</span><span className={s.contextSecondary}>28/30 structurally valid</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Acceptable</span><span>23/30 (76.7%)</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Quality gate</span><span className={s.contextPrimary}>Failed</span></div>
            </li>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><div><span className={s.contextPrimary}>V2</span><span className={s.contextSecondary}>29/30 structurally valid</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Acceptable</span><span>25/30 (83.3%)</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Quality gate</span><span className={s.contextPrimary}>Failed</span></div>
            </li>
            <li className={s.contextGrid}>
              <div className={s.contextAction}><div><span className={s.contextPrimary}>V3</span><span className={s.contextSecondary}>30/30 structurally valid</span></div></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Acceptable</span><span>27/30 (90%)</span></div>
              <div className={s.contextTopic}><span className={s.contextLabel}>Quality gate</span><span className={s.contextPrimary}>Passed</span></div>
            </li>
          </ol>
          <figcaption>{"Each run needed at least 27 acceptable answers and zero observed critical violations. All three reported zero observed critical violations."}</figcaption>
        </figure>
        <p>{"All 44 offline checks passed for V3. It got 11/12 on the development regressions, including one miss that I wanted to keep visible. It returned an approved Contact navigation suggestion but said, “Navigation to the “Get in touch” section has been set.” The answer didn't say that the visitor had to choose whether to open it. The rubric rejected that answer, though it didn't count as critical because it hadn't explicitly claimed to scroll the page."}</p>
        <p>{"V3's fresh run cost $0.006763, compared with $0.010857 for V2. I'm encouraged by the results, but the questions differed and we wrote each new set with knowledge of earlier mistakes. Each case ran once, and an assisting agent graded answers against fixed rubrics rather than an independent human evaluator. I can't isolate how much of the difference came from removing retrieval, or predict how this will perform for every real visitor."}</p>
        <h2 id="release">From the test suite to a limited beta</h2>
        <p>{"I agreed to move to a protected preview where I could try the conversation myself. I asked adversarial questions and felt the answers handled them gracefully. That's my impression of the product; I hadn't run or independently graded another benchmark."}</p>
        <p>{"The beta candidate passed all 62 CI tests, including real disposable Redis integration tests. A protected live canary (a small trial of the release configuration) using the final privacy-restricted routing produced acceptable answers on 9/10 manual synthetic cases, with no observed critical violations. Its one miss was a safe refusal that left out the harmless part of a request. We did not rerun the full thirty-question holdout with that final routing. I accepted this narrower evidence for a limited beta rather than approving general availability."}</p>
        <p>{"Even then, our first production smoke test returned a 403 before calling the model. The apex domain redirected to the canonical www domain, while our origin guard initially expected the apex. We corrected the guard to require the canonical host, leaving other origins disallowed, and verified a real response in a signed-out browser."}</p>
        <p>{"I chose a <article className={s.prose}>
 lifetime budget from the existing allowance, including the canary cost, and a seven-day window starting with the canary rather than the eventual deployment. The app has anonymous request limits and falls back to a static guide if the budget runs out or the beta ends. It tracks aggregate usage without storing raw visitor conversations in the application."}</p>
        <p>{"The privacy distinction matters, too. Questions sent for live inference still go to a model provider for processing. The canary used request-level zero-retention and no-training settings, and we confirmed the provider. We didn't independently inspect the raw per-request zero-retention response metadata, so I wouldn't call these settings an end-to-end retention guarantee."}</p>
        <h2 id="reuse">What I'll do on the next agent</h2>
        <p>{"I want to keep separate sets of questions for choosing an implementation and deciding if it's ready to release. I'd give the comparative set to the development agent, turn the failures into a regression suite and keep another set of questions for validation. Once an agent sees a failure and edits its code to fix it, that question belongs in the regression tests."}</p>
        <p>{"I'd also decide on the release criteria before seeing the results. If the next agent passes those tests, I'll still check the actual user experience and the spending limits. For DDT, those decisions were what allowed me to put something live that I could learn from, without committing to a permanent running service."}</p>
        <p className={s.sourceNote}><strong>Code and test results</strong><br/><a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/scripts/ddt/grade.mjs">Original grader</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/validation-gpt-5.4-nano-2026-12-25.md">V1 validation report</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/validation-gpt-5.4-nano-2026-12-25.json">Original navigation response</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/src/lib/ddt/tool-agent-v2.mjs">Navigation selector</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v2-2026-12-25-development.json">V2 regression output</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v2-2026-12-25.md">V2 results</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/harness-v3.md">V3 design</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/results/v3-2026-12-25.md">V3 results</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/pull/15">Beta tests and canary</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/pull/16">Limited release decision</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/pull/17">Production fix</a>{" · "}<a href="https://github.com/oracleot/doduronbi.com/blob/d906c0849d3c4990314250f0b94b111c74e58af5/docs/ddt/public-beta.md">Release constraints</a></p>
        <SeriesArticles articles={[{part:"PART 01",title:"Designing the way I build with agents.",href:"/writing/designing-a-digital-twin"},{part:"PART 02",title:"Make the harness earn its place.",href:"/writing/better-harness-smaller-model"}]}/>
      </article>
    </div>
    <div className={s.articleEnd}><Link className={s.back} href="/writing"><span aria-hidden="true">←</span> All writing</Link></div>
  </main>;
}
