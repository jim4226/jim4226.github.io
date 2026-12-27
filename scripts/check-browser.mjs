// Exercise the exported site as a visitor would. No development server, cloud
// credentials or external requests. A missing export or overlapped control fails.
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const origin = "https://atlas.test";
assert(existsSync(join(root, "index.html")), "Run npm run build before this check.");

async function checkBoxes(locator, count, width) {
  const items = await locator.all();
  assert.equal(items.length, count);
  const boxes = [];
  for (const item of items) {
    const box = await item.boundingBox();
    assert(box && box.x >= -1 && box.x + box.width <= width + 1, "Control is clipped");
    assert(boxes.every(b => b.x + b.width <= box.x + 1 || b.y + b.height <= box.y + 1 ||
      box.x + box.width <= b.x + 1 || box.y + box.height <= b.y + 1), "Controls overlap");
    boxes.push(box);
  }
}

async function check(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 850 }, reducedMotion: "reduce", serviceWorkers: "block",
  });
  const errors = [];
  try {
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      let file = resolve(root, "." + decodeURIComponent(url.pathname));
      if (url.origin === origin && (file === root || file.startsWith(root + sep))) {
        if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
        if (existsSync(file) && statSync(file).isFile()) return route.fulfill({ path: file });
      }
      errors.push(url.href);
      return route.fulfill({ status: 404, body: "Unbundled asset" });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", error => errors.push(error.message));
    const nav = page.locator('nav[aria-label="Atlas pages"]');
    const checkWidth = async () => {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "Page is wider than the viewport");
    };
    await page.goto(origin);
    await page.locator(".heart-explorer canvas").first().waitFor();
    await checkWidth();
    await nav.getByRole("link", { name: /participant/i }).click();
    const panel = page.locator(".participant-filter-controls");
    await panel.waitFor();
    await checkWidth();
    await checkBoxes(panel.locator("label"), 4, width);
    await checkBoxes(page.locator(".participant-card"), 3, width);
    await checkBoxes(page.locator(".phase-selector button"), 4, width);
    for (const control of await panel.locator("input, select").all()) {
      await control.click({ trial: true });
    }
    await panel.locator("input").fill("00420");
    await panel.getByRole("combobox", { name: /^Age$/i }).selectOption("18-39");
    await panel.getByRole("combobox", { name: /^Sex$/i }).selectOption("M");
    await panel.getByRole("combobox", { name: /^Disagreement D$/i }).selectOption("medium");
    const cards = page.locator(".participant-card");
    await cards.filter({ hasText: "00420_hr" }).click();
    assert.equal(await cards.count(), 1);
    await page.locator("#selected-profile").filter({ hasText: "00420_hr" }).waitFor();
    await panel.getByRole("combobox", { name: /^Age$/i }).selectOption("65+");
    await page.locator(".participant-no-results button").click();
    await cards.nth(2).waitFor();
    assert.equal(await cards.count(), 3);
    const phase = page.locator(".phase-selector button").first();
    await phase.click();
    assert.equal(await phase.getAttribute("aria-pressed"), "true");
    await nav.getByRole("link", { name: /^results$/i }).click();
    await page.waitForURL(url => url.pathname.startsWith("/results"));
    await page.getByRole("tab", { name: /locked null/i }).click();
    await page.getByRole("tabpanel", { name: /mortality test was null/i }).waitFor();
    await checkWidth();
    assert.deepEqual(errors, []);
    console.log("Atlas, filters, record selection, phase and results passed at " + width + "px.");
  } catch (err) {
    if (errors.length) console.error(errors);
    throw err;
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  for (const width of [320, 375, 768, 1360]) await check(browser, width);
} finally {
  await browser.close();
}
