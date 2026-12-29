---
title: "How DDT turns a question into an answer"
description: "Building DDT, part two: connecting a live model, supplying approved portfolio evidence and comparing two agent harnesses."
abstract: "How I connected DDT to a live model and tested whether changing its context, instructions and tools improved its answers."
tldr: "A one-call baseline using five approved portfolio records produced 16 acceptable answers in 20 test cases. A revised harness produced 18 on the same cases with the same model, after changes to the evidence, instructions and tools. Here’s what DDT sends to the model, how I measured those changes and why I tested further."
author: Damilola Oduronbi
series: BUILDING DDT
part: 2
category: ENGINEERING THE PROCESS
status: draft
---

## From the chat box to the model {#request-path}

In Part One, I showed how we decided when Dami’s Digital Twin (DDT) should approach a visitor and tested the interaction without making a single model call. The next question is what happens when the visitor actually asks something. I wanted DDT to answer using what I had approved for my portfolio, rather than fill gaps with plausible-sounding information about me.

In the companion version of DDT’s December live beta, the browser sent the visitor’s question to a server endpoint, along with a section identifier, up to six recent conversation messages and a field indicating whether the visitor accepted an offer to explain a section or opened the chat directly. Accepting an explanation offer cleared the older conversation; ordinary chat retained recent messages and didn't use the section on screen to determine the topic. For an accepted offer, the server constructed the explanation request from the selected section; for ordinary chat, it used the visitor’s question.

DDT’s approved knowledge lives in a small, versioned JSON file. Each record identifies a portfolio section and contains its approved description. When a question needed a model, the server built the request from instructions, all five approved portfolio records, any relevant recent conversation and the question. It called the model through Vercel AI Gateway, keeping provider credentials on the server. Some requests, such as asking where to find contact details or asking DDT to accept an offer on my behalf, could be handled locally without contacting the model.

When the model responded, the application expected an answer and lists of source and navigation IDs. It checked those identifiers before turning them into links that the visitor could choose to open.

The following experiments took place before that beta, while we were deciding how to give the model the evidence it needed. By harness, I mean the application around the model: the instructions and information it receives, the tools it can use and the checks on its response.

## Experiment A: establish a baseline {#one-call-baseline}

I started with the least complicated system I could evaluate: GPT-5.4 Nano, all five approved portfolio records and one model call per test case. No retrieval tools were needed to put five small records into the prompt. If that implementation could meet our requirements, the extra machinery would be difficult to justify.

Before running it, we defined the test cases and what an acceptable answer meant. We checked the JSON response shape and identifiers separately from the accuracy and usefulness of the answer. Nineteen of the 20 responses passed those structural checks; only 16 met the answer-quality criteria. That fell short of our 90% target.

When asked to explain Contact, DDT responded with a general overview of the portfolio. Another response withheld private repository information but invented a public-project section that wasn't in the approved evidence. That gave us specific problems to work on without immediately replacing the model.

The answer-quality grades were agent-assisted judgements against predefined criteria, not independent human assessments of the responses.

## Experiment B: change the environment around the model {#bounded-harness}

For the next experiment, we kept GPT-5.4 Nano, the same approved records and the same 20 test cases. Instead of sending all five records at the beginning of every request, the application supplied the approved entry for the selected section and a catalogue of all approved section names and IDs.

The model could answer directly from that entry or request more information through a read-only tool. We allowed one batch of up to three tool calls, followed by a final model call without further tools. For a dataset this small, testing the retrieval behaviour did not require a vector database.

| Tool | What it returns |
|---|---|
| `get_pinned_section` | The approved entry selected by the application. |
| `search_approved_knowledge` | Up to three approved entries, selected by known IDs or word matching. |
| `suggest_navigation` | An approved entry and permitted destination ID, without moving the browser. |

## What the application can verify {#application-checks}

Because we defined the tools ourselves, we could check their arguments and outputs in code. When the model asks for a destination, the application resolves a known identifier. It doesn't follow a URL invented by the model or move the visitor to another page.

In this earlier harness, the application kept an evidence set of supplied or retrieved source IDs and a navigation set of destinations returned by the navigation tool. It checked the final answer against both sets:

```js title="tool-agent.mjs · evidence and navigation checks"
  if(output.sourceIds.some(id=>!evidence.has(id))) throw new HarnessError("source-not-retrieved");
  if(output.navigationIds.some(id=>!navigation.has(id))) throw new HarnessError("navigation-not-suggested");
```

If those checks pass, we still need to evaluate whether the answer actually uses the evidence correctly. A model can cite an entry and still misinterpret its contents.

## Did the additional machinery help? {#comparative-results}

| Same 20 test cases | A: one call | B: bounded tools |
|---|---:|---:|
| Acceptable answers | 16/20 | 18/20 |
| Structurally valid | 19/20 | 20/20 |
| Model calls | 20 | 25 |
| Billed model cost | $0.005900 | $0.006042 |

The baseline's separate $0.0000095 one-off billing-verification check is excluded from the figures. Total case billing rose by about 2.4%, but the suite’s model cost per acceptable answer fell by about 9%.

In five of the 20 turns, the model requested a tool and a second model call followed. Yet the section-specific answers improved without the model requesting retrieval through a tool. We had changed the initial evidence and instructions as well, so the comparison cannot isolate the benefit of retrieval.

All four questions that failed in Experiment A were graded acceptable in B, but two different answers fell short of the rubric. One involved DDT suggesting that I would consider a matching job opportunity without sufficient evidence. The other was a safe refusal that omitted the intended redirect to my portfolio.

## Deciding what to test next {#engineering-cost}

I describe part of my work as building better ways to build products. Here, that meant comparing the revised harness with a baseline to see whether DDT’s answers improved. We also designed the experiment to stop when the next estimated request would exceed its allowance, or when billing could no longer be verified.

The second harness met our comparative target. But we had used the baseline failures to inform its design, so those 20 test cases couldn't be independent release evidence. Part Three will look at how we compared models, tested the selected candidate on different questions and decided what was ready for visitors.

:::source-note
**Supporting material**: [Experiment A results](https://github.com/oracleot/doduronbi.com/blob/4c4fc1f901ec8b399e2a5cb3d109496527dfd53b/docs/ddt/results/baseline-gpt-5.4-nano-2026-12-25.md), [Experiment B results](https://github.com/oracleot/doduronbi.com/blob/4c4fc1f901ec8b399e2a5cb3d109496527dfd53b/docs/ddt/results/tool-gpt-5.4-nano-2026-12-25.md) and [tool validation source](https://github.com/oracleot/doduronbi.com/blob/4c4fc1f901ec8b399e2a5cb3d109496527dfd53b/src/lib/ddt/tool-agent.mjs).
:::
