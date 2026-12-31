import test from "node:test";
import assert from "node:assert/strict";
import { MAX_TIMER_DELAY_MS, scheduleBetaExpiry } from "../../src/lib/ddt/beta-expiry.mjs";

const start = Date.parse("2027-01-01T23:09:08Z");
const deadline = Date.parse("2027-02-01T00:00:00Z");

function clock(t, initial) {
  let now = initial;
  let timer;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "setTimeout", (callback, delay) => {
    assert.ok(delay > 0 && delay <= MAX_TIMER_DELAY_MS);
    timer = { callback, delay };
    return timer;
  });
  t.mock.method(globalThis, "clearTimeout", handle => {
    if (timer === handle) timer = undefined;
  });
  return {
    delay: () => timer?.delay,
    wake: time => {
      now = time;
      const current = timer;
      timer = undefined;
      current?.callback();
    },
  };
}

test("January beta remains live across the native browser timer limit", t => {
  const c = clock(t, start);
  let expirations = 0;
  const cancel = scheduleBetaExpiry(deadline, () => expirations++);
  assert.equal(c.delay(), MAX_TIMER_DELAY_MS);
  c.wake(start + MAX_TIMER_DELAY_MS);
  assert.equal(expirations, 0);
  assert.equal(c.delay(), deadline - start - MAX_TIMER_DELAY_MS);
  c.wake(deadline - 1);
  assert.equal(expirations, 0);
  assert.equal(c.delay(), 1);
  c.wake(deadline);
  assert.equal(expirations, 1);
  assert.equal(c.delay(), undefined);
  cancel();
});

test("original seven-day policy, late wake and expired load", t => {
  const c = clock(t, start);
  let expirations = 0;
  const end = start + 604_800_000;
  scheduleBetaExpiry(end, () => expirations++);
  assert.equal(c.delay(), 604_800_000);
  c.wake(end + 1000);
  assert.equal(expirations, 1);
  scheduleBetaExpiry(end, () => expirations++);
  assert.equal(expirations, 2);
  assert.equal(c.delay(), undefined);
});

test("cleanup cancels an armed timer", t => {
  const c = clock(t, start);
  const cancel = scheduleBetaExpiry(deadline, () => assert.fail("cancelled callback fired"));
  assert.equal(c.delay(), MAX_TIMER_DELAY_MS);
  cancel();
  assert.equal(c.delay(), undefined);
  c.wake(deadline);
});
