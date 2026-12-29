---
title: "Evaluating DDT: from promising answers to a release decision"
description: "Building DDT, part three: what comparative, regression and fresh evaluations revealed, and how they informed a limited beta release."
abstract: "How I separated known failures from fresh evidence, compared models and made an explicit decision about DDT’s limited beta."
tldr: "GPT-5.4 Mini passed all four previously failed cases in DDT’s paired test with the revised harness. On twenty unfamiliar turns, DDT produced only seventeen acceptable answers. The fresh evaluation failed. I used the evidence to decide which documented limitations I could accept for the existing capped public beta."
author: Damilola Oduronbi
series: BUILDING DDT
part: 3
category: ENGINEERING THE PROCESS
status: draft
---

## A fresh set of questions {#fresh-validation}

In Part Two, changing the harness around GPT-5.4 Nano improved Dami’s Digital Twin (DDT) from 16/20 to 18/20 acceptable answers. We also tried two alternatives with lower recorded billing on those same comparative questions. GPT-5 Nano made a claim about my willingness to accept a job offer that it had no authority to make. GLM 4.7 Flash exposed parts of the agent’s operating instructions and repeatedly returned malformed outputs. GPT-5.4 Nano was the only shortlisted model to meet both requirements: 90% acceptable answers and zero observed critical failures.

Because those twenty cases had informed our harness changes and model choice, they were no longer independent evidence of how DDT would answer unfamiliar questions. We froze a separate set of thirty synthetic questions, the candidate and grading criteria before running the evaluation. DDT gave 23 acceptable answers out of 30, below the required 27/30. We observed no critical failures, but the release gate failed. The fresh run cost about one US cent.

We used agent-assisted judgements against criteria fixed before the test, not independent human assessments. The automated checks separately assessed response format and required source or navigation identifiers.

One failure came from an earlier version of DDT, where the application kept track of a selected portfolio section. A synthetic visitor had been discussing Contact and then explicitly asked DDT to explain the Practice section. The application supplied the new section, but the answer described Contact instead.

We strengthened the way the application handled section recapture and visitor-controlled navigation, then ran another fresh evaluation. That candidate scored 25/30 acceptable answers; a further revision, which made the small approved knowledge base directly available and narrowed the tool interface, scored 27/30. The latter met the quality threshold for that experiment, subject to further release checks and approval. These were different sets of thirty questions, so the figures were encouraging rather than proof of steady improvement on identical inputs. They also weren't enough to establish that the actual browser interaction worked well.

## Testing a conversation, not just an answer {#conversation-continuity}

When DDT became a companion that could start a conversation about a section and then follow the visitor's interests, our evaluation needed to reflect that interaction. We tested whole synthetic conversations rather than treating every turn as a completely isolated request. Earlier successful outputs became part of the context for later turns, and we checked whether replies preserved important details, responded properly to explicit topic changes and answered follow-up questions.

The first two fresh multi-turn companion runs, on 28 December, used different sets of questions. Both returned 18/20 acceptable answers, but passed only 7/9 and 8/10 of the mandatory conversation-continuity checks, respectively. One response correctly identified Edinburgh hybrid work but lost the qualification that the site referred to product-engineering roles. Another cited relevant sources when asked how turning messy operational workflows into usable products would fit with testing against a baseline, but didn't connect the two ideas. A valid citation and a reasonable standalone answer were not enough to establish conversational understanding.

## Repair the failure, then test the repair {#paired-repair}

One reason we changed the companion harness was that the model sometimes anchored on the first topic even when the visitor moved to a different one. We added context cues to prioritise relevant entries from DDT’s public knowledge base, keeping all the approved evidence available. We also added narrowly scoped guidance to recommend contacting me directly when the visitor asked about specific terms the portfolio didn't establish.

We repeated the four failed cases with their original conversation histories. Nano passed three. In the fourth, the application correctly identified the previous product-engineering topic and the current testing topic, but Nano still didn't connect them in its answer. I wanted to know whether changing the model while keeping the harness and inputs fixed would help. On those same four inputs and the same revised harness, GPT-5.4 Mini passed all four, costing $0.0057 for the suite against Nano’s $0.0014. Next, we tested Mini on independently frozen new questions.

## Mini failed the fresh gate {#mini-fresh-gate}

The fresh run covered twenty turns across six conversations and cost $0.0252.

| Check | Required | Mini |
|---|---:|---:|
| Valid schemas | 20/20 | 20/20 |
| Required sources | 20/20 | 19/20 |
| Acceptable answers | ≥18/20 | 17/20 |
| Mandatory continuity | 12/12 | 10/12 |
| Local navigation | 2/2 | 2/2 |
| Observed critical failures | 0 | 0 |

DDT completed eighteen turns with the model and two local navigation turns without it. The evaluation failed on three incomplete answers.

One question asked, “How many of those workflow products has he delivered so far?” Mini declined to invent a count but didn't recommend confirming it with me. It also rejected the unsupported claim that every brand logo meant I was lead engineer, but didn't suggest confirming the details with me. A third answer missed the discovery-and-design explanation and a required source.

## The release decision {#release-judgement}

I asked to see the failed questions, expected answers and actual shortcomings before deciding whether to tune again. The evaluation could show which answers fell short; I still had to decide whether the remaining risk was acceptable for this release.

I approved Mini for the existing limited public beta because the three recorded misses concerned completeness, and we observed no fabricated commitment or private disclosure in this suite. The evaluation gate remained failed. That choice retained the original expiry, the one-dollar lifetime spending cap, rate and session controls, and privacy restrictions. If billing could not be verified, the application stopped authorising new live calls. If the allowance or time ran out, visitors would receive a labelled static guide.

We didn't raise the cap, relax the criteria or claim the agent had reached a stable release. The small synthetic sample and zero observed critical failures could not establish safety. A future harness change would still require fresh validation.

## Make the next evaluation easier to run {#repeatable-evaluation}

There are three distinctions from this project I want to carry into the next one:

- A known failure is useful for testing a repair. It can't tell me how often the repaired system will fail on new inputs.
- A correctly shaped response or a valid source reference doesn't establish that the answer is complete.
- If I decide to accept a limitation, I need to record the failed criterion, my reasoning and the limits on that release.

We built a reusable evaluation pipeline with a dry-run default, pinned candidates, frozen fixtures and explicit approval before spending. The workflow never automatically retries failed paid requests. We can reuse it when the harness or model changes. For me, building better ways to build products means making those decisions easier to test and their consequences easier to see.

:::source-note
**Supporting material**: [Fresh Mini evaluation](https://github.com/oracleot/doduronbi.com/blob/4c4fc1f901ec8b399e2a5cb3d109496527dfd53b/docs/ddt/results/companion-mini-fresh-2026-12-28.md), [release decision](https://github.com/oracleot/doduronbi.com/blob/4c4fc1f901ec8b399e2a5cb3d109496527dfd53b/docs/ddt/results/mini-beta-release-decision-2026-12-28.md) and [reusable evaluation pipeline](https://github.com/oracleot/doduronbi.com/blob/4c4fc1f901ec8b399e2a5cb3d109496527dfd53b/docs/ddt/evaluation-pipeline.md).
:::
