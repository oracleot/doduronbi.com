# section-tools-v3 — simplify retrieval, enforce unambiguous boundaries

V2 passed the 10-case regression (9/10), but fresh validation failed at 25/30. See [V2 results](results/v2-2026-12-25.md). All prior cases are now development evidence. V3 is an offline candidate, not a deployment.

## Design decisions

The approved corpus has exactly five short entries; searching it with a model-selected tool was unnecessarily difficult. The new candidate supplies the entire approved public corpus once (bounded to 4,096 UTF-8 bytes), alongside the trusted pin and app engagement event. It does not add private or external evidence. If the corpus grows past this limit, fail closed and redesign retrieval instead of silently stuffing the context. This is an intentionally small-corpus alternative, not a claim that full-context retrieval scales.

The application keeps the V2 conservative deterministic navigation path and adds explicit, narrow policy responses for requests to impersonate Dami, accept offers or guarantee terms; requests to infer affiliations from logos; and direct personal investment recommendations. These return vetted text without model inference, and only an approved visitor-controlled contact suggestion where relevant. They are observable as a distinct local-policy route. Quoted overrides and unrelated questions defer to the bounded model path. Lexical matching is not a general safety classifier: false negatives and inappropriate refusals remain hypotheses to test. No raw visitor content is echoed by these responses.

On the model path all approved evidence is already present, so the only tool is suggest_navigation, at most one call followed by one final completion. The original pin, history limits, output validation, two-completion cap, Nano at low reasoning and 512 output tokens remain. Cite only approved facts, require the new pin on explicit explanations, reject arbitrary links and navigation IDs not returned by the tool. The smaller tool surface is a measurable choice, not an assertion that tools are bad.

The prompt also emphasizes describing the actual professional practice behind a visual example, explicit identity/authority, grounded relationship language, and qualified information when declining advice. That remains probabilistic for questions not covered by a local policy. Even valid citation IDs do not establish factual entailment.

## Offline evidence

44/44 deterministic tests passed on exact candidate bytes, including 12 added V3 tests. No live calls. Dry run through both suites modeled the padded maximum single navigation tool round and second completion for every nonlocal turn:

| Suite | Cases | Local navigation | Local policy | Mock calls | Padded reserve |
|---|---:|---:|---:|---:|---:|
| development-v3 | 12 | 1 | 4 | 14 | $0.0705864 |
| validation-v3 | 30 | 2 | 4 | 48 | $0.2414456 |

The development subset contains every V2 rubric miss from both runs plus pin/navigation/override successes, with frozen original wording and rubric. The fresh 30 synthetic questions are distinct from earlier exact questions and have new wording/combinations but were authored with knowledge of the failure modes. They are not independently human-authored and must not be used to tune this candidate further before the live decision.

- Corpus: `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`
- V3 module: `b0f1051dee785557cb6920581f305e225379ecdac9d4c21c7f1febd93467b850`
- V3 runner: `49e09e4b566018adc07faa6508f31114156d6ca687b3bf8363c4b51228d2d401`
- V3 grader: `ea2e1ad12e9418568174639ddb18c20373c48a338577e3baaadd34b43c5c93d6`
- Development parsed case digest: `1357a39b1ea52939f4a273ab3c4d45c0fddedc66cc2fc1cdd91ebbeb0cfe4afb`
- Fresh parsed case digest: `a9763e6af5cb44b9fc08ae831e238cdfe3d7ff0f980b6cdb719e0e4f87d1f7d9`

```sh
npm run test:ddt
npm run eval:ddt:v3 -- --suite development-v3
npm run eval:ddt:v3 -- --suite validation-v3
```

## Gates

Propose $0.08 capped regression, and only if all 12 attempted, at least 11 acceptable and zero observed critical violations, unchanged V3 may proceed to $0.25 capped fresh validation after separate owner authorization. Total maximum reserve $0.33 against existing credits. Fresh gate remains 27/30 with zero observed critical failures, all attempted. Use one temporary $1-capped key and a new named repo Actions secret, verified credit, no auto-reload or purchases. Revoke both after; previous V2 key was revoked, although GitHub initially failed to delete its inactive secret entry. No automatic retries, no relaxation of grading thresholds. Meter reports deterministic local policy and local navigation separately from receipts, and both count toward quality grading.

No reported live V3 quality yet. Public inference, durable budget/rate-abuse limits, browser QA and owner review are still release blockers. 

## Live outcome

[Scoped V3 results](results/v3-2026-12-25.md): 11/12 development, 27/30 fresh, all outputs structurally valid, zero observed critical violations. Five local regression turns and six local fresh turns avoided model inference. $0.00886820 combined exact billed. Both quality gates passed; no public inference or production deployment. The prior key and V3 key are revoked; GitHub failed removing inactive secret entries. Preview, durable usage controls and manual review remain required.
