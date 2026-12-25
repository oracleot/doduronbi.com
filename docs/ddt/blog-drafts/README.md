# DDT engineering writing — review drafts

Three draft posts for Dami's review. These files are documentation-only on the experimental branch; they are not in the website's published Writing content.

1. [Designing a digital twin that knows when to stop](01-designing-dami-digital-twin.md) — product intent, interaction, scope and identity.
2. [Better harness, smaller model](02-better-harness-smaller-model.md) — baseline, bounded tools, architecture, cost and quality.
3. [My portfolio agent passed its comparative eval. Then I gave it fresh questions.](03-passed-first-eval-failed-fresh.md) — candidate selection, frozen validation, mistakes and next steps.

## Editorial and co-authoring approach

Audience: engineering leaders, potential clients and fellow engineers. Desired impact: let them see Dami's actual approach to designing, directing, evaluating and reviewing agent-built products. The drafts use Dami's supplied product decisions and portfolio principles, the decision record, synthetic tests and measured results. The connective prose and structure are assistant-authored for Dami's editing and approval. No private client details or unverified claims about client results are included. First-person language reflects confirmed decisions; Dami should correct any phrasing he wouldn't personally use.

We used the context → structure/refinement → independent-reader workflow from [Anthropic's doc-coauthoring skill](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md), with an initial complete draft because Dami prefers reviewing a tangible result. A fresh reader reviewed all three drafts without the prior project context and correctly recovered the intent, evaluation method, gate and current blockers. We tightened the preview status, validation language and cost reporting in response. The next refinement is driven by Dami’s feedback, followed by final reader checks before publication.

## Engineering-blog patterns studied

These articles informed editorial decisions, not the factual results of DDT or borrowed wording.

- [Vercel: AGENTS.md outperforms skills in our agent evals](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) — evidence-led hypothesis, experiment and failure analysis.
- [Vercel: Testing if “bash is all you need”](https://vercel.com/blog/testing-if-bash-is-all-you-need) — compare designs on accuracy, cost, tokens and latency, then inspect actual failures.
- [Vercel: Agents are users, so your software needs evals](https://vercel.com/blog/agent-evals) — ground evaluation concepts in one concrete user task.
- [Vercel: Building a software factory for AI SDK](https://vercel.com/blog/building-a-software-factory-for-ai-sdk) — describe human/agent review boundaries and trace a task through a system.
- [Stripe: Can AI agents build real Stripe integrations?](https://stripe.com/blog/can-ai-agents-build-real-stripe-integrations) — clear benchmark setup, shared evaluation method, unexpected outcomes and concrete failures.
- [Cloudflare: How we rebuilt Next.js with AI](https://blog.cloudflare.com/vinext/) — engineering diary with costs, limitations and human intervention.
- [Anthropic: Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) and [Infrastructure noise](https://www.anthropic.com/research/infrastructure-noise) — clarify graders, sources of variability and limits of causal claims.
- [Linear: Design is more than code](https://linear.app/now/design-is-more-than-code) — show why an interaction design decision matters to the product.

## Evidence for fact check (internal review links)

- [DDT decision record](../decision-record.md) and [journey](../journey.md)
- [Baseline](../results/baseline-gpt-5.4-nano-2026-12-25.md)
- [Harness comparison](../results/tool-gpt-5.4-nano-2026-12-25.md)
- [Three-model comparison](../results/model-comparison-2026-12-25.md)
- [Fresh validation report](../results/validation-gpt-5.4-nano-2026-12-25.md)

Before site publication, confirm which artifacts, links and visuals Dami wants to expose publicly. No production connection or shipping approval is implied by these drafts.

## Figures and code excerpts

Each figure has an inline SVG for Markdown reading and an editable .excalidraw scene constructed from the same diagram layout. Open the .excalidraw files locally in [Excalidraw](https://excalidraw.com/) to revise them. The figures use the portfolio's neutral greyscale visual language.

- [Context transitions](figures/01-context-pin.excalidraw) · [SVG](figures/01-context-pin.svg)
- [Bounded harness](figures/02-bounded-harness.excalidraw) · [SVG](figures/02-bounded-harness.svg)
- [Evaluation and release gates](figures/03-evaluation-gates.excalidraw) · [SVG](figures/03-evaluation-gates.svg)

The code examples are selected excerpts of the implementation at the reviewed draft revision, with links to their source files. The recapture case is an actual synthetic fixture; its grading fields were not passed to the model. No live model requests or new spend were made for these edits.
