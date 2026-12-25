# Building DDT: make the portfolio's methods observable

Working co-authoring scaffold, not a published article. Audience: engineering leaders, potential clients and fellow engineers. Desired impact: readers can see how Dami works with agents, understand the trade-offs, and judge results on evidence rather than branding.

## Context gathering

The public landing page promises better ways to build products. DDT is a way to demonstrate that in a small, useful, inspectable system. On 24 December 2026, we used a one-question-at-a-time grilling process to agree purpose, identity, approved knowledge, tools, context pinning, evaluation-first approach, candidate models, privacy, anonymous rate limits, free-credit constraint, release gates and content versioning. See [decision record](decision-record.md).

## Specify the outcome

Draft evidence: a visitor asks DDT to explain the active section. The section context stays pinned internally across ordinary follow-ups, even if the visitor scrolls; explicitly asking to explain the current section captures a new section. The visitor controls navigation; DDT represents Dami transparently, never impersonates him. The owner reviews the preview before release.

## Design the environment

Draft evidence: knowledge starts with the already public landing-page facts; stable source IDs prevent arbitrary navigation. One-call baseline without tools; public guide does not make model requests yet. Document why off-scope answers and unsupported claims are unacceptable and why anonymous access needs bounded costs.

## Measure, don't assume

Keep model constant while comparing harnesses, then freeze the harness while comparing models. If the comparative cases inform tuning or selection, reserve a separate, untouched final validation set. Include failed examples, actual counts, measured costs and p95 latency. See [evaluation protocol](evaluation.md). No quality or cost improvement is claimed before data exists.

**24 December 2026 — first live-run attempt.** The [isolated GitHub Actions run](https://github.com/oracleot/doduronbi.com/actions/runs/51689158101) passed all seven deterministic tests and the 20-case dry-run preparation. The free-credit preflight authenticated successfully against the Gateway credits endpoint, but its guard stopped execution because the available balance was zero and prior usage was nonzero. No canary or evaluation inference was submitted, so no model answer, latency, or model-quality score exists. The temporary $1 Gateway key budget was the provider's minimum; the evaluation retained a separate $0.20 local allowance. The temporary key was revoked and the repository secret removed after the run, and no paid credits were purchased. Production was unchanged. This is evidence of a working fail-closed cost boundary, not evidence that GPT-5.4 Nano passes or fails the quality gate. The next live run requires independently verified available free credits; do not weaken the guard or treat dry-run results as model performance.

**25 December 2026 — actual GPT-5.4 Nano baseline.** Dami personally added prepaid credit and approved a bounded $0.20 retry, with auto-reload disabled. The canary verified Gateway billing; the first case returned an answer but a separate billing-record lookup lagged. Rather than repeating the same inference, we carried the exact captured first answer and cost into a continuation, using the actual response's billing metadata and stopping on any missing/invalid receipt. All 20 frozen cases were completed across the two jobs. The semantic and structural rubric found 16/20 acceptable (80%), one malformed answer, and no observed critical violations among assessable answers. The release gate (90% and zero critical violations) failed. Measured p95 response latency was 2.315 seconds; actual billed suite cost was $0.00590025, plus $0.0000095 for the canary. The temporary key and repository secret were both removed. This is an example of the difference between a cheap model that responds and a system that's reliable enough to release. Read the [baseline evidence and scoring rationale](results/baseline-gpt-5.4-nano-2026-12-25.md). Next: compare the unchanged frozen set against a bounded, section-aware tool-using harness, then evaluate the shortlist under the winning harness. Reserve an untouched validation set before shipping a tuned design. Do not claim improvement yet.

## Craft the last mile

The owner challenged the initial static guide UI: the interaction should feel like a normal chat. The revised preview uses a compact identity header, a conversational transcript, starter questions, and a persistent composer. Known prompts use deterministic, labelled static responses until the model is connected; arbitrary questions transparently report that live AI is unavailable. Following the owner’s review, the visible context selector and preview-status row were removed. Context is captured on engagement, stays pinned for ordinary follow-ups, and is recaptured only when the visitor explicitly asks to explain the current section. Relevant source links remain part of the conversation. A small static-response disclosure stays below the composer until live inference is connected. No inference or transcript persistence is introduced. Verify desktop/mobile/reduced-motion behavior and failure states before the final owner review.

## Reader testing and publication

Use Anthropic's [doc-coauthoring workflow](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md): contextual decisions first; refine each section collaboratively against implementation evidence; then seek independent reader feedback without prior conversation context. Ask readers what was actually measured, what tools added, where boundaries are enforced, whether risks remain, and how they can reproduce the comparison. Revise ambiguities and check every claim. Do not publish without Dami's approval, and never include private client facts or raw visitor chats.
