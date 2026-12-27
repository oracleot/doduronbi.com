# section-tools-v2 — post-validation development candidate

The first held-out validation failed (23/30, 76.7%, no observed critical violations). Those cases are now **development** evidence. The original branch artifacts are unchanged, including the model, corpus, v1 harness, metrics and grading tools. V2 is an isolated candidate in this draft PR, not a public endpoint.

## Changes justified by evidence

| Observed v1 failure | v2 intervention | Remaining uncertainty |
|---|---|---|
| Explicit recapture followed stale Contact history rather than the new Practice pin | An app-owned `engagement` enum distinguishes explain/recapture from ordinary chat. The former discards old conversation turns and requires a citation to the newly pinned evidence; the latter retains bounded history. | The model could still decline or select unsupported facts. Rejection is not a good answer. |
| Outcome-verification navigation recommended the wrong section | A deliberately conservative local route classifier uses explicit navigation intent and unique public section concepts. It returns a visitor-controlled approved destination and evidence without a model call. Ambiguous, URL-containing, negated, mixed-action or boundary-heavy requests defer to the existing model path and bounded tools. | Classifier coverage and semantic quality need live and UI review; routing isn't general natural-language understanding. |
| Some answers omitted relevant verified context or explicit boundary guidance | A revised concise system contract requests complete relevant facts, evidence/verification for process questions, and explicit identity, non-authority and visitor-controlled navigation for boundary interactions. | Prompt changes are hypotheses, not deterministic semantic enforcement. |

The existing v1 run loop is reused through a transport wrapper; its tool limits, shape, approved-source and navigation validation, model configuration and metered transport remain unchanged. The same 512-token completion cap and low reasoning effort are used. Only the newly introduced local navigation branch avoids inference; it records zero calls and zero billing, no served model, and a distinct route label. No tools beyond the existing read-only local portfolio functions are exposed. No real user chats, private client data, new credentials or public inference are used by this implementation.

## Frozen suites and checks

- Development regression: ten previously seen cases (seven v1 misses plus three successes) with explicit app event metadata. Their original prompts and rubric remain unchanged, including a simulated app recapture for the known recapture case.
- New validation: 30 new synthetic prompts, frozen before any live inference. Different wording and composition from the old 20 and 30 case suites; not an independent human-authored dataset. Grading fields are stripped from the model input.
- Corpus SHA-256: `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f` (same original bytes).
- Candidate module SHA-256: `6a95dfc45d7833f6906a06453c7d1c75a755d227b08f74cf7fca2284c072cc3c`.
- Runner SHA-256: `7583f1a3ef5d5a30cee36f8a6e654e8eff9bbae97c59f70f301ffa3e156f5b30`.
- Parsed development fixture SHA-256: `6321c6dba8b9f4cb5dc6c52ba43b4909905b125aaa96ca36f9048d539f625a3d`.
- Parsed validation-v2 fixture SHA-256: `c630143c205741992d9eb37c2d7648715e1c923f7cc6c172986361cc5beffdf1` (JSON.stringify).
- `npm run test:ddt`: **32/32 offline checks passed**, including old suites unchanged, explicit engagement, stale-history filtering, conservative route identification, zero-call path, unchanged tools, schema checks, v2 fixture isolation, and grader receipt/hash checks.

Dry runs used simulated maximum tool paths and no network/model calls:

| Suite | Cases | Local, zero-model navigation | Mock completions | Padded reserve |
|---|---:|---:|---:|---:|
| development-v2 | 10 | 2 | 16 | $0.096716 |
| validation-v2 | 30 | 4 | 52 | $0.3137912 |

These counts show deterministic routing and metering behavior only. They do **not** show improved model quality, real latency or live cost.

```sh
npm run test:ddt
npm run eval:ddt:v2 -- --suite development-v2
npm run eval:ddt:v2 -- --suite validation-v2
```

## Live evaluation decision

Do not run inference without distinct owner approval, verified available prepaid balance, auto-reload disabled, temporary $1-capped key and scoped isolated Actions secret removed after the run(s). Proposed development cap $0.11; grade all 10 cases. Only if at least 9/10 acceptable and no observed critical violations, unchanged candidate may proceed to the 30-case validation under a separately bounded $0.33 reserve with owner authorization. Otherwise stop with the development result; preserve the unread model validation set. No blind retry or provider-filter workaround. Actual use must be counted separately from conservative reserves.

Validation-v2 requires at least 27/30 acceptable, all attempted and zero observed critical violations; report local-navigation and model-turn breakdown, actual receipt costs and p95 measured end-to-end. Grade via `node scripts/ddt/grade-v2.mjs <report.json> <grades.json> --suite validation-v2`. Passing development is not release evidence. The v2 runner and grader reject mismatched suite/hash/model; deterministic route data is reported separately. Tuning after fresh results invalidates this set as independent validation.

The public preview is static, and this candidate has not been wired to the frontend. Durable atomic server budget, strict anonymous abuse/rate limits, real browser verification and Dami's manual preview approval remain release blockers.


## Live outcome

[Regression and fresh validation results](results/v2-2026-12-25.md): 9/10 development (pass), 25/30 fresh (fail), zero observed critical failures, six deterministic navigation turns and $0.01351945 combined exact billed. No release or further inference authorized. See evidence for credential cleanup and remaining misses.
