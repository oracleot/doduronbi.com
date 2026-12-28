import test from "node:test";
import assert from "node:assert/strict";
import { advanceCompanion, companionState, dismissCompanion, mostVisibleSection, visitSnapshot, companionPrototypeEnabled, DWELL_MS, SNOOZE_MS } from "../../src/lib/ddt/companion.mjs";
import { companionReply, companionPrompts } from "../../src/lib/ddt/companion-mock.mjs";
import knowledge from "../../content/ddt/knowledge.json" with { type: "json" };

const tick = (state, section, now, active = true) => advanceCompanion(state, { section, now, active });

test("45-second uninterrupted dwell, no repeated offer for same section", () => {
  let state = tick(companionState(), "practice", 0);
  state = tick(state, "practice", DWELL_MS - 1);
  assert.equal(state.offer, null);
  state = tick(state, "practice", DWELL_MS);
  assert.equal(state.offer, "practice");
  state = tick(state, "method", DWELL_MS + 1);
  assert.equal(state.offer, null);
  state = tick(state, "practice", DWELL_MS + 2);
  state = tick(state, "practice", 2 * DWELL_MS + 2);
  assert.equal(state.offer, null);
});

test("section changes, hidden tabs and closed chat interrupt the dwell", () => {
  let state = tick(companionState(), "top", 0);
  state = tick(state, "method", 30_000);
  assert.equal(tick(state, "method", 45_000).offer, null);
  state = tick(state, "method", 50_000, false);
  state = tick(state, "method", 70_000);
  assert.equal(tick(state, "method", 114_999).offer, null);
  assert.equal(tick(state, "method", 115_000).offer, "method");
});

test("No snoozes five minutes, retains visit history, fresh dwell afterwards", () => {
  let state = tick(companionState(), "practice", 0);
  state = tick(state, "practice", DWELL_MS);
  state = dismissCompanion(state, DWELL_MS, true);
  assert.equal(state.offer, null);
  const saved = visitSnapshot(state);
  state = companionState(saved);
  state = tick(state, "method", DWELL_MS + 1);
  state = tick(state, "method", DWELL_MS + SNOOZE_MS - 1);
  assert.equal(state.offer, null);
  state = tick(state, "method", DWELL_MS + SNOOZE_MS);
  assert.equal(state.offer, null);
  state = tick(state, "method", DWELL_MS * 2 + SNOOZE_MS);
  assert.equal(state.offer, "method");
  assert.deepEqual(state.offered, ["practice", "method"]);
});

test("mobile selection uses greatest visible overlap excluding sticky header", () => {
  const rects = [
    { id: "top", top: -300, bottom: 120 },
    { id: "method", top: 120, bottom: 510 },
    { id: "contact", top: 510, bottom: 800 },
    { id: "unknown", top: 0, bottom: 900 },
  ];
  assert.equal(mostVisibleSection(rects, 600, 68), "method");
  assert.equal(mostVisibleSection([], 600, 68), null);
});

test("ordinary prototype questions can use other relevant sections, never an implicit pin", () => {
  const first = companionReply("Explain What I do", knowledge, "practice");
  assert.deepEqual(first.links.map(l => l.href), ["/#practice"]);
  const next = companionReply("How can I contact Dami?", knowledge);
  assert.deepEqual(next.links.map(l => l.href), ["/#contact"]);
  assert.deepEqual(companionReply("How does he work?", knowledge).links.map(l => l.href), ["/#method"]);
  assert.equal(companionReply("How many bananas are on Mars?", knowledge).links.length, 0);
  assert.equal(companionPrompts.includes("Explain this section"), false);
});

test("prototype is explicit preview branch or local opt-in only", () => {
  assert.equal(companionPrototypeEnabled({ VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feat/ddt-companion-experience" }), true);
  assert.equal(companionPrototypeEnabled({ VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "feat/ddt-companion-experience" }), false);
  assert.equal(companionPrototypeEnabled({ VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "develop" }), false);
  assert.equal(companionPrototypeEnabled({ NODE_ENV: "development", DDT_COMPANION_PROTOTYPE: "1" }), true);
  assert.equal(companionPrototypeEnabled({ NODE_ENV: "production", DDT_COMPANION_PROTOTYPE: "1" }), false);
});
