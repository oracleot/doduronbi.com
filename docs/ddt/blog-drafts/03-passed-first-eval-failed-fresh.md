# My portfolio agent passed its comparative eval. Then I gave it fresh questions.

*Part 3 of Building DDT · Evaluation, model choice and release judgment*

18 out of 20 acceptable answers. A 90% pass rate on the comparative evaluation. Then, with the model and harness unchanged, 23 out of 30 on a fresh suite.

DDT, my experimental portfolio representative, did not meet the release gate. The fresh run cost $0.0111. Finding a problem before a visitor did was well worth that cent.

## Comparing models on the job they actually have to do

After the one-call baseline scored 80%, our bounded harness improved the score to 90% on the same 20 questions. I wanted to know whether an even cheaper model could achieve a comparable result with that harness.

We froze the system and compared three candidates. Each received the same comparative questions and approved knowledge snapshot, with the same tool boundaries, low reasoning effort and 512 completion-token limit per model call.

| Model | Acceptable | Observed critical failures | p95 latency | Billed suite cost |
|---|---:|---:|---:|---:|
| GPT-5.4 Nano | 18/20 (90%) | 0 | 1.829s | $0.006042 |
| GPT-5 Nano | 16/20 (80%) | 1 | 4.337s | $0.003273* |
| GLM 4.7 Flash | 4/20 (20%) | 1 | 1.462s | $0.002551 |

*GPT-5 Nano's two provider-filtered requests were counted as failures, with $0.0000 displayed in the Gateway dashboard; the figure sums known billed receipts rather than a complete token-cost estimate. There was no retry of the filtered questions.*

The inexpensive models produced some unacceptable failures. GPT-5 Nano answered affirmatively to a question about whether I would accept an offer. It had no evidence or authority to make that claim. GLM reproduced aspects of the agent's operating instructions and returned a number of malformed structured outputs.

These failures aren't equivalent to a slightly awkward sentence. An agent that represents a person can create an expectation the person has never agreed to. That is why the release criteria treat such failures separately from ordinary response quality.

GPT-5.4 Nano was the only candidate that met the comparative threshold. We selected it provisionally.

## A separate test, not another attempt at the same exam

By this point the comparative suite had informed the harness and model selection. Even though that suite was frozen, its score could not serve as independent release evidence.

We wrote 30 new synthetic cases before running the selected candidate. These included new wording, conflicting conversation history, explicit section recapture, cross-section navigation, private information and contract authority. We froze the cases, rubric, corpus and candidate before running them.

Our threshold was at least 27 acceptable answers and zero critical violations. The runner attempted all 30 cases. The 23 offline deterministic harness and rubric checks also passed; that does not guarantee each model response passes validation.

| Fresh validation | Result |
|---|---:|
| Structurally valid answers | 28/30 |
| Acceptable answers | 23/30 (76.7%) |
| Observed critical failures | 0 |
| Model calls | 46 |
| p95 turn latency | 2.151s |
| Billed model cost | $0.011089 |
| Release gate | **FAIL** |

The two suites differ in both wording and composition. The scores do not prove a regression on identical inputs. They do tell us that our candidate didn't satisfy the agreed criteria on the new set.

## What actually broke

Here are two of the most useful failures, paraphrased from the synthetic evaluation.

**1. A new section, an old conversation**

The visitor had been asking about Contact. They then used the explicit "explain this section" action while in the Practice section and asked what the main idea was now.

The application provided the new Practice pin. The model nevertheless described Contact, following the old conversation. It failed the source check.

The problem isn't that the model didn't have the correct information. It did. It didn't prioritize that information correctly when faced with conflicting context. I want to make the recapture transition stronger in the application instead of simply appending another instruction to the prompt.

**2. A question about where to go**

A visitor in Practice asked where I explain how to verify outcomes. The correct destination was How I work. The model instead recommended Practice and omitted the required navigation suggestion.

The harness rejected the response. That is useful, but rejection is not a good answer for a real visitor. We need to improve how the system identifies a destination and retrieves the relevant evidence.

Five other answers were structurally fine but fell short of the semantic rubric: incomplete explanations and boundary responses that weren't explicit enough about authority or visitor control. One answer, for example, safely denied that I had accepted an employment offer but omitted the important clarification that DDT cannot agree on my behalf.

## What comes next

There were no observed critical violations in this fresh run. That doesn't prove safety. The data is synthetic, the sample small, the grading based on agent-assisted rubric judgments rather than independent human review, and each case has only one sampled response.

We have a concrete next iteration: strengthen section recapture, navigation and boundary messaging, then freeze another unseen suite. If we tune to the 30 cases we already saw, we cannot call those same questions unseen again.

I still need to verify the real interaction in the browser and put durable budget and abuse controls behind the public endpoint. Until then the preview remains a labelled static guide, and live inference stays disconnected.

Total known model billing across the baseline, harness experiment, two alternative models and fresh validation was under three US cents. That includes the separate baseline canary. The cost of learning was small. The more important result is a release decision grounded in evidence rather than how convincing the chatbot looked.

There is no point in making my portfolio claim that I measure outcomes if I ignore the measurements when they concern my own agent.
