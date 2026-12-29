const assert = require("node:assert/strict");
const { mkdirSync } = require("node:fs");
const { chromium } = require("playwright");
const { checkChatScroll, checkDockAccessibility, checkLegacyRoaming, scrollY } = require("./launcher-chat-checks.cjs");

const origin = process.env.DDT_URL || "http://localhost:3417";
const legacy = process.env.DDT_LEGACY_URL || "http://localhost:3419";
const output = process.env.DDT_EVIDENCE || "/tmp/ddt-launcher-evidence";
const endpoint = "/api/ddt/companion";
const optOut = "ddt-companion-opt-out-v1";
const visit = "ddt-companion-visit-v1";

async function run() {
  assert.equal(new URL(origin).hostname, "localhost");
  assert.equal(new URL(legacy).hostname, "localhost");
  mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.DDT_CHROMIUM,
    args: process.env.DDT_CHROMIUM ? ["--single-process"] : [],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const launcher = page.getByRole("button", { name: /Engage DDT/ });
  const close = page.getByRole("button", { name: /^Close (?:DDT|assistant preview)$/ });
  const offer = page.getByRole("region", { name: "DDT contextual offer" });
  let localPosts = 0;
  try {
    assert.deepEqual(await (await context.request.get(origin + endpoint)).json(), { mode: "mock" });
    assert.deepEqual(await (await context.request.get(legacy + "/api/ddt")).json(), { mode: "static" });
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      const method = route.request().method();
      if ([origin, legacy].includes(url.origin) && method === "GET") return route.continue();
      if (url.origin === origin && url.pathname === endpoint && method === "POST") {
        localPosts += 1;
        return route.continue();
      }
      return route.abort();
    });

    assert.ok((await page.goto(origin, { waitUntil: "networkidle" })).ok());
    await page.locator("header").getByRole("button", { name: /^Switch to/ }).focus();
    await page.keyboard.press("Tab");
    await launcher.and(page.locator(":focus")).waitFor();
    await page.keyboard.press("Enter");
    await close.waitFor();
    await close.and(page.locator(":focus")).waitFor();
    const panel = page.getByRole("region", { name: "DDT", exact: true });
    const window = await panel.boundingBox();
    assert.ok(window.x > 700 && window.y > 0 && window.width <= 438 && window.y + window.height <= 800);
    await page.getByRole("button", { name: "Expand DDT" }).click();
    const dialog = page.getByRole("dialog", { name: "DDT", exact: true });
    assert.deepEqual(await dialog.boundingBox(), { x: 0, y: 0, width: 1280, height: 800 });
    const isolated = page.locator("main, footer, header:has(> [data-ddt-dock]) > :not([data-ddt-dock])");
    const inertStates = () => isolated.evaluateAll(nodes => nodes.map(node => node.inert));
    const isolatedCount = await isolated.count();
    assert.ok(isolatedCount >= 5, "Fullscreen must isolate page content and header controls");
    assert.deepEqual(await inertStates(), Array(isolatedCount).fill(true));
    await page.keyboard.press("Escape");
    await launcher.waitFor();
    await launcher.and(page.locator(":focus")).waitFor();
    assert.deepEqual(await inertStates(), Array(isolatedCount).fill(false));

    const cdp = await context.newCDPSession(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), true);
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1000));

    await page.addInitScript(({ optOut, visit }) => {
      const scenario = new URLSearchParams(location.search).get("launcher-test");
      const marker = "launcher-test-scenario";
      if (scenario && sessionStorage.getItem(marker) !== scenario) {
        localStorage.removeItem(optOut);
        sessionStorage.removeItem(visit);
        sessionStorage.setItem(marker, scenario);
      }
    }, { optOut, visit });
    let scenario = 0;

    async function fresh() {
      const mode = page.waitForResponse(response => response.url().endsWith(endpoint));
      assert.ok((await page.goto(origin + "/?launcher-test=" + ++scenario)).ok());
      await mode;
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
        window.dispatchEvent(new Event("scroll"));
      });
      await page.clock.runFor(300);
      assert.equal(await page.evaluate(() => document.hasFocus()), true);
      assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), true);
      assert.deepEqual(await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)).offered, visit), []);
    }

    async function showOffer() {
      await page.clock.runFor(44_400);
      assert.equal(await offer.count(), 0);
      await page.clock.runFor(1000);
      await offer.waitFor({ timeout: 3000 });
      const [offerBox, dockBox] = await Promise.all([offer.boundingBox(), launcher.boundingBox()]);
      assert.ok(offerBox.y >= dockBox.y + dockBox.height);
    }

    await fresh();
    await showOffer();
    await page.screenshot({ path: output + "/fix-390-offer.png" });
    const decline = offer.getByRole("button", { name: "No, thanks" });
    await decline.evaluate(button => button.focus({ preventScroll: true }));
    await decline.and(page.locator(":focus")).waitFor();
    const retreatY = await page.evaluate(() => {
      document.querySelector("#practice").scrollIntoView({ behavior: "instant" });
      return window.scrollY;
    });
    assert.ok(retreatY > 500, "Focused offer must retreat well below the initial scroll position");
    await page.clock.runFor(300);
    assert.equal(await offer.count(), 0);
    await launcher.and(page.locator(":focus")).waitFor();
    assert.equal(await scrollY(page), retreatY, "Retreat moved the page while restoring launcher focus");
    console.log(`Passed focused offer retreat at scrollY ${retreatY}.`);

    await fresh();
    await showOffer();
    await offer.getByRole("button", { name: "No, thanks" }).click();
    assert.equal(await offer.count(), 0);
    const remaining = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)).snoozeUntil - Date.now(), visit);
    assert.ok(remaining >= 299_000 && remaining <= 300_000);
    await page.evaluate(() => document.querySelector("#practice").scrollIntoView({ behavior: "instant" }));
    await page.clock.runFor(46_000);
    assert.equal(await offer.count(), 0);

    await fresh();
    await showOffer();
    await offer.getByRole("button", { name: "Don’t offer again" }).click();
    assert.equal(await page.evaluate(key => localStorage.getItem(key), optOut), "yes");
    await page.reload();
    await page.clock.runFor(46_000);
    assert.equal(await offer.count(), 0);
    await launcher.click();
    await close.waitFor();
    assert.deepEqual(await dialog.boundingBox(), { x: 0, y: 0, width: 390, height: 844 });
    await close.and(page.locator(":focus")).waitFor();
    await page.screenshot({ path: output + "/fix-390-chat-fullscreen.png" });
    for (let index = 0; index < 12; index += 1) {
      await page.keyboard.press("Tab");
      assert.ok(await dialog.evaluate(node => node.contains(document.activeElement)));
    }
    await close.click();
    await page.clock.runFor(50);
    await launcher.and(page.locator(":focus")).waitFor();

    const response = () => page.waitForResponse(reply => reply.url().endsWith(endpoint) && reply.request().method() === "POST");
    const checkMock = async reply => {
      assert.equal((await reply.json()).mode, "mock", `Mock response status: ${reply.status()}`);
    };
    await fresh();
    await showOffer();
    const explanation = response();
    await offer.getByRole("button", { name: "Yes, please" }).click();
    await checkMock(await explanation);
    await dialog.getByText("PREVIEW SIMULATION · No live model or paid calls").waitFor();
    await dialog.getByRole("link", { name: /introduction/i }).waitFor();
    const composer = dialog.getByRole("textbox", { name: "Message DDT" });
    await composer.fill("Where can I read Dami’s writing?");
    const navigation = response();
    await composer.press("Enter");
    await checkMock(await navigation);
    await dialog.locator('a[href="/writing"]').click();
    await page.waitForURL(origin + "/writing");
    assert.equal(await dialog.count(), 0);
    await launcher.waitFor();
    assert.equal(localPosts, 2);

    await page.clock.resume();
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
    for (const [url, mode] of [[origin, "companion"], [legacy, "legacy"]]) {
      await checkChatScroll(page, url, mode);
      await checkDockAccessibility(page, url, mode);
    }
    await checkLegacyRoaming(page, legacy);
    assert.equal(localPosts, 2);
    console.log("Passed desktop and mobile chat, focus, fullscreen, 45s dwell, offer retreat, snooze, opt-out, mock navigation and legacy static launcher. Two localhost mock POSTs.");
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
