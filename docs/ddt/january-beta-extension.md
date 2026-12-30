# January beta extension

30 December 2026: owner requested the public beta through January, with a £3
total budget. The application uses a conservative **$3 cumulative inference
cap**, including every prior canary and public receipt, not an additional $3.
No credits purchase, auto-reload, reset, model change, new evaluation or
expansion of access is part of this change.

The only new valid window is the original start (1798240148), end
1801440000 (1 February 2027 00:00 UTC, exclusive) and cap 3000000
micro-USD. Canary/preview retain the original seven-day/$1 policy.
Both application configuration and atomic Redis scripts enforce the bounds.
The same ledger and rate-limit keys are retained.

## Operator sequence (not performed by this PR)

1. Obtain explicit approval of the isolated release. Check the exact current
   production revision and current prepaid credits, dedicated key expiry,
   aggregate ledger and Gateway spend; no raw transcripts. Stop on unknown
   receipts, mismatched dimensions, halted ledger or insufficient existing
   credits. Do not change another key or an unrelated deployment.
2. Deploy this code with the original settings first. It still accepts only
   the original tuple or the exact approved extension, not arbitrary budgets.
   Do not promote a preview or merge unrelated develop work.
3. Prepare a dedicated replacement production key, with lifetime cap at most
   the remaining cumulative allowance (and conservative accounting for any
   overlapping old key usage) and expiry no earlier than the new cutoff.
   Existing keys cannot be assumed to have editable expiry. No top-ups.
   Store the secret only in the existing production-scoped Gateway variable.
4. Stage production-only end and cap settings, retaining the original start
   and all other configuration. Review the new exact values before deployment.
   Execute the reviewed `BETA_EXTEND` Lua script from beta-quota.mjs once:
   one key, the existing `BETA_LEDGER`, and arguments
   `1000000 1798240148 1798844948`. Only an original, nonexpiring, settled,
   unhalted ledger can migrate. Do not clear pending receipts to make it pass.
   If an old request races it, the atomic script refuses or the old request
   fails closed on mismatched settings. Preserve every counter and the rate keys.
5. Verify readback of cap, start, end, billed, reserved, pending, call counts and
   halt. Deploy the same approved revision with the new settings; no other
   change. Verify public GET returns beta with the exact new end date; verify
   deployment, provider key scope/budget and ledger aggregate. Revoke the
   retired temporary key once the new deployment is verified. A GET alone does
   not prove live inference; do not report a paid smoke test unless authorized
   and actually performed. No extra test spend is necessary to verify config.
6. Replace the old cleanup schedule only after verifying extension activation,
   updating it to the actual replacement key and new cutoff. Preserve the old
   fallback deadline until then. Review the final budget at the new cutoff.

If cutover fails, leave the meter fail-closed; never reset spend or create a
parallel ledger. The existing beta's expiry remains the default fallback until
the extension is verified. Keep the portfolio release approval separate.
