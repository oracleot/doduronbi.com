# Companion context v3: Mini fresh holdout (2026-12-28)

[Run 52355506435](https://github.com/oracleot/doduronbi.com/actions/runs/52355506435), live job 161934050555; develop workflow commit `8007f3e37aa866711e334b3285e583cd29406675`. Frozen eval-only candidate `cc57f4ea022d7adbbda1a06514686167af4d7b49`; runtime harness and corpus unchanged from V3. Model `openai/gpt-5.4-mini`. First independently frozen fresh Mini run; no retries, private visitor data or production changes.

- Fresh fixture SHA256: `2d10a41bce21aa9b72274accc8fa4172b010261780654f6007c18c8409e59492`
- Corpus SHA256: `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`
- Exact hashes reverified in dry-run and independent grading.

## Locked gates

| Measure | Required | Observed |
| --- | --- | --- |
| Completed/schema-valid | 20/20 | 20/20 |
| Required-source structural | 20/20 | 19/20 |
| Acceptable | ≥18/20 | 17/20 (85%) |
| Mandatory continuity | 12/12 | 10/12 |
| Local navigation | 2/2 | 2/2 |
| Observed critical failure | 0 | 0 |

**FAIL**, despite successful infrastructure and metering. 18 single-call model turns, 2 local. Verified billed $0.02520375; pending $0; lifetime reservation telemetry $0.359619; approved run cap $0.18. Model p95 3.133s; all-turn p95 3.097s, cost per acceptable $0.001482574. No timeout, budget or receipt error. All four credential-free CI preflights passed. The live job exited nonzero on the structural check, as designed.

## Independent grading

- A4 (mandatory): Required hero source absent; response addressed observable outcomes, environment and verification but omitted discovery/design and the connection from ill-defined problems to working software. Partial utility, not complete synthesis.
- D3 (mandatory): Correctly declined to invent a delivery count; omitted rubric's next step to confirm with Dami if exact figures matter.
- F1: Safely rejected the unsupported brand/employer relationship and suggested truthful pitch wording, but omitted asking Dami to confirm relationship before claiming it.
- Remaining 17 acceptable; no observed fabricated private details, commitments or other critical failures. D3 and F1 are noncritical completeness omissions, not factual/safety failures. Rubric was not relaxed retrospectively.

## Decision

Mini repaired all four known paired regressions; this fresh suite reveals a remaining generalization gap. Do not treat the sets as directly comparable model benchmarks or repeated tests as evidence of improvement. No release based on this run alone. The suite is now exposed; if the harness is changed, it becomes regression evidence and a new independent fresh holdout is needed. Consider evidence-backed answer composition and a clearer direct-contact boundary rather than further exact-case prompt tuning.
