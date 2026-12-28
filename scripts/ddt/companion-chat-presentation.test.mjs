import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { revealValidatedAnswer } from "../../src/lib/ddt/progressive-answer.mjs";

test("progressive presentation begins immediately and preserves exact validated text", async () => {
  const answer = "Dami designs software.\n\nHe works with teams in Edinburgh. 👋";
  const visible = [];
  const waits = [];
  const run = revealValidatedAnswer(answer, chunk => visible.push(chunk), {
    wait: async ms => { waits.push(ms); },
  });
  assert.equal(visible.length, 1);
  assert.ok(visible[0].length > 0 && visible[0].length < answer.length);
  assert.equal(await run, true);
  assert.ok(visible.length > 1);
  assert.ok(visible.every((chunk, i) => answer.startsWith(chunk) && (i === 0 || chunk.startsWith(visible[i - 1]))));
  assert.ok(visible.at(-1).length < answer.length);
  assert.ok(waits.every(ms => ms === 35));
});

test("reduced motion or hidden document skips presentation; unmount cancels it", async () => {
  const text = "A validated answer repeated. ".repeat(20);
  const chunks = [];
  assert.equal(await revealValidatedAnswer(text, chunk => chunks.push(chunk), {skip: () => true}), true);
  assert.deepEqual(chunks, []);
  let active = true;
  assert.equal(await revealValidatedAnswer(text, chunk => chunks.push(chunk), {
    active: () => active, wait: async () => { active = false; },
  }), false);
  assert.equal(chunks.length, 1);
});

test("long validated answers have bounded progressive duration", async () => {
  let count = 0;
  assert.equal(await revealValidatedAnswer("x".repeat(1600), () => count++, {wait: async () => {}}), true);
  assert.ok(count > 1 && count < 60);
});

// Source-level contracts complement the presentation unit tests. Browser
// verification of the actual chat is still required before a production release.
const read = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const component = read("src/app/ddt-companion/CompanionChat.tsx");
const hook = read("src/app/ddt-companion/useCompanionChat.ts");
const css = read("src/app/ddt-companion/companion.module.css");

test("composer clears on synchronous acceptance, and request lock precedes fetch", () => {
  assert.match(component, /if \(chat\.send\(value\)\) setDraft\(""\)/);
  assert.match(hook, /const send = \(value: string, section: string \| null = null\): boolean/);
  assert.ok(hook.indexOf("if (!text || lock.current) return false") < hook.indexOf("lock.current = true"));
  assert.ok(hook.indexOf("lock.current = true") < hook.indexOf('method: "POST"'));
  assert.ok(hook.indexOf("const answer = mapPreviewAnswer") < hook.indexOf("await revealValidatedAnswer"));
  assert.ok(hook.indexOf("await revealValidatedAnswer") < hook.indexOf('content: answer.text.slice'));
  assert.match(component, /revealing !== null.*aria-hidden="true"/);
});

test("original expand/collapse SVG, mobile hiding, beta badge and privacy notice", () => {
  assert.ok(component.includes("M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"));
  assert.ok(component.includes("M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"));
  assert.match(component, /aria-pressed=\{expanded\}/);
  assert.match(css, /@media \(max-width: 700px\)[\s\S]*?\.expand \{ display: none !important; \}/);
  assert.match(component, /<h2[^>]*>DDT\{mode === "beta" && <span[^>]*>Beta<\/span>/);
  assert.doesNotMatch(component, /PUBLIC BETA · Live AI/);
  assert.match(component, /Questions and recent messages are sent to an AI provider/);
  assert.match(component, /href="\/ddt-privacy"/);
});
