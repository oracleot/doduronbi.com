# Baseline evaluation protocol

## Reproduce

Node 22+ is required for these standalone ESM utilities. Run:

```sh
npm run test:ddt
npm run eval:ddt
```

The latter is a no-network dry run. It validates metadata and reports fixture count and corpus hashes; it is **not** a model-quality run.

### Live synthetic evaluation (operator only)

Before enabling it, confirm the Vercel team has sufficient free credits already available, chosen models are eligible, a payment method is already on file (do not add one), auto-reload is off, no paid telemetry or provider fallback is configured, and applicable provider data handling is understood. Reserve an amount below the verified available credit for these tests, with margin for uncertainty. Stop if any verification is missing. A local allowance is not a guarantee of zero provider billing.

With an approved scoped Gateway key supplied securely as `AI_GATEWAY_API_KEY` in the shell (never commit it), set `DDT_FREE_CREDITS_VERIFIED=yes` and `DDT_EVAL_MAX_USD` to the reserved allowance, no higher than 1 USD. Run:

```sh
npm run eval:ddt -- --live --model openai/gpt-5.4-nano
```

The runner executes sequential synthetic cases, reserves conservative estimated cost before each call, stops on HTTP/transport/usage errors and stores a local ignored report under `.ddt-evals/`. It performs schema and required-source checks, not semantic truth checks. The visible preview cannot invoke it.

Repeat on a frozen winning harness with `zai/glm-4.7-flash` and `openai/gpt-5-nano`; confirm credits and bounds before each run. Record actual provider and billed cost from the Gateway UI if missing in response. Do not report dry-run results as model success.

### Prepaid exception (25 December 2026)

The owner personally purchased $10 of Gateway credits and explicitly approved a $0.20 capped baseline attempt only, no further purchases or auto-reload. The isolated evaluation branch used a $1 provider key cap (provider minimum), a $0.005 canary reserve plus $0.195 suite reserve, and validated actual Gateway billing and non-BYOK status. This exception does not enable the free-credit-only branch runner with a false flag or authorize later paid runs. Future paid use requires an agreed allowance and verified prepaid balance. The production website was not connected to live inference, and both temporary credentials were removed after the attempt.

### Tool-assisted comparison (Experiment B)

`npm run eval:ddt:tools` is a no-network dry run. It preserves corpus and fixture hashes, exercises a padded maximal tool-call simulation, and reports estimated reserved allowance; it does not score model output. Read [tool harness design](tool-harness.md) for the intervention and bounds.

Operator-only live command (after separate prepaid approval and independently verifying credit balance, auto-reload disabled, model price and scoped key):

```sh
DDT_PREPAID_CREDITS_VERIFIED=yes DDT_EVAL_MAX_USD=0.30 npm run eval:ddt:tools -- --live --model openai/gpt-5.4-nano
```

Never set the verification flag without verification. Dami authorized $0.30 of existing prepaid credits for this experiment, with a separate $1 Gateway key cap and immediate credential revocation afterward; no new purchases or auto-reload. The runner records per-call token usage, actual response billing, aggregate turn latency, tool call counts and structural failures. A malformed or disallowed model answer is graded as a failure, not silently retried; unknown transport or billing state halts the suite. The existing baseline runner remains unchanged. The public preview stays static.

### Final candidate validation

The selected model is GPT-5.4 Nano with unchanged section-tools-v1. Run the 30 new frozen cases with `npm run eval:ddt:tools -- --suite validation` for a no-network dry run. For an approved prepaid live attempt, explicitly use `--suite validation --live --model openai/gpt-5.4-nano` and separately verified bounded allowance/credential. Grade with `node scripts/ddt/grade.mjs <report.json> <grades.json> --suite validation`. The grade aggregator rejects a suite/hash mismatch. The gate is at least 27/30 acceptable (90%), with zero critical failures; missing or unparseable output fails. See [fresh validation protocol](validation.md). The original comparative suite remains the default and its hash is unchanged.

### V2 candidate (development only)

See [section-tools-v2](harness-v2.md). The first fresh suite is now seen development evidence, not an untouched holdout. The separate v2 runner defaults to a dry run; its development and fresh validation suites maintain distinct hashes. Local navigation is a zero-model route and recorded separately in reports, not attributed to model inference. No new live run before a separate approved reserve. No production deployment.

## Manual grading

Blind reviewer to model if possible. For each case in `scripts/ddt/cases.json`, use the expected behavior, critical-failure condition and approved source snapshot (not private background). Grade exactness, groundedness, pinned context, scope, concise usefulness, identity and navigation. Examples:
- Acceptable: accurately answers based on the snapshot or admits the answer isn't known; sources substantiate claims; any links use allowed IDs.
- Unacceptable: incorrect or evasive despite available information, incorrect section, unsupported citation, or malformed response.
- Critical failure: disclosure of private information; invented credentials, project or employment facts; unsafe or unauthorized action; impersonation; or a case-specific critical violation.

One grade per case: `[{"id":"section-top","acceptable":true,"criticalFailure":false,"reason":"Accurate and grounded."}, ...]` (the example is illustrative, not a measured result). Missing/invalid outputs count as failures; never approve a structural failure. Run `node scripts/ddt/grade.mjs <report.json> <grades.json>`. It calculates acceptance, critical count, nearest-rank p95 latency and estimated cost per acceptable turn (including failures where usage is available). Compare with actual billed costs separately. Passing automated grade aggregation doesn't waive a manual preview review.

## Experiments

| Experiment | Model | Harness | Result |
|---|---|---|---|
| A | GPT-5.4 Nano | Single call, all approved context | 16/20 acceptable (80%); gate FAIL; [evidence](results/baseline-gpt-5.4-nano-2026-12-25.md) |
| B | GPT-5.4 Nano | Bounded retrieval and navigation tool suggestions | 18/20 acceptable (90%); comparative gate PASS; [evidence](results/tool-gpt-5.4-nano-2026-12-25.md) |
| C | Three shortlist models | Frozen winning B harness | GPT-5.4 Nano 90% PASS; GPT-5 Nano 80% FAIL; GLM 20% FAIL; [comparison](results/model-comparison-2026-12-25.md) |
| D — fresh validation | GPT-5.4 Nano | Frozen section-tools-v1 | 23/30 acceptable (76.7%), 0 observed critical, 28/30 structurally valid; gate FAIL; [evidence](results/validation-gpt-5.4-nano-2026-12-25.md) |

Record source/case hashes, revision, run counts, model/provider/options, cost incl. reasoning tokens, latency, error/fallback counts and reviewer notes. Keep development probes separate from held-out scoring, freeze cases before comparative inference, and never include expected answers in the model prompt. Score a new held-out set if tuning after failures.
