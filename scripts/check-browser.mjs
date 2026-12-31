// Exercise the exported site as a visitor would. No development server, cloud
// credentials or external requests. A missing export or overlapped control fails.
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import profiles from "../app/data/ecgProfiles.json" with { type: "json" };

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

async function checkTrace(page, width, { slide, finding, caveat, source, paperPage, nLinks, save }) {
  const trigger = page.getByRole("button", { name: "Trace result" });
  const dialog = page.getByRole("dialog");
  const before = page.url();
  await checkBoxes(page.locator(".deck-titlebar > button, .deck-header-links a, .deck-brand"), 7, width);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await dialog.waitFor();
  assert(await dialog.getByRole("heading", { level: 2 }).isVisible());
  assert.match(await dialog.innerText(), finding);
  assert.match(await dialog.innerText(), caveat);
  assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "Source panel overflows");
  const links = dialog.getByRole("link");
  await checkBoxes(links, nLinks, width);
  const urls = await links.evaluateAll(items => items.map(a => a.href));
  assert(urls.some(url => url.includes(source)), "Missing source for " + slide);
  assert(urls.includes(origin + "/papers/from-clocks-to-coordinates-full-paper.pdf#page=" + paperPage));
  assert(existsSync(join(root, "papers/from-clocks-to-coordinates-full-paper.pdf")));
  for (const url of urls.filter(url => url.startsWith("https://github.com/"))) {
    assert.match(url, /\/blob\/[a-f0-9]{40}\//, "Source should refer to a specific revision");
  }
  for (const key of ["ArrowRight", "ArrowLeft", "End", "Home"]) {
    await page.keyboard.press(key);
    assert.equal(page.url(), before, "Deck moved while reading a source");
  }
  if (save) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByRole("button", { name: "Save evidence note" }).click(),
    ]);
    assert.equal(download.suggestedFilename(), "humanvector-" + slide + ".md");
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    const note = Buffer.concat(chunks).toString();
    assert.match(note, finding);
    assert.match(note, caveat);
    for (const url of urls) assert(note.includes(url), "Download omitted a source");
    assert(!note.includes("private-query"), "Download included extraneous URL parameters");
    if (slide.startsWith("question")) assert(note.includes("slide=question&participant=00420_hr"));
    await download.delete();
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert(await trigger.evaluate(el => el === document.activeElement), "Focus did not return to the button");
}

async function checkViewer(page, width, checkWidth) {
  const heart = page.locator(".heart-explorer");
  const canvas = heart.locator("canvas");
  const mesh = heart.getByRole("button", { name: "Show epicardial mesh" });
  const systems = page.getByRole("navigation", { name: "Anatomical system" });
  const surfaces = heart.getByRole("navigation", { name: "Cardiac surface selection" });
  const phases = heart.getByRole("group", { name: "Explanatory ECG localization" });
  await heart.locator("button[aria-label='Reset view']:enabled").waitFor();
  await checkWidth();
  const stage = await canvas.boundingBox();
  assert(stage && stage.height >= 200 && stage.y + stage.height / 2 < 850, "Heart is below the first screen");
  await checkBoxes(systems.locator("button"), 4, width);
  await checkBoxes(surfaces.locator("button"), 5, width);
  await checkBoxes(phases.locator("button"), 5, width);
  // Compare only the canvas after removing focus so a focus ring can't
  // make an empty frame look like a successful material change.
  const original = await canvas.screenshot();
  await mesh.click();
  assert.equal(await mesh.getAttribute("aria-pressed"), "false");
  assert(!original.equals(await canvas.screenshot()), "Mesh toggle did not redraw the model");
  await canvas.press("ArrowLeft");
  await canvas.press("+");
  await heart.getByRole("button", { name: "Reset view" }).click();
  await surfaces.getByRole("button", { name: "Right atrium" }).click();
  await heart.getByRole("heading", { name: "Right atrium" }).waitFor();
  assert.match(await heart.innerText(), /98\.55/);

  const record = profiles[0];
  for (const phase of ["P", "AV", "QRS", "STT"]) {
    await phases.locator(`button[data-phase="${phase}"]`).click();
    const [from, to] = record.windows[phase === "AV" ? "PR" : phase];
    const start = record.medianBeat[0][0];
    const span = record.medianBeat.at(-1)[0] - start;
    const window = heart.locator("figure rect");
    assert(Math.abs(Number(await window.getAttribute("x")) - 600 * (from - start) / span) < .001);
    assert(Math.abs(Number(await window.getAttribute("width")) - 600 * (to - from) / span) < .001);
    if (phase === "AV") assert.match(await heart.innerText(), /no AV-node surface/);
  }
  await heart.getByRole("button", { name: "Play phases" }).click();
  await heart.locator('button[data-phase="P"][aria-pressed="true"]').waitFor();
  if (width === 1360) await heart.locator('button[data-phase="AV"][aria-pressed="true"]').waitFor();
  await heart.getByRole("button", { name: "Stop", exact: true }).click();
  await phases.locator('button[data-phase="anatomy"]').click();
  assert.equal(await heart.locator("figure rect").count(), 0);

  if (width !== 320 && width !== 1360) return;
  await systems.getByRole("button", { name: /Brain MRI/i }).click();
  await page.locator(".scan-ready").filter({ hasText: /volume ready/i }).waitFor();
  await page.getByRole("button", { name: "Coronal" }).click();
  await page.getByRole("slider", { name: "MRI slice" }).press("ArrowRight");
  await page.getByLabel(/coronal MRI slice 130 of 256/i).waitFor();
  await page.getByRole("button", { name: "DKT", exact: true }).click();
  if (width === 320) {
    const region = page.getByRole("combobox", { name: /MRI segmentation region/ });
    await region.selectOption({ index: 1 });
    await page.getByRole("heading", { name: await region.locator("option:checked").innerText() }).waitFor();
  }
  await checkWidth();
  for (const [name, count, mask, value] of [
    [/Skeleton CT/i, 63, "skull", "-0.079"],
    [/Whole-body CT/i, 115, "heart", "+0.199"],
  ]) {
    await systems.getByRole("button", { name }).click();
    await page.locator(".anatomy-ready").filter({ hasText: /segmentation ready/i }).waitFor();
    const select = page.getByRole("combobox", { name: /Region or structure/i });
    assert.equal(await select.locator('option[value^="mask:"]').count(), count);
    await select.selectOption("mask:" + mask);
    await page.locator(".anatomy-metrics").filter({ hasText: value }).waitFor();
    const bounds = await page.locator(".anatomy-stage canvas").boundingBox();
    const scale = await page.locator(".anatomy-scale").boundingBox();
    assert(bounds && scale && scale.x >= 0 && scale.x + scale.width <= width, "Clipped CT scale");
    assert(bounds.y + bounds.height / 2 < 850, "CT controls push the model off-screen");
    await checkWidth();
  }
  await page.goBack();
  await page.locator(".anatomy-ready").filter({ hasText: /segmentation ready/i }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get("system"), "skeleton");
  await page.goto(origin + "/?participant=00420_hr");
  await heart.getByText(/median of 8 beats/i).waitFor();
  await phases.locator('button[data-phase="AV"]').click();
  assert.match(await heart.locator("figcaption").innerText(), /-150 to -56 ms/);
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
    page.setDefaultTimeout(20000);
    page.on("pageerror", error => errors.push(error.message));
    const nav = page.locator('nav[aria-label="Atlas pages"]');
    const checkWidth = async () => {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "Page is wider than the viewport");
    };
    await page.goto(origin);
    await checkViewer(page, width, checkWidth);
    if (width === 320 || width === 1360) {
      await page.getByRole("link", { name: /Explore the ECG and its age estimates/ }).click();
      await page.locator('.phase-selector button[aria-pressed="true"]').filter({ hasText: /AV conduction/ }).waitFor();
      assert.equal(new URL(page.url()).searchParams.get("phase"), "AV");
    } else {
      await nav.getByRole("link", { name: /participant/i }).click();
    }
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
    await page.waitForURL(url => url.searchParams.get("phase") === "P");
    await nav.getByRole("link", { name: /^results$/i }).click();
    await page.waitForURL(url => url.pathname.startsWith("/results"));
    await page.getByRole("tab", { name: /locked null/i }).click();
    await page.getByRole("tabpanel", { name: /mortality test was null/i }).waitFor();
    await checkWidth();
    await checkTrace(page, width, {
      slide: "null", finding: /0\.983–1\.039/, caveat: /cannot rule out/,
      source: "reveal_result.json", paperPage: 35, nLinks: 3, save: true,
    });
    await page.keyboard.press("ArrowRight");
    await page.waitForURL(url => url.searchParams.get("beat") === "2");
    if (width === 320 || width === 1360) {
      await page.goto(origin + "/results/?slide=question&participant=00420_hr&extra=private-query");
      await page.locator(".deck-visual-context").filter({ hasText: "00420_hr" }).waitFor();
      await checkTrace(page, width, {
        slide: "question-00420_hr", finding: /00420_hr/, caveat: /cannot establish accuracy/,
        source: "ecgProfiles.json", paperPage: 33, nLinks: 3, save: true,
      });
      for (const result of [
        { slide: "direction", finding: /0\.0326/, caveat: /Holm-adjusted p = 0\.069/,
          source: "perturbation_direction_gate.csv", paperPage: 7, nLinks: 4 },
        { slide: "transport", finding: /1\.225/, caveat: /0\.763–1\.136/,
          source: "chapman_phenotype_test.csv", paperPage: 37, nLinks: 2 },
        { slide: "atlas", finding: /s1045/, caveat: /cannot measure change/,
          source: "ctBodyAssociations.json", paperPage: 30, nLinks: 5 },
        { slide: "boundary", finding: /selected record/, caveat: /movement test was null/,
          source: "CLAIM_TO_ARTIFACT_LEDGER.md", paperPage: 19, nLinks: 4 },
      ]) {
        await page.getByRole("tab", { name: new RegExp(result.slide, "i") }).click();
        await checkTrace(page, width, result);
      }
    }
    assert.deepEqual(errors, []);
    console.log("Atlas, ECG windows, filters, record selection, results and evidence notes passed at " + width + "px.");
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
