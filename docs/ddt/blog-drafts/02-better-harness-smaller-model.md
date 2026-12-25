# Better harness, smaller model

*Part 2 of Building DDT · Architecture, context and cost*

For my portfolio agent, a frontier model wasn't the obvious starting point. Most questions should be about a handful of approved sections. The challenge is getting the right facts into the right turn, keeping the agent within its authority and returning a reliable answer.

I wanted to know how far a small, low-cost model could go before reaching for something more capable.

So we started with GPT-5.4 Nano and a one-call baseline.

## Experiment A: establish the smallest useful system

The first implementation sends the model the selected section, approved knowledge snapshot, a bounded conversation history and the visitor's question. The response has three components: answer text, referenced source IDs and suggested navigation IDs.

The app checks the response shape and recognized IDs. That is useful, but it doesn't make whatever the model says true. We still need to judge the answer against the approved facts.

There are no model-selected tools, external searches or write actions in this baseline. If it is good enough, there is no reason to introduce another retrieval layer.

It answered 16 of 20 comparative cases acceptably. The other four made it clear that a cheap, responsive completion was not the same as an acceptable interaction.

## Experiment B: change the environment, not the model

We kept the model, source corpus and comparative questions the same. We changed how evidence was delivered and how the model could obtain more.

Rather than supply the entire corpus to every turn, the application loads the pinned section directly and gives the model a catalog of approved section titles. It can answer from that evidence immediately or request more.

![Application supplies trusted pinned evidence; model answers directly or executes a single read-only batch and final completion; valid outputs are accepted and invalid outputs rejected.](figures/02-bounded-harness.svg)

*Figure 2. The evaluated harness, not a deployed public endpoint. Tool calls form a bounded branch, not an open-ended loop.* · [Editable Excalidraw source](figures/02-bounded-harness.excalidraw)

The model has three local, read-only functions:

| Function | Responsibility |
|---|---|
| `get_pinned_section` | Access the selected section's approved evidence |
| `search_approved_knowledge` | Return up to three matching entries from the small corpus |
| `suggest_navigation` | Offer a known destination and its supporting facts |

Search is deterministic lexical matching over a handful of records; no vector database is required. The application validates tool arguments, limits tool results and checks that cited source IDs were actually retrieved or prefetched and that navigation suggestions use approved destinations. A valid citation still doesn't prove its answer is factually supported.

For navigation, the tool accepts only a known source ID and returns evidence plus the approved destination ID. It does not perform the navigation.

```js
if(name === "suggest_navigation"){
    if(!keys(args,["sourceId"]) || !ids.includes(args.sourceId)) throw new HarnessError("invalid-navigation-arguments");
    return {entries:[entry(args.sourceId)],navigationIds:[args.sourceId]};
  }
```

After parsing the response, two short checks reject any cited source that was not present in the evidence set, or navigation ID that was not suggested by the tool.

```js
if(output.sourceIds.some(id=>!evidence.has(id))) throw new HarnessError("source-not-retrieved");
  if(output.navigationIds.some(id=>!navigation.has(id))) throw new HarnessError("navigation-not-suggested");
```

[Source: tool-agent.mjs](../../../src/lib/ddt/tool-agent.mjs). These checks enforce provenance and allowed destinations, not semantic truth. The actual runner passes tools only to the first completion and omits them from the final completion.

There can be at most two model completions, with a batch of up to three tools in between. The final completion gets the tool results but no more tool definitions. A straightforward question doesn't have to pay for a second call.

This is not an unrestricted general-purpose agent. The tools don't browse the web, write to a database, contact a person or move the visitor's browser.

## Did the extra machinery earn its place?

The paired comparison produced the following results:

| Same 20 questions | Baseline | Bounded harness |
|---|---:|---:|
| Acceptable | 16/20 (80%) | 18/20 (90%) |
| Structurally valid | 19/20 | 20/20 |
| Model calls | 20 | 25 |
| p95 latency | 2.315s | 1.829s |
| Billed model cost | $0.005900 | $0.006042 |
| Cost per acceptable turn | $0.000369 | $0.000336 |

The baseline also incurred $0.0000095 for a separate billing-verification canary, excluded from the table. Five of the 20 harness turns used a second model call. Total billed cost increased by about 2.4%, while cost per acceptable turn fell by about 9%. The difference in latency is an observation from one small run, not proof that the extra hop is intrinsically faster.

The harness passed our comparative 90% quality threshold. But the result does not establish that tools caused the improvement by themselves. We also changed context construction and evidence exposure, in response to the baseline results. To isolate those effects would require further ablations.

That is an important distinction when deciding whether an agent skill or a tool is worth its token cost. Measure whether the system improves on the task, not just whether the tool is invoked or a completion gets longer.

## Make cost another constraint of the environment

The evaluation code defaults to a no-network dry run. Live experiments require a verified prepaid balance, a scoped temporary key and an explicitly approved allowance. It reserves a conservative estimate before contacting the model, records the usage and billed amount, and stops on an unknown billing or transport result.

Here is the reservation check from the experiment runner, executed before making a request:

```js
const estimate=estimateRequest(payload,model);
      if(reserved+estimate>ceiling||billed+estimate>ceiling) throw new MeterError("budget-exhausted");
      reserved+=estimate;
      liveCalls++;
```

[Source: tool-meter.mjs](../../../scripts/ddt/tool-meter.mjs). The meter tracks the conservative reserve separately from actual billing and counts attempted live calls. This is a single-run guard, not a distributed production rate limiter.

The gateway cap is a second layer, not an exact concurrent spending guarantee. Before public inference goes live, the application still needs durable, atomic budget reservation and rate limits across instances.

The important point for me is that cost isn't a footnote to quality. It belongs alongside the maximum number of tools, model calls and approved sources when defining an agent's operating environment.

The bounded harness earned a place in the next experiment. We froze it, compared alternative low-cost models, then tested the selected candidate on fresh questions. That last experiment changed the release decision.

*Next: the model comparison and what an unseen validation suite revealed.*
