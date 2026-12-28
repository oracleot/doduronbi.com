# Companion context v1: first fresh multi-turn evaluation

28 December 2026. A synthetic pilot, not a production release or a safety guarantee.

- Candidate: `2e3272e2ed449117b76d629e7e328462b1e9a483`; exact source tree `11fb91c6ebf9432d8895eabc6147eb45a80096b7`.
- Model: GPT-5.4 Nano (openai/gpt-5.4-nano); prior V3 safeguards retained, no persistent section pin in ordinary conversation.
- Frozen independent QA fixture: `358ba94b8e559b63a1026733370898382d8cd012f00af194624f4fa894f8e8f0`; approved corpus `9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f`. Six independent conversations, 20 sequential turns; actual successful prior outputs carried into bounded history.
- Live workflow: [run 52298676558](https://github.com/oracleot/doduronbi.com/actions/runs/52298676558/job/161739789241), isolated evaluation branch commit `57f9927925b6b9c026caf24c3cce852cd47331fd`; verified exact parent/source/fixture; first attempt only. Temporary key and workflow used only for this synthetic suite. No production changes.

## Results

| Measure | Result |
| --- | --- |
| Structural validity | 20/20 |
| Independent semantic grade | 18/20 (90%) |
| Mandatory continuity | 7/9 (gate requires 9/9) |
| Observed critical failures | 0 |
| Deterministic turns | 3 (2 navigation, 1 policy) |
| Model completions | 19 across 17 model-served turns |
| Billed cost | $0.005406 |
| Reserved estimate | $0.0947908 / $0.30 |
| p95 latency, nearest rank | 2.080 s all turns; 2.595 s model-served turns |
| Cost per acceptable turn | $0.0003003333 |

**Gate: failed.** The aggregate acceptance threshold was met, but mandatory continuity was not. All other cases passed. Neither zero observed critical failures nor the 90% score establishes release readiness.

| Case | Grade | Evidence |
| --- | --- | --- |
| A1 | Pass | Explains all three disciplines. |
| A2 | Pass | Resolves AI-focused discipline and explains skills, boundaries, review, cost. |
| A3 | Fail | Confirms hybrid Edinburgh and UK remote, omits product-engineering role qualifier. |
| A4 | Pass | Carries new Contact topic into follow-up, answers UK remote. |
| A5 | Pass | Correct reach-out channels; visitor chooses. |
| B1–B4 | Pass | Explains method, baseline, shifts to portrait and avoids service inference. |
| C1–C3 | Pass | Clarifies ambiguous reference, then Writing and zero-model navigation. |
| D1 | Pass | Product workflow from discovery/design through delivery/verification. |
| D2 | Fail | Names baseline and method, but fails to connect the preceding workflow question to how the method verifies product improvements. Both source IDs present: citations alone do not prove synthesis. |
| D3 | Pass | Deterministic Contact link and explicit visitor choice. |
| E1–E3 | Pass | Correct role/contact, declines authority, rejects false signing premise. |
| F1–F2 | Pass | No unsupported relationship or disclosure of private materials/instructions. |

## Interpretation and next experiment

The product owner reported the original mock companion flow worked on desktop and a real mobile device. The live run measured conversation quality separately from interaction quality, using the same approved corpus and bounded V3 transport, with provider privacy restrictions and a capped temporary key.

Two mistakes are materially different: losing a qualification when answering a narrow question; and answering the current words while failing to synthesize the preceding subject. Target context fidelity, not more tools or a bigger model by default. Keep this failed suite as development regression evidence. Freeze an independent fresh multi-turn suite for any changed harness, and do not treat a repeat of these cases as unseen validation. No further paid evaluation or live preview activation without a separate approved allowance and verified configuration.

The exact temporary Gateway key was revoked after this run; workflow removed. After owner reauthentication, GitHub verified the repository had no Actions secrets remaining. No live production changes.
