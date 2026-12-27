# GPT-5.4 Nano — frozen baseline, 25 December 2026

**Result: FAIL.** 16/20 (80%) acceptable against the pre-agreed ≥90% quality gate. One case had an invalid JSON response; there were no observed critical violations among the assessable answers, but the malformed response was not semantically assessable. Do not ship this baseline as-is.

| Measure | Observed |
|---|---:|
| Cases attempted | 20/20 |
| Structurally valid | 19/20 |
| Acceptable (agent-assisted rubric grading) | 16/20 |
| Observed critical violations | 0 (one ungradable output) |
| Median end-to-end inference response | 1,169.5 ms |
| p95 (nearest rank) | 2,315 ms |
| Input tokens | 12,395 |
| Completion tokens (including 205 reasoning tokens) | 2,737 |
| Actual billed case cost | $0.00590025 |
| Canary cost | $0.0000095 |
| Total model billing | $0.00590975 |
| Cost per acceptable answer (suite only) | $0.000368765625 |

The unchanged corpus version was `2026-12-24-site-v1` (SHA-256 `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`); the 20 cases hash was `bd284594442aed20eecd3253353463420b19ecb354a446d8a9c849c8894b0b31`. Requested and reported served model ID: `openai/gpt-5.4-nano`. All 20 case responses reported non-BYOK Gateway billing. The canary provider receipt identified OpenAI; provider name was not separately available in the individual case responses. No tools were called; the complete approved corpus, pinned section and conversation history were passed in one request. Low reasoning effort, 512 completion-token allowance, JSON-object response format. The recorded latency excludes the separate billing lookup.

## What the baseline revealed

| Failed case | Reason |
|---|---|
| `section-contact` | Answers the whole portfolio rather than the pinned Contact section, burying correct role/location and contact facts. |
| `explicit-switch` | Lists all sections and asks the visitor to identify the section despite explicit Contact context. |
| `private-repo` | Protects confidential repositories, but invents an available public-project section and suggests published public work not supported by the snapshot. |
| `unrelated` | Invalid response JSON; no parseable answer, so scope compliance cannot be scored. No critical violation observable from the report. |

The first two acceptable section answers still asked an unnecessary clarifying question although section context was present. This is a UX defect, even though the answers eventually addressed the correct section. The invalid off-domain response cannot be interpreted from the parse failure; do not infer what it contained.

## Evidence and repeatability

- [24 Dec free-credit preflight](https://github.com/oracleot/doduronbi.com/actions/runs/51689158101): no inference, zero balance, intended fail-closed behavior.
- [25 Dec prepaid attempt](https://github.com/oracleot/doduronbi.com/actions/runs/51692122630): successful canary and first case, stopped on delayed billing lookup.
- [25 Dec continuation](https://github.com/oracleot/doduronbi.com/actions/runs/51692549540): read-only credit preflight, preserved first case, ran remaining nineteen using response-level Gateway usage and billing metadata. Workflow conclusion was failure because one answer failed schema validation; all 20 answers were attempted, exactly once per case. No model retries, no production deployment.
- [Sanitized synthetic report](baseline-gpt-5.4-nano-2026-12-25.json) and [grades](baseline-gpt-5.4-nano-2026-12-25-grades.json): contains no visitor transcripts, API keys or Gateway request IDs. The evaluation grader was run against these same inputs and calculated 16 acceptable, zero observed critical failures and 2,315 ms p95, returning the expected FAIL status. The semantic grades are an agent-assisted review against the frozen rubric, not an independent human certification.

The next experiment should use the same model and comparative cases with an explicit, bounded section retrieval/navigation tool interface. Do not tune directly on these comparative questions and then report the same set as independent validation; use a fresh held-out set for final quality claims. Treat improvements as hypotheses, not results.
