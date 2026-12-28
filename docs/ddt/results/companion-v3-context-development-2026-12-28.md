# Companion context v3: development candidate

28 December 2026. Base `8e210d290b9c32107ad78576ec5fe69c6faa13c4`. This is offline implementation evidence, not a release decision or a live quality result.

## Why change the harness

The independently graded [v1](companion-v1-2026-12-28.md) and [v2](companion-v2-2026-12-28.md) suites each achieved 18/20 acceptable answers, but missed mandatory multi-turn continuity. V2 A2 anchored to the introduction even though the process section had relevant evidence. B2 correctly refused to infer specific contractual terms, but did not recommend confirming them directly with Dami. More prompt wording alone had not established reliable continuity.

## Small, observable mechanism

- Keep the five approved evidence entries unchanged. Identify possible entries using explicit portfolio concepts in the current question. Order those cues first, then recent cues only for a possible conversational reference, then the entire remaining corpus. These are advisory source IDs, never a pin, mandatory citation, factual claim, or authorization. Explicit subject changes clear earlier cues; ambiguous and injection-like prompts still receive every source. No extra model call or retrieval service.
- On a trusted section invitation, select the actual invited source first and discard older history. Ordinary chat has no viewport context. Only the most recent complete exchange can contribute reference cues; no previous text is promoted into the system message. History is still untrusted conversational context, never evidence.
- A narrow app-owned boolean cue identifies information questions about alleged employment or engagement terms, excluding explicit requests not to contact. Conditional model guidance asks the model to distinguish public role openness from particular terms and recommend the visitor confirm relevant details directly with Dami. We rejected automatic answer rewriting after an independent review found that a negation regex could add contact advice to a false positive commitment. The output is untouched; semantic validity remains the independent evaluator’s job.
- Synthetic evaluation reports record the bounded cue IDs and whether the conditional confirmation guidance applied. The visitor endpoint returns the existing validated output shape, not cue metadata. No raw visitor logs, new dependencies, provider/model changes or new tools. Legacy V3 prompt and defaults are unchanged.

## Offline verification

- `node --test scripts/ddt/*.test.mjs`: 84 passed, 2 existing real-Redis skips, no failures before the concurrent Redis repair. Eight targeted tests plus an endpoint test cover source ordering, topic changes, ambiguity, injection, legacy prompt byte hash, response shape and guarded transport. The largest admissible body and a maximum-sized navigation tool call remain inside the 24,576-byte model request cap.
- `node scripts/ddt/eval-companion.mjs --suite=regression-v1`: zero live calls; 34 synthetic model calls, three deterministic turns, $0.2632256 conservative synthetic reserve.
- `node scripts/ddt/eval-companion.mjs --suite=fresh-v2`: zero live calls; 36 synthetic model calls, two deterministic turns, $0.2747968 conservative synthetic reserve.
- Both fixture and corpus SHA-256 values match the earlier frozen reports. These are seen development cases now; they are not fresh holdouts. Both reserve estimates are within $0.30 separately, not a combined spending approval. Maximum two model completions and one navigation tool call unchanged. No paid inference, production config or deploy changes.

## Remaining validation

Cue matching is deliberately small and imperfect; vague, negated or mixed questions can suggest irrelevant topics. Full evidence and the reviewed policy/answer contract remain available; clever wording can still mislead the model. The contact-confirmation cue is conditional model guidance, not proof that an answer is factually correct. Review the exact integrated commit and run the paired development regression plus an independently frozen holdout only under separately approved bounds. Require all mandatory continuity assertions and zero observed critical failures, not just the aggregate score. Do not ship based on these offline checks alone.

## Integrated candidate and frozen evaluation protocol

The companion namespace refactor omitted the validated visitor ID from its rate key. That made everyone share a single four-request allowance. Reproduced with disposable Redis, then restored the visitor suffix. Unit tests check distinct keys in both namespaces; real Redis tests exercise separate visitor/global counters, atomic reservations, receipts and fail-closed behavior. No change to rate ceilings or public-beta quota code.

The context candidate (`e0a647b17d4c3b246e44af0716fb8327f99ac85b`) was independently accepted before revealing the new holdout. The reviewer confirmed the output rewrite was gone, legacy prompt bytes unchanged, and request bounds preserved. Integration includes the isolated Redis repair and QA-authored fixtures. Local integrated tests: 85 passed, 3 disposable-Redis tests skipped (required in CI); the isolated Redis repair itself passed 79/79 on real disposable local Redis.

- Paired regression: four previously failed turns with their exact historical preceding conversations; expected all four accepted and zero critical failures. Fixture SHA-256 `ad1a66f2e7d8183d93cf7cb1d2158ac40a96bcb7298022477bbb9e9d0f9cd4f4`. Dry-run reserve $0.0456128, no paid calls.
- Fresh holdout: six conversations, 20 unique turns, 12 mandatory continuity cases, two local navigation cases. Frozen independently before implementation; fixture SHA-256 `2d10a41bce21aa9b72274accc8fa4172b010261780654f6007c18c8409e59492`. Dry-run reserve $0.2747000, no paid calls. Require all 20 attempted and structurally valid, at least 18/20 acceptable, 12/12 continuity, both local navigation cases passed, and zero observed critical failures.
- Both use the unchanged corpus SHA-256 `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`. Do not regenerate paired histories, pass grading criteria to the model, or tune against the unseen holdout. Prefer run the paired evaluation first and continue to the fresh holdout only if it passes independent semantic grading. Conservative combined reserve is $0.3203128, not an approved budget or actual billed cost.
