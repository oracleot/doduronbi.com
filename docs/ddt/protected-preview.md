# Protected DDT preview integration

The V3 model/harness and graded evidence are unchanged. This adds the real Next.js request path, UI and controls around it. The preview is not a public live launch.

## Three modes

- **Static:** production, any other branch or deployment without the selected Vercel branch environment. No inference; POST returns 404.
- **Mock:** the isolated `feat/ddt-baseline-evals` preview by default (or local development with explicit mock setting). The real chat transport, trusted section recapture, V3 local policy/navigation and approved source rendering run with a clearly labelled deterministic simulation in place of model calls. It never contacts Redis or AI Gateway. Arbitrary mock replies contain approved pinned facts and explicitly say this is a simulation, not a model's answer.
- **Live (not enabled):** requires the exact preview branch, explicit environment setting, exact HTTPS Vercel preview URL, a strong memory-only owner access code, scoped Gateway key, separate approved prepaid cap, existing dedicated Redis ledger, and verified credit attestation. Wrong/missing configuration fails closed; no automatic static or model fallback. Production cannot activate via these settings.

The UI exposes no context selector; explicit explanation captures the page, history stays bounded and pinned until explicit recapture. One request at a time, no automatic retry, failed responses are clearly shown, no raw conversation persisted by this app. Approved output IDs become plain links; neither the model nor the API moves the page. An app-owned notice clarifies visitor control whenever navigation is suggested. The evaluated model text itself is preserved; the notice is not added to model history.

## Spend and abuse controls

The protected server route checks deployment scope, exact origin, high-entropy access code with constant-time comparison, JSON body/content type and size (16 KiB, 1,000 question chars, six bounded history messages), the trusted Vercel IP header, and durable rate admission (12 global turns/minute, 4 per pseudonymous IP/minute). The IP is HMACed with the preview access secret and expires with the rate counter in 60 seconds. A global limit applies even if visitor identity changes. The access code stays only in browser memory; it goes in an Authorization header, never in a URL, transcript or local storage. No raw IP, prompt, response, secret or visitor transcript is written to the ledger or app logs. Platform/upstream access logs and retention must be reviewed separately. The preview requires Vercel Deployment Protection in addition to the app gate.

The dedicated Redis ledger (Upstash-compatible REST over HTTPS, one fixed hash-tagged key, no expiry) must already exist. Lua EVAL atomically models admission, reservation, and settlement across instances. Missing/malformed/halted ledger, inconsistent cap or storage failure authorizes no paid request. A paid call reserves conservative integer microdollars **before** sending to Gateway. The existing tested estimate and receipt checks are reused with fixed Nano, maximum 512 output tokens, 24 KiB serialized model payload limit, two completions maximum and no BYOK/alternate models. The credit preflight uses the existing verified prepaid balance policy. Each reservation consumes allowance permanently (no refund); store only anonymous aggregate reserved/billed microdollars and counts. A durable single in-flight ID serializes paid calls even across instances. Uncertain transport, mismatch or settlement failure leaves a sticky pending reservation; no further model call until manually reconciled. No automatic retries. The separate provider key's spend cap is defense in depth: provider budget checks happen before requests, not an exact concurrent cutoff. Conservative reservations bound application allowance; current prices, fees, provider credit and caps must be confirmed before activation. A provider price/receipt mismatch leaves the ledger locked.

The current preview policy requires an owner code, not anonymous live inference. A later public launch must introduce anonymous session limits, platform WAF/abuse protection, risk-reviewed retention and explicit go/no-go, rather than reuse this preview switch.

## Operator setup (live activation requires separate approval)

Use an already authorized dedicated Redis database or review the free-service terms and storage limits before provisioning anything. Do not create a commercial subscription, top up credits or enable auto-reload. Use a dedicated least-privileged Redis REST credential scoped to the ledger/preview keys if supported; keep the database separate from other apps, persistence/no eviction. Initialize exactly once through the approved Redis console, **only after confirming the key does not exist**, with an explicitly approved lifetime budget in integer micro-USD:

```text
EXISTS ddt:preview:{ddt-preview-v1}:ledger
HSET ddt:preview:{ddt-preview-v1}:ledger capMicros <approved_integer_microUSD> reservedMicros 0 verifiedBilledMicros 0 reservedCalls 0 verifiedCalls 0 pending "" pendingMicros 0 halted 0
```

**Console-specific check:** `HSTRLEN ddt:preview:{ddt-preview-v1}:ledger pending` must return `0` before enabling the preview; `HGETALL` can make a single space look like an empty value. The Upstash web CLI interpreted `""` as one space during the first hosted initialization. Use a Redis client that preserves the empty string, or an atomic initialization script that computes it in Redis. If a newly initialized ledger has this exact defect, verify all spend and call counters are still zero, the cap is correct, `pendingMicros=0`, and `halted=0`; then correct only the malformed whitespace field atomically. Never clear a genuine pending request or reset counters. A real pending lock needs receipt reconciliation.

Do not reset the ledger on deploy, on expiry, or when missing; fail closed. Never run HSET to zero an existing ledger. On pending, compare gateway requests/receipts, reconcile manually and preserve lifetime reservation totals; while reviewing set `halted=1`. Confirm recovery before allowing another paid call. Budget cap cannot exceed $1 in code; configured allowance must be the one approved by Dami.

Branch-scoped **Preview** variables only (no values in git, URL, build output or public environment variables):
- `DDT_PREVIEW_MODE=live`, `DDT_PREVIEW_ORIGIN=https://<exact-branch-preview>.vercel.app`
- `DDT_PREVIEW_ACCESS_TOKEN`: random base64url at least 32 chars, shared with owner via approved secure mechanism; don't paste into chat or localStorage
- `DDT_PREVIEW_GATEWAY_KEY`: newly scoped capped temporary key (not an old revoked evaluation key)
- `DDT_PREVIEW_REDIS_REST_URL`, `DDT_PREVIEW_REDIS_REST_TOKEN`: dedicated Upstash HTTPS endpoint and credential
- `DDT_PREVIEW_CAP_MICRO_USD`: same nonzero integer as initialized ledger, max 1,000,000
- `DDT_PREVIEW_CREDITS_VERIFIED=yes`: only after approved prepaid balance, current model pricing, no BYOK/surcharge and auto-reload settings are verified.

Verify Vercel deployment protection, correct branch/environment, secrets scoped to Preview only, secure access-code exchange, and route response without auth (401) before invoking any paid call. Use a separately approved budget and no raw user messages for the canary. Check receipt and ledger counters, test exhaustion, issue a stop switch, revoke temporary key after manual QA. Reconcile any ambiguous results. Do not expose real inference until Dami reviews the protected preview. A material model/harness change requires another fresh validation.

## Verification

`npm run test:ddt` includes mocked HTTP entry-point controls and client mapping. The additional CI Redis service test uses only a disposable local container (no external Redis credentials), checks concurrent reservations, pending lock, exhaustion and rate limits. Without the service this one integration test is skipped explicitly. Vercel build and real browser checks are independent evidence; don't equate green code checks with production readiness.

Sources: [Upstash REST](https://upstash.com/docs/redis/features/restapi), [Lua EVAL atomicity](https://upstash.com/blog/lua-scripting-on-upstash-redis-atomic-operations-over-http), [Vercel request headers](https://vercel.com/docs/headers/request-headers), [Gateway budgets](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets), [Gateway receipt metadata](https://vercel.com/docs/ai-gateway/observability-and-spend/response-metadata).

## Verified preview evidence, 25 December 2026

- Exact implementation `aa0dd469e2202b1106bf0ddf79dacf6341fa4f47`: [CI](https://github.com/oracleot/doduronbi.com/actions/runs/51777746639) 56/56 passed, zero skipped, including real local Redis atomic concurrency, pending lock and rate bounds. [Vercel build](https://vercel.com/damilola-oduronbis-projects/doduronbi-com/3pWnWFtCNvi3XVzqReA5pXzvc3ho) ready.
- [Protected preview](https://doduronbi-com-git-feat-ddt-b-1ba84e-damilola-oduronbis-projects.vercel.app) tested in signed-in Dia: desktop greeting, synthetic answer from Hero, typed navigation suggestion and an explicit user click into Writing, old transcript retained, explicit recapture to Writing, full-screen expansion, new chat reset. Pixel 10 emulated 412 × 924 viewport opened full-screen, hiding expand control, recapture returned correct Writing source. Browser console exposed only an unrelated content-blocked analytics script; no DDT failure observed. Reduced-motion was not independently reverified on this preview.
- No model calls or external quota requests in mock. No dedicated Redis integrated on project; team stores associated with existing projects are marked uninstalled. Provisioning a dedicated Free Upstash Redis and owner-only capped live canary requires explicit approval before real inference.
- Later GitHub settings check confirmed **no repository secrets**: both earlier inactive evaluation entries are gone; their Gateway keys had already been revoked.


## Hosted protected canary, 25 December 2026

Dami approved a dedicated Free Upstash Redis instance, an application lifetime cap of $0.10, and a temporary Gateway key capped at $1 with no budget refresh. No production deployment, paid upgrade, credit purchase, or auto-reload was authorized. At activation the prepaid balance was $9.95; auto-reload was disabled and no BYOK credentials were configured. Gateway listed both eligible GPT-5.4 Nano providers (OpenAI and Azure) at $0.20/M input and $1.25/M output.

- [Live preview deployment](https://vercel.com/damilola-oduronbis-projects/doduronbi-com/6hGXefCdP2GnUzS6B967ze699ufM) reused exact implementation `aa0dd469` on `feat/ddt-baseline-evals`. Vercel Authentication required sign-in; the branch alias was not a deployment-protection exception. All eight variables were manually scoped to that exact branch, not generic Preview or Production. The signed-in route reported `{"mode":"live"}`.
- The real interface rejected an incorrect access code. A correct-code navigation request initially failed closed, with all billing/reservation counters still zero. A read-only `HSTRLEN` identified the console's one-space initialization defect described above. A guarded correction touched only that field, after checking the exact cap and zero counters; the verified empty-field length was then zero. We explicitly retested navigation, which offered a Writing link and left the visitor in control, without a model completion.
- A fresh chat asked: **How does Dami approach AI-assisted software development?** The model described AI as a material rather than a substitute for taste, observable outcomes, environment design (context/tools/constraints), skills and baseline measurement for quality/cost/speed, and real-user-path verification. The UI rendered links to How I work, What I do, and Introduction.
- Gateway independently showed one successful request at 18:41:39 UTC, HTTP 200, `openai/gpt-5.4-nano`, OpenAI provider, AI Gateway billing, 812 input and 85 output tokens, duration 1.38s, display cost $0.0003. At the verified rates this totals $0.00026865; the application recorded 269 micro-USD after rounding up. The durable ledger recorded:

| Metric | Value |
| --- | ---: |
| Lifetime cap (micro-USD) | 100,000 |
| Reserved (micro-USD) | 4,716 |
| Verified billed (micro-USD) | 269 |
| Reserved / verified completions | 1 / 1 |
| Pending reservation | Empty |

This was an end-to-end hosted smoke test, not a new quality benchmark or proof of abuse resistance. The invalid-code behavior was observed through the UI; a separate unauthenticated HTTP status probe was not captured. Actual exhaustion and concurrency were verified offline with disposable Redis, not by spending the hosted cap.

### Shutdown

After the one paid completion, the ledger was halted and read back with unchanged counters and an empty pending field. The temporary Gateway key was revoked and confirmed absent from the active key list. The branch-only Gateway key, access code, credit attestation and live mode variables were removed. The dedicated Free Redis and its halted lifetime ledger remain intact; they must not be reset. The [mock redeployment](https://vercel.com/damilola-oduronbis-projects/doduronbi-com/Gi8wuVWGAESJ62xdfeSeC3NdSZrs) was Ready, the branch API returned `{"mode":"mock"}`, and the production `/api/ddt` route still returned 404. Previously completed deployments may retain old variable snapshots; the halted ledger and revoked key block paid inference even there. No production change or ongoing model access. A subsequent live pilot requires a fresh owner-approved configuration and a decision about how to preserve the existing lifetime budget.
