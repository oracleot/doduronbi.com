// Run against a local public-beta build. Requires Playwright and Chromium.
// Every API request is intercepted; no model call can leave this browser.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const origin = new URL(process.env.DDT_TEST_ORIGIN || "http://127.0.0.1:3000");
assert.ok(["127.0.0.1", "localhost"].includes(origin.hostname));
const deadline = Date.parse("2027-02-01T00:00:00Z");
const initial = Date.parse("2027-01-01T23:09:08Z");
const stubAnswer = "Offline answer from the intercepted beta route.";
let posts = 0;

async function openChat(browser, now) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  // Keep native setTimeout; mock wall time, not the browser's delay limit.
  await page.addInitScript(time => {
    window.ddtTestNow = time;
    Date.now = () => window.ddtTestNow;
  }, now);
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin.origin) return route.abort();
    if (url.pathname === "/api/ddt") {
      if (route.request().method() === "POST") {
        posts++;
        return route.fulfill({ json: {
          mode: "beta",
          output: { answer: stubAnswer, sourceIds: [], navigationIds: [] },
        } });
      }
      return route.fulfill({ json: { mode: "beta", endsAt: deadline / 1000 } });
    }
    if (url.pathname.startsWith("/api/")) return route.abort();
    return route.continue();
  });
  await page.goto(origin.href);
  await page.getByRole("button", { name: /Engage DDT/ }).click();
  await page.getByRole("textbox", { name: "Message DDT" }).waitFor();
  await page.waitForTimeout(350);
  return page;
}

async function send(page) {
  await page.getByRole("textbox", { name: "Message DDT" }).fill("How can I contact Dami?");
  await page.getByRole("button", { name: "Send message" }).click();
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.DDT_TEST_CHROMIUM || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const live = await openChat(browser, initial);
    await live.locator("#companion-chat-title").getByText("Beta", { exact: true }).waitFor();
    await send(live);
    await live.getByText(stubAnswer, { exact: true }).waitFor();
    assert.equal(posts, 1);
    // Simulate a clock jump/suspended page that has not yet run its timer.
    await live.evaluate(time => { window.ddtTestNow = time; }, deadline);
    await send(live);
    await live.getByText(/STATIC PORTFOLIO GUIDE/).waitFor();
    assert.equal(posts, 1, "send-time expiry guard must prevent another POST");
    await live.close();

    const expired = await openChat(browser, deadline);
    await expired.getByText(/STATIC PORTFOLIO GUIDE/).waitFor();
    await send(expired);
    await expired.getByText(/^Static guide:/).waitFor();
    assert.equal(posts, 1, "fresh expired session must never POST");
    await expired.close();
    console.log("January browser deadline checks passed; one stubbed POST, none after expiry.");
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
