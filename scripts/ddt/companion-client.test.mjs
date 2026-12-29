import test from "node:test";
import assert from "node:assert/strict";
import { companionPublicBetaEnabled } from "../../src/lib/ddt/companion.mjs";
import { companionEndpoint, companionClientMode, betaTerminalError, staticCompanionReply, betaClientError } from "../../src/lib/ddt/companion-client.mjs";
import knowledge from "../../content/ddt/knowledge.json" with { type: "json" };

test("only explicit main production public beta selects public companion", () => {
  const env = {VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main", DDT_BETA_MODE: "public"};
  assert.equal(companionPublicBetaEnabled(env), true);
  for (const change of [{VERCEL_ENV: "preview"}, {VERCEL_GIT_COMMIT_REF: "develop"}, {DDT_BETA_MODE: "canary"}, {DDT_BETA_MODE: undefined}]) {
    assert.equal(companionPublicBetaEnabled({...env, ...change}), false);
  }
  assert.equal(companionEndpoint(true), "/api/ddt");
  assert.equal(companionEndpoint(false), "/api/ddt/companion");
});

test("public and protected preview modes cannot be confused", () => {
  assert.equal(companionClientMode({mode: "beta"}, true), "beta");
  assert.equal(companionClientMode({mode: "static"}, true), "static");
  assert.equal(companionClientMode({mode: "mock"}, true), "unavailable");
  assert.equal(companionClientMode({mode: "live"}, true), "unavailable");
  assert.equal(companionClientMode({mode: "mock"}, false), "mock");
  assert.equal(companionClientMode({mode: "live"}, false), "live");
  assert.equal(companionClientMode({mode: "beta"}, false), "unavailable");
  assert.equal(companionClientMode({mode: "unexpected"}, true), "unavailable");
});

test("only confirmed exhaustion or expiry switches to static", () => {
  assert.equal(betaTerminalError(429, "budget-exhausted"), true);
  assert.equal(betaTerminalError(429, "beta-ended"), true);
  assert.equal(betaTerminalError(429, "rate-limited"), false);
  assert.equal(betaTerminalError(503, "budget-exhausted"), false);
  assert.match(betaClientError(429, "budget-exhausted"), /not retried/);
  assert.match(betaClientError(429, "beta-ended"), /static portfolio guide/);
});

test("static guide identifies predefined answers and keeps approved links", () => {
  const offer = staticCompanionReply("Explain “How I work”", knowledge, "method");
  assert.match(offer.text, /^Static guide: /);
  assert.deepEqual(offer.links.map(link => link.href), ["/#method"]);
  const general = staticCompanionReply("How can I contact Dami?", knowledge);
  assert.deepEqual(general.links.map(link => link.href), ["/#contact"]);
  const unknown = staticCompanionReply("What is my bank balance?", knowledge);
  assert.match(unknown.text, /Live AI is unavailable/);
  assert.equal(unknown.links.length, 0);
});
