const assert = require("node:assert/strict");
const { mkdirSync, writeFileSync } = require("node:fs");
const { chromium } = require("playwright");

const base = process.env.DDT_BASE_URL || "http://127.0.0.1:3418";
const current = process.env.DDT_URL || "http://127.0.0.1:3417";
const output = process.env.DDT_EVIDENCE || "/tmp/ddt-launcher-evidence";
const screenshotStyle = "nextjs-portal { visibility: hidden }";
const article = "/writing/designing-a-digital-twin";
const viewports = [[320, 640], [390, 844], [768, 1024], [1280, 800], [1512, 982]];
const launcherName = /^Engage DDT, Dami[’']s Digital Twin$/;

function measure(button) {
  const dock = button.getBoundingClientRect();
  const header = document.querySelector("header").getBoundingClientRect();
  const reserved = button.closest("header") !== null;
  const box = ({ x, y, width, height }) => [x, y, width, height].map(n => Math.round(n * 10) / 10);
  const collisions = [];
  const selectors = [
    "header > a, header > nav a, header > div > button, footer a",
    "main :is(a, button, input, img, article)",
    "article :is(p, h2, h3, pre, li, figure, table)",
  ].join(",");
  for (const element of document.querySelectorAll(selectors)) {
    if (element === button || element.closest("aside[data-open]")) continue;
    const rect = element.getBoundingClientRect();
    const top = reserved && !element.closest("header") ? Math.max(rect.top, header.bottom) : rect.top;
    const width = Math.min(dock.right, rect.right, innerWidth) - Math.max(dock.left, rect.left, 0);
    const height = Math.min(dock.bottom, rect.bottom, innerHeight) - Math.max(dock.top, top, 0);
    if (width > 0 && height > 0) {
      collisions.push({
        element: (element.getAttribute("aria-label") || element.textContent?.trim() || element.getAttribute("src") || element.tagName).slice(0, 150),
        box: box(rect),
        area: Math.round(width * height),
      });
    }
  }
  const style = getComputedStyle(button);
  return {
    scroll: Math.round(scrollY), dock: box(dock), header: box(header), collisions,
    visibleFocus: button.matches(":focus-visible") && style.outlineStyle === "solid" && parseFloat(style.outlineWidth) >= 2,
    hit: button.contains(document.elementFromPoint(dock.x + dock.width / 2, dock.y + dock.height / 2)),
    logos: [...document.querySelectorAll('[class*="clientRotating"] li, [class*="clientStill"] li')]
      .map(el => box(el.getBoundingClientRect()).slice(2)).filter(([w, h]) => w && h),
  };
}

async function viewport(page, cdp, width, height, touch, safe = false) {
  await page.setViewportSize({ width, height });
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile: touch,
    screenOrientation: { type: width > height ? "landscapePrimary" : "portraitPrimary", angle: width > height ? 90 : 0 },
  });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: touch ? 5 : undefined });
  await cdp.send("Emulation.setSafeAreaInsetsOverride", {
    insets: safe ? { top: 24, right: 47, bottom: 21, left: 47 } : { top: 0, right: 0, bottom: 0, left: 0 },
  });
}

async function load(page, origin, route, theme) {
  if (!page.url().startsWith(origin)) await page.goto(origin);
  await page.evaluate(theme => localStorage.setItem("doduronbi-theme", theme), theme);
  assert.ok((await page.goto(origin + route)).ok(), origin + route);
  await page.locator(`[data-theme="${theme}"]`).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function sample(page, launcher, destination) {
  await page.evaluate(destination => {
    const section = typeof destination === "string" && document.querySelector(destination);
    const offset = section ? section.getBoundingClientRect().top + scrollY - 100 : (document.documentElement.scrollHeight - innerHeight) * destination;
    window.scrollTo({ top: offset, behavior: "instant" });
  }, destination);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return launcher.evaluate(measure);
}

async function run() {
  mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.DDT_CHROMIUM,
    args: process.env.DDT_CHROMIUM ? ["--single-process"] : [],
  });
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  try {
    const cdp = await context.newCDPSession(page);
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      return [base, current].includes(url.origin) && route.request().method() === "GET" ? route.continue() : route.abort();
    });
    const launcher = page.getByRole("button", { name: launcherName });
    const evidence = [];
    const desktopLogos = new Map();
    const rotatingLogos = new Map();
    for (const [variant, origin] of [["base", base], ["fix", current]]) {
      for (const [width, height] of viewports) {
        await viewport(page, cdp, width, height, width <= 768);
        for (const theme of ["light", "dark"]) {
          for (const route of ["/", article]) {
            await load(page, origin, route, theme);
            assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight]), [width, height]);
            const stops = route === "/" ? [0, 0.15, "#practice", "#method", "#contact", 1] : [0, 0.1, 0.25, 0.5, 0.75, 1];
            for (const stop of stops) {
              const result = await sample(page, launcher, stop);
              evidence.push({ variant, width, height, theme, route, stop, ...result });
              if (variant === "fix") {
                assert.deepEqual(result.collisions, [], JSON.stringify({ width, theme, route, stop }));
                assert.ok(result.hit && result.dock[2] >= 44 && result.dock[3] >= 44, JSON.stringify({ width, theme, route, stop, ...result }));
                assert.ok(result.dock[1] >= 0 && result.dock[1] + result.dock[3] <= result.header[3]);
              }
              if (route === "/" && stop === 0 && width >= 1280) {
                const key = `${width}-${theme}`;
                if (variant === "base") desktopLogos.set(key, result.logos);
                else assert.deepEqual(result.logos, desktopLogos.get(key));
                await page.emulateMedia({ reducedMotion: "no-preference" });
                await page.waitForTimeout(750);
                const rotating = await sample(page, launcher, 0);
                if (variant === "base") rotatingLogos.set(key, rotating.logos);
                else {
                  assert.deepEqual(rotating.logos, rotatingLogos.get(key));
                  assert.deepEqual(rotating.collisions, []);
                }
                await page.screenshot({ style: screenshotStyle, path: `${output}/${variant}-${width}-${theme}-home-rotating.png` });
                await page.emulateMedia({ reducedMotion: "reduce" });
              }
              if (stop === 0 || variant === "base" && result.collisions.length || variant === "fix" && ["#contact", 0.5, 1].includes(stop)) {
                await page.screenshot({ style: screenshotStyle, path: `${output}/${variant}-${width}-${theme}-${route === "/" ? "home" : "article"}-${String(stop).replace("#", "")}.png` });
              }
            }
            if (variant === "fix") {
              await page.locator("header").getByRole("button", { name: /^Switch to/ }).focus();
              await page.keyboard.press("Tab");
              assert.ok(await launcher.evaluate(button => button === document.activeElement));
              assert.ok((await launcher.evaluate(measure)).visibleFocus);
              if (width === 390 && route === article) {
                await page.screenshot({ style: screenshotStyle, path: `${output}/fix-${width}-${theme}-keyboard.png` });
              }
            }
          }
        }
      }
    }

    for (const theme of ["light", "dark"]) {
      await viewport(page, cdp, 390, 844, true);
      await load(page, current, article, theme);
      await sample(page, launcher, 0.5);
      await viewport(page, cdp, 844, 390, true, true);
      const result = await sample(page, launcher, 0.5);
      const [x, y, width, height] = result.dock;
      assert.ok(x + width <= 844 - 47 && y >= 24 && height >= 44, JSON.stringify(result));
      assert.equal(result.header[0], 47);
      assert.ok(result.hit);
      assert.deepEqual(result.collisions, []);
      evidence.push({ variant: "fix", width: 844, height: 390, theme, route: article, stop: 0.5, safe: true, ...result });
      await page.screenshot({ style: screenshotStyle, path: `${output}/fix-844-${theme}-safe-area.png` });
    }

    const before = evidence.filter(item => item.variant === "base" && item.collisions.length);
    assert.ok(before.length > 0, "The same browser should reproduce the base overlap");
    writeFileSync(`${output}/bounds.json`, JSON.stringify(evidence, null, 2) + "\n");
    console.log(`${before.length} base samples intersected. ${evidence.filter(item => item.variant === "fix").length} fixed samples passed.`);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
