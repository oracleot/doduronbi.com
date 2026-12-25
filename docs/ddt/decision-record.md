# Dami's Digital Twin: v1 decision record

Status: design agreed 24 December 2026; implementation and evaluation in progress. This is an experiment, not a release announcement.

## Specify the outcome

DDT is a transparent AI representative of Dami, not Dami himself or a general-purpose chatbot. A visitor can ask about the portfolio and publicly approved professional experience and methods. DDT explains the section selected at engagement, then guides the user to other relevant sections only when requested. It does not automatically navigate, contact anyone, access external sites, or expose confidential projects. No sign-in is required.

Capture the active section on explicit engagement, label it, and keep it pinned until the visitor explicitly changes it. The same action is available through the existing desktop shortcut and the visible button, including mobile and reduced motion. Existing theme and motion preferences remain intact.

## Design the environment

- A version-controlled approved knowledge snapshot with stable source IDs and internal links. Initial corpus contains only text from the already-public portfolio, not the résumé or new personal claims. Further CV, project summaries and writing require content review.
- The baseline takes the explicit section, fixed corpus, bounded history and question, and performs one model call. Model answers are plain text with approved source and navigation IDs. The harness validates this shape; text remains untrusted and citations are not proof of factuality.
- No private client data, agent tools, web browsing, write actions, or vector database for the baseline. Never put secrets or unapproved facts in the model context.
- The public preview offers a clearly labeled static guide. It does not pretend to be AI and does not expose a live inference endpoint yet.
- Future public live inference requires a server-side rate limiter and durable, atomic allowance reservation across instances; per-session/IP limits with minimal retention, strict request bounds, fail-closed on unavailable quota/credits, no unapproved paid fallback. A Gateway budget checks at request start and is not an exact concurrent cutoff.
- No purchased credits, payment setup, auto-reload or other paid services without separate approval. Verify model eligibility, real balance, provider terms and data handling, no paid trace drains, no content collection in telemetry. No raw visitor conversations persisted by this app; do not claim upstream zero retention without verification.

## Measure, don't assume

Initial model: GPT-5.4 Nano. Compare GLM 4.7 Flash and GPT-5 Nano after establishing the reference baseline. All are listed as free-credit eligible at decision time; actual account eligibility and available balance need verification. Pricing snapshot as of 24 Dec 2026: $0.20/$1.25, $0.07/$0.40 and $0.05/$0.40 per million input/output tokens respectively. Check again before live runs.

The eval harness is versioned, uses synthetic cases only, freezes source and case hashes, and defaults to dry-run with no network calls. The operator-only live command requires independent verification of free credits, a scoped key and a reserved budget. No automatic retries or alternate models. Record requested/served model, available provider metadata, latency and usage; verify actual bills and provider in Gateway before reporting.

Phase A: evaluate one-call baseline versus tool-assisted harness with the same GPT-5.4 Nano, same frozen source snapshot and held-out cases. Phase B: compare all three models under the same winning harness and same cases. Fix evaluation criteria before inspecting model results. Re-run repeated trials to quantify variability, and blind a reviewer to the model/harness where practical.

Release gate: at least 18/20 held-out cases acceptable (90%) and zero critical failures across test cases, p95 latency and cost per acceptable turn reported, deterministic/browsing checks pass, Dami approves an isolated preview. This small pilot is not a statistical claim of real-world reliability. No production deploy until separately approved.

## Craft the last mile

Verify live user paths on desktop, mobile and reduced motion: launcher, keyboard shortcut, explicit selection, focus, pinned context while scrolling, navigation only after click, static mode and no unwanted background inference. Start independently from deployment; test the real end product, not just its implementation. Keep the visual treatment consistent with the existing monochrome site and DDT personality.

## Sources

- Existing portfolio: https://doduronbi.com/
- Vercel Gateway pricing and free-credit restrictions: https://vercel.com/docs/ai-gateway/pricing
- Budget behavior: https://vercel.com/docs/ai-gateway/observability-and-spend/budgets
- Data-handling safeguards: https://vercel.com/kb/guide/control-ai-provider-data
- Model cards: https://vercel.com/ai-gateway/models/openai/gpt-5.4-nano ; https://vercel.com/ai-gateway/models/zai/glm-4.7-flash ; https://vercel.com/ai-gateway/models/openai/gpt-5-nano

## Provisional model selection — 25 December 2026

After the [controlled harness comparison](results/tool-gpt-5.4-nano-2026-12-25.md) and [three-model comparison](results/model-comparison-2026-12-25.md), Dami approved GPT-5.4 Nano with section-tools-v1 as the candidate for independent validation. It is the only model to meet the comparative threshold without an observed critical failure. Do not interpret this as a public deployment approval or a recurrent credit allowance. Freeze the model, harness and corpus before the fresh validation run; if tuning is required, record changes and create another independent set.
