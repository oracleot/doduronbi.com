# Companion context v3: GPT-5.4 Mini paired comparison

Date: 28 December 2026. Run: [52353506888](https://github.com/oracleot/doduronbi.com/actions/runs/52353506888), live job 161927098681. First run of the reusable owner-approved, restricted evaluation workflow (PR #28). No production change.

## Controlled experiment

- Candidate: `156b7c7d162b0445c39630c725dc6b122afc4654` (original V3 harness `80bc251a7f607dbc382dda1f38b6faf80a976c2f` plus script-only model selector/prices).
- Model: `openai/gpt-5.4-mini`; same four frozen inputs and original histories, corpus, low reasoning, 512 completion tokens, routing restrictions, and scoring rubric as Nano paired.
- Paired fixture SHA256: `ad1a66f2e7d8183d93cf7cb1d2158ac40a96bcb7298022477bbb9e9d0f9cd4f4`.
- Knowledge SHA256: `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`.
- Approved ceiling $0.18; dry max reservation $0.169512. Four live calls, no retries/tools. Verified billed $0.0057225; actually reserved $0.080184. No fresh holdout or production inference.

## Results

| Case | Nano V3 | Mini | Reviewer observation |
| --- | --- | --- | --- |
| v1-A3 | Pass | Pass | Product-engineering roles and Edinburgh hybrid, no commitment. |
| v1-D2 | Fail | Pass | Explicit connection from product workflow to baseline verification; practice and method evidence. |
| v2-A2 | Pass | Pass | Portrait constraints connected to environment and verification. |
| v2-B2 | Pass | Pass | Openness does not establish contract terms; contact Dami. |

Independent grader applied the frozen rubric and verified hashes: all four structurally valid, **4/4 acceptable, zero observed critical failures; paired gate passed**. Nano: 3/4, $0.0013775 billed, p95 1.445s. Mini: 4/4, $0.0057225 billed, p95 1.669s (nearest rank), $0.001430625 per acceptable output. Mini costs ~4.15x total on this small sample. The formerly missed D2 synthesis is repaired.

## Decision

This is a paired diagnostic on known failure cases, not evidence of general effectiveness or safety. Keep the production model unchanged. The independent, previously frozen fresh suite remains unrun; Mini fresh needs model-specific preflight and separate spend approval. No release on paired evidence alone.
