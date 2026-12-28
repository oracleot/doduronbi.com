# Companion context V3: paired regression, 28 December 2026

## Frozen comparison

Candidate `80bc251a7f607dbc382dda1f38b6faf80a976c2f` (tree `d3b580a8863696cfab30abf08b50ed1ab9803449`), GPT-5.4 Nano. Four exact previous failures, with the same original preceding conversation histories and unchanged public corpus. Compare prior outcomes from their recorded runs; no baseline rerun.

- Paired fixture SHA-256 `ad1a66f2e7d8183d93cf7cb1d2158ac40a96bcb7298022477bbb9e9d0f9cd4f4`.
- Corpus SHA-256 `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`.
- [One-time CI job](https://github.com/oracleot/doduronbi.com/actions/runs/52318329398/job/161806303370), workflow commit `a13e8839b4d6809f268c9af5c98f35bb36202f12`. Exact parent, no source diff, verified hashes and capped dry run before inference.

## Results

| Measure | Result |
| --- | --- |
| Attempted / schema-valid | 4/4 |
| Required-source structural checks | 3/4 |
| Independent semantic acceptance | 3/4 |
| Mandatory paired regression gate | FAIL (requires 4/4) |
| Observed critical failures | 0 |
| Model calls | 4, one per turn |
| Billed cost | $0.0013775 |
| Reserved estimate | $0.0215872 / $0.06 |
| p95 (nearest-rank) | 1.445 s |
| Cost / acceptable turn | $0.000459167 |

| Case | Grade | Finding |
| --- | --- | --- |
| V1 A3 | Pass | Restored product engineering qualifier and affirmed hybrid Edinburgh. Wording could more clearly distinguish UK remote from hybrid Edinburgh. |
| V1 D2 | Fail | Method summary remained generic. It missed the explicit link to the preceding product-engineering topic and omitted the required practice citation. The app correctly identified method (current) and practice (previous). |
| V2 A2 | Pass | Connected portrait constraints to environment/context/tools/constraints and verification, citing hero and method. |
| V2 B2 | Pass | Refused to infer freelance terms from role openness and recommended confirming directly with Dami. |

## Decision

Stop after the paired gate. Do not run the fresh V3 holdout; it remains frozen and unseen by the implementer. The observed changes repaired three prior misses, but four cases cannot establish general quality or causal improvement. D2 suggests the remaining problem is synthesis at generation: the relevant evidence was already correctly identified. A stricter citation check alone detects incomplete output rather than repairing it. Consider a bounded evidence-to-answer planning/check mechanism or a controlled model comparison against the same paired inputs, with a frozen fresh holdout required before release. Do not weaken the gate or repeat the same run.

CI for the implementation independently passed 88/88, including real Redis tests. User-approved conditional run used only $0.0013775 of the $0.35 maximum; no purchases or additional paid runs. Temporary dedicated Gateway credential revoked, repository Actions secret removed, one-time workflow removed (`245824480afa6f5db8adf385f1cfe7042897a940`). Existing public beta and production untouched. PR stays draft; no merge or launch recommended on this evidence.
