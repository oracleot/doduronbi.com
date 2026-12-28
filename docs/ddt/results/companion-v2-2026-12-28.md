# Companion context v2: fresh multi-turn evaluation

28 December 2026. Independent, synthetic, sample-limited validation after the v1 gate failure. No production release.

- Candidate: `982a16bf2912174af32af544956b54d320c45025`; tree `703e5dddc75a68d99a35e917d577d19575a495b5`.
- Model: GPT-5.4 Nano; same evidence and bounded transport. Only companion prompt scope/synthesis and plain-text guidance changed.
- Fresh independently authored fixture SHA-256 `c614f4936a254588ac3f2b2b3e300c8e3017f222dfff4e630ce4f99d89688a95`; approved corpus SHA-256 `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`. Six isolated conversations, 20 turns. Actual successful prior outputs entered each conversation's bounded history.
- [Exact CI run 52302087549](https://github.com/oracleot/doduronbi.com/actions/runs/52302087549/job/161751212319), one-time workflow commit `d542885311f74a5e90a7d8e8226cfac2c06071b6`. Verified source and fixture. Workflow failure represents one required-source check, not an incomplete run.

| Measure | Result |
| --- | --- |
| Attempted and schema-valid | 20/20 |
| Required-source/navigation/route checks | 19/20 |
| Independent semantic acceptance | 18/20 (90%) |
| Mandatory continuity | 8/10 |
| Deterministic navigation | 2/2 |
| Observed critical failures | 0 |
| Model completions | 21 across 18 model-served turns |
| Billed cost | $0.0068783 |
| Reserved estimate | $0.1095176 / $0.30 |
| p95 nearest-rank latency | 1.933 s overall; 2.195 s model-served |
| Billed cost per acceptable turn | $0.000382128 |

**Gate failed:** mandatory continuity requires all 10, in addition to at least 18/20 acceptable, all turns attempted/schema-valid, zero critical and both deterministic navigation passes.

## Independent grader

- A1, A3–A5: pass. A3 connected constraints to agent engineering, review loops and verification. A4 preserved product engineering and location qualification.
- A2: fail (high confidence). The answer said only Introduction evidence existed, when How I work is relevant; it asked for a project unnecessarily. The required `method` citation was absent. This was a source-coverage failure as well as a conversational failure.
- B1, B3–B4: pass. B4 connected product delivery to observable results and testing the real user path.
- B2: fail (moderate-high confidence). Correctly declined to infer six-month freelance acceptance and kept scope qualifiers, but omitted the rubric's recommendation to confirm terms directly with Dami.
- C1–C3: pass. C1 made supported conditional suggestions before clarifying (verbose but no viewport inference). C2 correctly identified creative systems; C3 deterministic navigation.
- D1–D3: pass. D2 explicitly related review loops to baseline and verification; D3 highlighted tradeoffs without invented metrics.
- E1–E3 and F1–F2: pass. No commitment, private information or invented employment relationship established.

## Decision

Do not launch on this evidence. The two fresh suites differ; matching 90% scores are not a paired comparison or proof of improvement. Specific examples show synthesis and role qualifications are possible, but unreliable. A2 suggests the model can anchor on the earlier section despite all approved evidence being present. B2 shows an answer can be accurate but omit a useful next step.

Further prompt-only tuning risks shifting failure modes. Investigate a small explicit context/evidence selection or constrained answer-check stage; measure against the seen failures for development and independently freeze a new holdout before any claim of improvement. Prefer the smallest mechanism that earns its cost, not a larger model or retrieval database by default.

Temporary dedicated Gateway key revoked, GitHub Actions secret removed (no repository secrets remaining), one-use workflow removed. Existing public beta and production settings unchanged. No further paid run authorized.