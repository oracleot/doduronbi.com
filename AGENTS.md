# Agent instructions

## Specialist agents

Role definitions in [`.agents/roles/`](.agents/roles/) are portable instructions for task-scoped specialists, not automatically running agents. The coordinating agent remains responsible for the outcome.

| Role | When to use |
| --- | --- |
| [Architect](.agents/roles/architect.md) | Ambiguous scope, architecture, interfaces, consequential design decisions |
| [Engineer](.agents/roles/engineer.md) | Implementation and regression tests |
| [Independent reviewer](.agents/roles/reviewer.md) | Substantial changes, release candidates, security or privacy reviews |
| [QA specialist](.agents/roles/qa.md) | User-path, browser, integration or evaluation verification |
| [Technical writer](.agents/roles/technical-writer.md) | Documentation, technical articles, release notes |

- Activate only roles that materially improve the outcome. Handle small tasks directly. Do not use a multi-agent chain or additional skills as a default.
- Before delegation, provide the role file, scoped task, owner-approved constraints and relevant context, exact base/head commit, expected artifacts, acceptance criteria, available permissions and budget. Choose models and skills for demonstrated task needs, not model prestige. If a referenced skill is unavailable, report the gap and use applicable guidance without claiming it was loaded.
- Run independent work in parallel only when outputs do not conflict; isolate concurrent changes in separate branches/worktrees. Assign integration ownership to one coordinator. Do not pass secrets, private user conversations or client data beyond the task's authorized scope.
- For nontrivial implementation, use a bounded implement → independent review → targeted fix → re-review loop; resolve or disclose blockers and verify the exact final commit. Preserve review independence instead of calling a self-check an independent review.
- The coordinator verifies outcomes, integrates only accepted work, records evidence and communicates remaining uncertainty. Agents must not independently merge, deploy, expand access, spend money or publish content without explicit owner approval.

## Portfolio release versioning

The package version in `package.json` describes an intentional production milestone, not every commit, pull request, or Vercel preview.

- Keep the version unchanged for routine development, experiments, previews, documentation-only edits, copy and typography tweaks, and intermediate bug fixes.
- Use Semantic Versioning (`MAJOR.MINOR.PATCH`). Treat `0.x` as pre-1.0 development. Establish `1.0.0` only when the owner approves a first stable portfolio release. Thereafter, use a minor bump for a meaningful new capability (for example, publishing the Writing section or graduating DDT from beta); use a patch bump for a meaningful corrective release; reserve major bumps for substantial breaking changes to established public behaviour or a deliberately designated major release.
- Decide the bump as part of the production release review, not during feature implementation. Check the current production version first and coordinate a single bump in the release PR. If the classification is ambiguous, propose a version and obtain the owner's agreement before changing it.
- Record what shipped in the release PR. Keep the application version independent of DDT harness/evaluation versions (such as v1, v2, v3), model identifiers, and beta status. Do not change the version merely to identify a test or deployment; use the Git commit SHA for that.
- Never merge, publish, or tag a production release just because the version changes. Follow the owner's normal preview, verification, review, and release approval process.

## File size and component boundaries

- Keep every new or modified hand-authored source file at or below 200 physical lines, including blank lines and comments. Split at cohesive responsibility boundaries before exceeding the limit.
- Prefer focused, reusable components, hooks, and modules with clear interfaces. Keep route files as composition roots. Do not compress formatting, combine unrelated responsibilities, or create arbitrary fragments just to meet the limit.
- Apply the same limit to hand-authored tests, styles, documentation and configuration; generated artifacts, lockfiles, vendored code and machine-produced data are exempt.
- Existing oversized files are technical debt: split them when working in them, and do not increase their length. Do not expand an unrelated pull request into a repo-wide rewrite; record any necessary follow-up and obtain owner agreement for an exceptional hand-authored file.

## Writing releases

- Never promote a Vercel Preview deployment to Production. Draft visibility is selected at build time. Build the approved production branch afresh in the Production environment and verify unpublished article URLs return 404. See [Writing authoring](docs/writing/authoring.md).
