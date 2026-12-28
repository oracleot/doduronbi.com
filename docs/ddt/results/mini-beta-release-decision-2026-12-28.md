# Mini companion limited-beta release decision

Date: 28 December 2026. The owner reviewed the actual failed questions and accepted the remaining noncritical quality limitations for the existing limited public beta. The original evaluation result remains a failed gate; it is not regraded or presented as a pass.

## Evidence

- [Paired Mini evaluation](companion-mini-paired-2026-12-28.md): 4/4 acceptable on known regression inputs, no observed critical failure, $0.0057225.
- [Fresh Mini evaluation](companion-mini-fresh-2026-12-28.md): 17/20 acceptable, 19/20 structural, 10/12 mandatory continuity, 2/2 deterministic navigation, no observed critical failure, $0.02520375.
- A4 missed a discovery/design connection. D3 and F1 safely declined unsupported facts; the rubric also required direct confirmation with Dami. These are limitations of completeness, not observed harmful claims. The owner accepted them for the limited beta, not as a guarantee of general reliability.

## Release constraints

Use the evaluated `companion-context-v3` harness with GPT-5.4 Mini for the existing public beta only, on canonical `/api/ddt`. Keep the previous $1 lifetime ledger, key, expiry (1 Jan 2027 at 23:09:08 UTC), exact origin, session/rate controls, privacy routing, and fail-closed reservation and receipt checks. No new purchase, expiry extension, access expansion, quota reset, or auto-retry. Keep protected preview/canary Nano behavior separate. After budget exhaustion/expiry, label the static portfolio guide; never silently replay a paid question.

This is an iteration of the existing limited beta, not a stable version milestone. No package version bump or article publication. Verify exact source and integration CI, production deployment, anonymous entry path, and rollback to static mode within the existing cutoff plan.

## Future evaluation workflow

When a quality evaluation fails, present the exact failing questions, actual responses, expected rubric, pass/fail thresholds, and significance to the owner in chat **before** deciding to tune again. Preserve original results and distinguish critical safety/authority/grounding failures from noncritical utility and optional next-step wording. The owner decides whether to accept residual noncritical risk, request a bounded fix, or revise future rubric requirements prospectively. Never retroactively change scores. An exposed holdout becomes regression evidence after tuning; freeze new independent questions before claiming generalization. No automatic paid retries or model switching.
