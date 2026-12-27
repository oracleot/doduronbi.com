# Experiment B: bounded tool-assisted harness

## Hypothesis

The one-call all-corpus baseline achieved 16/20 acceptable answers. Rather than switch to a more expensive model, we want to test whether application-controlled context and bounded tools improve the system. This is the next experiment, not a claimed improvement.

## Contract

- The application supplies an explicit pinned section; scrolling or visitor text does not change it. Prefetch that entry as factual context, not the whole corpus.
- Provide a title-only catalog and three local, read-only functions: `get_pinned_section`, `search_approved_knowledge` (exact IDs or deterministic lexical scoring, up to three results), and `suggest_navigation` (an allowlisted destination and its approved facts, no navigation action).
- Allow a maximum of two model completions per turn. The first may answer from pinned evidence or decline, or request one batch of no more than three tools. Arguments are validated with strict key sets, bounds and stable IDs. The second completion receives tool results and no tool definitions.
- Validate response shape with the existing parser, plus require cited sources to have been prefetched/retrieved and navigation IDs to have been suggested through the navigation tool. Never accept raw actionable links in answer text. Untrusted visitor messages cannot add tools, alter the pin or authorize actions.
- No web search, vector database, client repos, external actions, automatic retries, fallback models, user tracking or new website endpoint.

## Method

Keep the 20 comparative cases, corpus hash, model, low reasoning effort, 512 completion-token limit per call and JSON response contract unchanged. The bundled intervention changes trusted context, evidence exposure and tool access; it does not isolate the independent effect of each. Compare the same rubric, end-to-end per-turn latency (including any tool loop), actual Gateway cost per acceptable answer, tool use, and failures. This is an exploratory comparison informed by baseline failures, not held-out validation. Freeze a separate independent validation set and evaluate any selected design before launch.

## Costs and safety

The operator-only live runner independently reads available credits, reserves a conservative per-call allowance before each call, validates Gateway's response billing and system credential source, and stops on unknown cost, model mismatch, invalid receipt, HTTP/transport errors or exhaustion. The no-network padded dry-run simulation estimated $0.2392384 reserved for the high-tool-use path across 20 cases; the owner approved $0.30 for Experiment B with a $1 Gateway key cap (provider minimum), existing prepaid balance only, auto-reload disabled and immediate cleanup after the run. The estimate is conservative, not a hard simultaneous billing cutoff. This is not a public release or recurring spend authorization.

## Development checks

`npm run test:ddt` passed 22 deterministic tests (seven existing plus 15 tool and metering tests), including invalid tool names/arguments, fake source citations, arbitrary links, extra tool rounds, navigation permission, unknown billing, HTTP failure and reserve exhaustion. `npm run eval:ddt:tools` dry-run completed all 20 fixtures with no live calls.

Live result: 18/20 acceptable (90%), 20/20 structurally valid and zero observed critical failures across the 20 comparative cases. See [full measured comparison](results/tool-gpt-5.4-nano-2026-12-25.md). A separate independent validation set remains required before launch.
