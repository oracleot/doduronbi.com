# Building DDT: make the portfolio's methods observable

Working co-authoring scaffold, not a published article. Audience: engineering leaders, potential clients and fellow engineers. Desired impact: readers can see how Dami works with agents, understand the trade-offs, and judge results on evidence rather than branding.

## Context gathering

The public landing page promises better ways to build products. DDT is a way to demonstrate that in a small, useful, inspectable system. On 24 December 2026, we used a one-question-at-a-time grilling process to agree purpose, identity, approved knowledge, tools, context pinning, evaluation-first approach, candidate models, privacy, anonymous rate limits, free-credit constraint, release gates and content versioning. See [decision record](decision-record.md).

## Specify the outcome

Draft evidence: a visitor asks DDT to explain the active section. The section context stays pinned internally across ordinary follow-ups, even if the visitor scrolls. An explicit request to explain the current section recaptures the visible section. The visitor controls navigation; DDT represents Dami transparently, never impersonates him. The owner reviews the preview before release.

## Design the environment

Draft evidence: knowledge starts with the already public landing-page facts; stable source IDs prevent arbitrary navigation. One-call baseline without tools; public guide does not make model requests yet. Document why off-scope answers and unsupported claims are unacceptable and why anonymous access needs bounded costs.

## Measure, don't assume

[To refine after collecting real baseline results.] Keep model constant while comparing harnesses, then freeze harness while comparing models. Include failed examples, actual counts, measured costs and p95 latency. See [evaluation protocol](evaluation.md). The 20 existing scenarios are a frozen shared benchmark, not an untouched final validation set once used to select or tune the harness. Freeze a separate untouched set before final validation. No quality or cost improvement is claimed before data exists.

## Craft the last mile

The owner challenged the initial static guide UI: the interaction should feel like a normal chat. The revised preview uses a compact identity header, a conversational transcript, starter questions, and a persistent composer. Known prompts use deterministic, labelled static responses until the model is connected; arbitrary questions transparently report that live AI is unavailable. Following the owner’s review, the visible context selector and preview-status row were removed. Context is captured on engagement, stays pinned for ordinary follow-ups, and is recaptured only when the visitor explicitly asks to explain the current section. Relevant source links remain part of the conversation. A small static-response disclosure stays below the composer until live inference is connected. No inference or transcript persistence is introduced. Verify desktop/mobile/reduced-motion behavior and failure states before the final owner review.

## Reader testing and publication

Use Anthropic's [doc-coauthoring workflow](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md): contextual decisions first; refine each section collaboratively against implementation evidence; then seek independent reader feedback without prior conversation context. Ask readers what was actually measured, what tools added, where boundaries are enforced, whether risks remain, and how they can reproduce the comparison. Revise ambiguities and check every claim. Do not publish without Dami's approval, and never include private client facts or raw visitor chats.
