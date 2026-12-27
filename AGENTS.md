# Agent instructions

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
