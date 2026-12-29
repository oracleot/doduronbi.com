const assert = require("node:assert/strict");
const axe = require("axe-core");

const article = "/writing/designing-a-digital-twin";
const launcherName = /^Engage DDT, Dami[’']s Digital Twin$/;

function scrollY(page) {
  return page.evaluate(() => window.scrollY);
}

async function clickAtCenter(page, target) {
  // Locator clicks may scroll the sticky header into view before clicking.
  const box = await target.boundingBox();
  assert.ok(box, "Click target must be visible");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  assert.ok(await target.evaluate((node, [x, y]) => node.contains(document.elementFromPoint(x, y)), [x, y]));
  await page.mouse.click(x, y);
}

async function checkChatScroll(page, origin, mode) {
  const launcher = page.getByRole("button", { name: launcherName });
  const close = page.getByRole("button", { name: /^Close (?:DDT|assistant preview)$/ });
  const focused = page.locator(":focus");
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    assert.ok((await page.goto(origin + article, { waitUntil: "networkidle" })).ok());
    await launcher.waitFor();
    for (const [input, position] of [["mouse", 1800], ["keyboard", 2400]]) {
      await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), position);
      assert.equal(await scrollY(page), position, "The article must reach the requested reading position");
      if (input === "keyboard") {
        // Seed focus once without moving the page. Repeated cycles use restored focus.
        await launcher.evaluate(button => button.focus({ preventScroll: true }));
      }
      for (let cycle = 1; cycle <= 3; cycle += 1) {
        const label = `${mode}, ${viewport.width}px, ${input}, cycle ${cycle}`;
        if (input === "mouse") await clickAtCenter(page, launcher);
        else await page.keyboard.press("Enter");
        await close.and(focused).waitFor();
        assert.equal(await scrollY(page), position, `${label}: opening chat moved the article`);
        if (mode === "legacy") await page.getByText("Static responses · Live AI not connected").waitFor();

        if (cycle === 1) {
          if (viewport.width === 390) await checkPhoneDialog(page, viewport);
          else await checkDesktopPanel(page);
        }

        if (input === "mouse") await clickAtCenter(page, close);
        else await page.keyboard.press("Escape");
        await close.waitFor({ state: "hidden" });
        await launcher.and(focused).waitFor();
        assert.equal(await scrollY(page), position, `${label}: restoring launcher focus moved the article`);
      }
      console.log(`Passed ${mode} ${viewport.width}px ${input} open/close ×3 at scrollY ${position}.`);
    }
  }
}

async function checkDesktopPanel(page) {
  const panel = page.getByRole("region", { name: "DDT", exact: true });
  const box = await panel.boundingBox();
  assert.ok(box.x > 700 && box.y > 0 && box.width <= 438 && box.y + box.height <= 800);
  assert.ok(await panel.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return node.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
  }));
}

async function checkPhoneDialog(page, { width, height }) {
  const dialog = page.getByRole("dialog", { name: "DDT", exact: true });
  assert.deepEqual(await dialog.boundingBox(), { x: 0, y: 0, width, height });
  assert.ok(await dialog.evaluate(node => node.contains(document.elementFromPoint(innerWidth / 2, 1))));
  for (const key of ["Shift+Tab", "Tab"]) {
    for (let index = 0; index < 8; index += 1) {
      await page.keyboard.press(key);
      assert.ok(await dialog.evaluate(node => node.contains(document.activeElement)));
    }
  }
}

async function checkDockAccessibility(page, origin, mode) {
  const name = mode === "legacy" ? "Website assistant preview" : "Dami’s Digital Twin";
  for (const route of ["/", article]) {
    assert.ok((await page.goto(origin + route, { waitUntil: "networkidle" })).ok());
    await page.getByRole("button", { name: launcherName }).waitFor();
    await page.evaluate(axe.source);
    const violations = await page.evaluate(async () => (await window.axe.run()).violations
      .map(({ id, nodes }) => ({ id, count: nodes.length })));
    assert.deepEqual(violations.filter(({ id }) => id.startsWith("landmark-") || id === "region"), [],
      `${mode} ${route}: axe landmark checks`);
    const dock = page.getByRole("group", { name, exact: true });
    assert.equal(await dock.count(), 1);
    assert.ok(await dock.evaluate(node => node.hasAttribute("data-ddt-dock") && node.parentElement.matches("header")));
    console.log(`Passed ${mode} ${route} axe landmark checks. Full scan: ${JSON.stringify(violations)}`);
  }
}

async function checkLegacyRoaming(page, origin) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.ok((await page.goto(origin + article, { waitUntil: "networkidle" })).ok());
  const launcher = page.getByRole("button", { name: launcherName });
  await launcher.waitFor();
  await page.mouse.move(400, 300, { steps: 4 });
  await launcher.and(page.locator('[data-roaming="true"]')).waitFor();
  const dock = page.getByRole("group", { name: "Website assistant preview" });
  assert.ok(await dock.evaluate(node => parseFloat(node.style.getPropertyValue("--companion-y")) > 0));
  await page.getByRole("region", { name: "A little company." }).waitFor();
  await clickAtCenter(page, launcher);
  const close = page.getByRole("button", { name: "Close assistant preview" });
  await close.and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Escape");
  await launcher.and(page.locator(":focus")).waitFor();
}

module.exports = { checkChatScroll, checkDockAccessibility, checkLegacyRoaming, scrollY };
