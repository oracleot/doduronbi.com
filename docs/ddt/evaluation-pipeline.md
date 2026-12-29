# Reusable DDT evaluations

This workflow runs versioned synthetic DDT questions against an immutable candidate. It does not change the website's model or deployment. First review this PR and merge the workflow to the default branch; GitHub's manual workflow dispatch uses the default branch definition.

## One-time setup

After review, the owner creates a dedicated AI Gateway key with a lifetime spending limit, no automatic refresh and a bounded expiry. Do not use the beta/production key. Configure the GitHub Actions environment `ddt-evaluation`, restrict deployment branches to the reviewed `develop` branch only, and save the key solely as that environment's `DDT_EVALUATION_GATEWAY_KEY` secret. Protect changes to the trusted workflow and its runner with review. Do not use a repository-wide secret. The key is not needed for preflight. Do not turn the paid job on until this setup is reviewed.

## Run

In GitHub Actions, choose **DDT evaluation**, use `develop`, and select the model, suite, and explicitly approved cap. The default is dry only. Only the owner can approve the required environment deployment; the protected environment permits develop only and forbids admin bypass. Live requires choosing the live checkbox, and the workflow accepts only the authenticated repository owner on the trusted branch. Existing credits only; no auto-reload, no automatic paid retries. One job at a time. Monitor actual key spend and revoke/rotate when the lifetime budget or expiration is reached.

| Model | Suite | Conservative maximum |
| --- | --- | --- |
| Nano | Paired, 4 cases | $0.06 |
| Mini | Paired, 4 cases | $0.18 |
| Nano | Fresh, 20 turns (dry only) | $0.29 |
| Mini | Fresh, 20 turns | $0.18 |

Mini passed the four paired cases; fresh Mini is available after separate explicit approval. Nano fresh remains dry only. Mini fresh reserves at most $0.047616 per call against verified billed plus pending, releases only after a verified receipt and holds the reservation on uncertain billing. It stops before any unaffordable request; an incomplete holdout fails, with no retry. Cumulative synthetic reservation ($1.023213) is diagnostic, not billed spend; it is not the run ceiling. The preflight uses mock transport, unchanged question and corpus hashes, and verified model-specific prices. It fails before inference if the selected cap is insufficient. The provider cap is a backstop, not the per-run budget. The runner conservatively reserves before every outbound model call and checks billed receipts.

## Review and repeat

The workflow records structural pass count, billed and reserved spend, and synthetic outputs. Independent semantic assessment still uses the frozen rubric; a structural pass alone cannot establish quality. Keep the fresh set separate from tuning. Candidate changes require a reviewed update to the pinned immutable SHA and hashes; no arbitrary branch/commit checkout with the credential. Raw consumer conversations are never part of this pipeline. Do not merge or publish DDT solely because preflight or structural checks pass.
