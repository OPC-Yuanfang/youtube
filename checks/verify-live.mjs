// checks/verify-live.mjs — the site's own functional gate, run by verify_live
// against the deployed URL (SHIPSITE_URL) in Chromium and WebKit.
//
// What it drives, the way a visitor would:
//   1. thumb-extract on / with the platform's real fixture first (the gift of
//      the magi text — not a link, so the honest result is the tool's clear
//      invalid-input error, never a fake result), then the real path with a
//      real public video: five tier rows with real pixel sizes, a JPEG
//      download checked by its first bytes, keyboard operation, reset,
//      invalid input, and a video whose HD tiers do not exist.
//   2. The contact form against the live Worker (empty submit rejected, real
//      submit stored, status line reports it).
//   3. Every page opened once: h1 present, no horizontal overflow at 390, no
//      console errors, no failed same-origin requests; the tool loop again in
//      a phone context (390x844, touch, no WebGPU).
// Prints one VERIFY_LIVE line and exits 0 only when everything passed.
import { chromium, webkit } from "playwright";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const base = process.env.SHIPSITE_URL;
if (!base) {
  console.error("SHIPSITE_URL is required");
  process.exit(2);
}
const browserName = process.env.SHIPSITE_BROWSER || "chromium";
const results = {
  controls: [],
  downloads: [],
  overflow: [],
  consoleErrors: [],
  failedRequests: [],
  realInput: [],
};
let pass = true;
const fail = (detail) => {
  pass = false;
  return detail;
};
const note = (name, ok, detail) => {
  results.controls.push({ name, ok, detail });
  if (!ok) pass = false;
};

function fixtureText() {
  const raw = process.env.SHIPSITE_FIXTURES;
  if (raw) {
    try {
      const manifest = JSON.parse(readFileSync(raw, "utf8"));
      const assignment = (manifest.assignments ?? []).find((entry) => entry.tool === "thumb-extract");
      if (assignment) {
        const fixture = manifest.fixtures?.[assignment.fixture];
        if (fixture?.file) {
          const text = readFileSync(path.join(process.cwd(), manifest.dir, fixture.file), "utf8");
          return { text, fixture: assignment.fixture, words: text.split(/\s+/).filter(Boolean).length };
        }
      }
    } catch {
      // fall through to the synthetic fixture
    }
  }
  const synthetic = `长久以来，有一件事我一直没有告诉任何人。那年冬天，我第一次真正明白了一句话的含义，虽然它只有短短几个字。故事从一个下雪的傍晚开始，街上的灯一盏一盏亮起来，我握着手里的信，站在门口很久。信是我最好的朋友写来的，他说他要搬去很远的城市，问我愿不愿意在他走之前见一面。我当然愿意。我们见了面，聊了很多，聊到天黑，聊到路灯把我们的影子拉得很长。他走了以后，我把那封信读了一遍又一遍，然后把它们收进抽屉。多年以后我打开抽屉，信纸已经发黄，但字迹还清楚。我想，如果那天我没有去见他，现在我会后悔吗？答案显然是会的。所以每当你犹豫要不要见一个人、要不要说一句话，就想想那年的雪和那盏灯。`.repeat(12);
  return { text: synthetic, fixture: "synthetic-long-text", words: synthetic.split(/\s+/).filter(Boolean).length };
}

async function openPage(browser, { width, height, mobile, touch } = {}) {
  const context = await browser.newContext({
    viewport: width ? { width, height } : undefined,
    isMobile: !!mobile,
    hasTouch: !!touch,
  });
  if (mobile) {
    await context.addInitScript(() => {
      delete Navigator.prototype.gpu;
    });
  }
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/^\[Report Only\]/.test(text) || /delivered in report-only mode/.test(text)) return;
    // Only the site's own origin counts. The tool's tier probes legitimately
    // 404 on i.ytimg.com when a video has no such tier — that is the feature
    // under test (the missing-tier mark), not a broken page.
    const url = message.location()?.url ?? "";
    if (/^https?:/i.test(url) && !url.startsWith(base)) return;
    results.consoleErrors.push(text.slice(0, 300));
  });
  page.on("requestfailed", (request) => {
    const url = request.url();
    if (url.startsWith(base)) results.failedRequests.push(`failed ${request.method()} ${url} ${request.failure()?.errorText ?? ""}`.trim());
  });
  page.on("response", (response) => {
    const url = response.url();
    if (url.startsWith(base) && response.status() >= 400) {
      // The browser's default /favicon.ico probe is not a broken site path.
      if (new URL(url).pathname === "/favicon.ico") return;
      results.failedRequests.push(`${response.status()} ${url}`);
    }
  });
  return { context, page };
}

async function measureOverflow(page, name, width) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  if (scrollWidth > width + 1) results.overflow.push(`${name}: scrollWidth ${scrollWidth} > ${width}`);
}

async function checkFirstScreen(page, width) {
  const state = await page.evaluate(() => {
    const tool = document.querySelector('[data-tool="thumb-extract"]');
    const input = document.querySelector('[data-tool-input="source"]');
    const primary = document.querySelector('[data-jtbd-action="extract"]');
    const rect = (element) => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { top: Math.round(box.top), bottom: Math.round(box.bottom) };
    };
    return { tool: rect(tool), input: rect(input), primary: rect(primary), innerHeight: window.innerHeight };
  });
  if (!state.tool || !state.input || !state.primary) return fail(`first screen: tool controls missing at ${width}px`);
  const onScreen = state.input.bottom <= state.innerHeight && state.primary.bottom <= state.innerHeight;
  note(`first screen ${width}px: input+primary visible without scrolling`, onScreen, `primary bottom ${state.primary.bottom} / viewport ${state.innerHeight}`);
  return onScreen;
}

// The wall opens at once on the tiers' canonical sizes; data-state="result" is
// the settled signal — every tier probe has answered, missing tiers marked.
const awaitSettled = (page) =>
  page.waitForSelector('[data-tool="thumb-extract"][data-state="result"]', { timeout: 45_000 });

async function runTool(page, source) {
  await page.locator('[data-tool-input="source"]').fill(source);
  await page.locator('[data-jtbd-action="extract"]').click();
  await awaitSettled(page);
}

async function toolCoreFlow(browser, label, { width, height, mobile, touch, withDownload }) {
  const { context, page } = await openPage(browser, { width, height, mobile, touch });
  try {
    await page.goto(base + "/", { waitUntil: "load" });
    await page.waitForSelector('[data-tool="thumb-extract"]');
    await checkFirstScreen(page, width);

    // Real path: a real public video (watch URL), run the way a visitor does.
    const started = Date.now();
    await runTool(page, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    const rows = await page.locator(".tier-row").count();
    note(`${label}: five tier rows render`, rows === 5, `rows=${rows} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
    const outputText = await page.locator("#yt-output").innerText();
    note(
      `${label}: HD tier shows real pixel size and i.ytimg filename`,
      outputText.includes("1280×720") && outputText.includes("maxresdefault.jpg"),
      outputText.includes("1280×720") ? "1280×720 + maxresdefault.jpg shown" : outputText.slice(0, 120),
    );
    const output = await page.locator("#yt-output").boundingBox();
    note(
      `${label}: result starts on the first screen`,
      !!output && output.y < height,
      output ? `result top ${Math.round(output.y)} / viewport ${height}` : "no result box",
    );

    if (withDownload) {
      mkdirSync(".cache/verify-downloads", { recursive: true });
      const target = path.join(".cache/verify-downloads", `${label}-maxresdefault.jpg`);
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 30_000 }),
        page.locator('[data-download="maxresdefault"]').click(),
      ]);
      await download.saveAs(target);
      const bytes = readFileSync(target);
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      const bigEnough = bytes.length > 10_000;
      results.downloads.push({
        name: `${label} maxresdefault jpg`,
        ok: isJpeg && bigEnough,
        type: isJpeg ? "JPEG" : bytes.subarray(0, 4).toString("hex"),
        bytes: bytes.length,
      });
      const named = download.suggestedFilename() === "dQw4w9WgXcQ-maxresdefault.jpg";
      note(`${label}: download keeps the video-id + tier filename`, named, download.suggestedFilename());
      if (!isJpeg || !bigEnough) fail(`${label} download: ${bytes.length} bytes, jpeg=${isJpeg}`);

      // 保存格式 select: PNG converts the same tier in-browser; filename follows.
      try {
        await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
      } catch {
        // webkit or denied: the tool's execCommand fallback covers the copy below.
      }
      await page.locator("#yt-format").selectOption("png");
      const [pngDownload] = await Promise.all([
        page.waitForEvent("download", { timeout: 30_000 }),
        page.locator('[data-download="maxresdefault"]').click(),
      ]);
      const pngTarget = path.join(".cache/verify-downloads", `${label}-maxresdefault.png`);
      await pngDownload.saveAs(pngTarget);
      const pngBytes = readFileSync(pngTarget);
      const isPng = pngBytes[0] === 0x89 && pngBytes.subarray(1, 4).toString() === "PNG";
      const pngOk = isPng && pngBytes.length > 5_000 && pngDownload.suggestedFilename().endsWith(".png");
      results.downloads.push({
        name: `${label} maxresdefault png (converted)`,
        ok: pngOk,
        type: isPng ? "PNG" : pngBytes.subarray(0, 4).toString("hex"),
        bytes: pngBytes.length,
      });
      note(`${label}: save-format PNG converts in-browser`, pngOk, `${pngDownload.suggestedFilename()} ${pngBytes.length}B`);
      if (!pngOk) fail(`${label}: PNG download wrong (${pngDownload.suggestedFilename()}, ${pngBytes.length}B)`);
      await page.locator("#yt-format").selectOption("jpg");

      // ZIP: every tier packed client-side into one archive.
      const [zipDownload] = await Promise.all([
        page.waitForEvent("download", { timeout: 30_000 }),
        page.locator('[data-download="zip"]').click(),
      ]);
      const zipTarget = path.join(".cache/verify-downloads", `${label}-tiers.zip`);
      await zipDownload.saveAs(zipTarget);
      const zipBytes = readFileSync(zipTarget);
      const isZip = zipBytes[0] === 0x50 && zipBytes[1] === 0x4b;
      const zipOk = isZip && zipBytes.length > 10_000;
      results.downloads.push({
        name: `${label} five-tier zip`,
        ok: zipOk,
        type: isZip ? "ZIP/PK" : zipBytes.subarray(0, 4).toString("hex"),
        bytes: zipBytes.length,
      });
      note(`${label}: ZIP packs every tier into one archive`, zipOk, `${zipBytes.length}B`);
      if (!zipOk) fail(`${label}: zip download wrong (${zipBytes.length}B)`);

      // 复制直链: the pressed button answers with its own copied state (and
      // the clipboard really holds the link). The flip is transient, so wait
      // for it instead of reading the label in the same tick as the click.
      const copyButton = page.locator('[data-copy="maxresdefault"]');
      await copyButton.click();
      await page
        .waitForFunction(
          () => document.querySelector('[data-copy="maxresdefault"]')?.textContent?.includes("已复制直链"),
          { timeout: 5_000 },
        )
        .catch(() => {});
      const copiedLabel = await copyButton.innerText();
      const clip = await page.evaluate(() => navigator.clipboard?.readText().catch(() => "") ?? "");
      note(
        `${label}: copy-link button flips to its copied state`,
        copiedLabel.includes("已复制直链") && clip.includes("i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"),
        `${copiedLabel.slice(0, 12)} clipboard=${clip.slice(0, 60)}`,
      );
    }

    // Keyboard: clear the field, type a youtu.be link, press Enter — same result path.
    await page.locator('[data-tool-input="source"]').press("Control+a");
    await page.locator('[data-tool-input="source"]').press("Delete");
    await page.keyboard.type("https://youtu.be/dQw4w9WgXcQ");
    await page.keyboard.press("Enter");
    await awaitSettled(page);
    note(`${label}: keyboard Enter runs the tool from a youtu.be link`, true, "youtu.be parsed");

    // Reset returns the tool to its empty, not-ready state with the waiting label.
    await page.locator(".yt-reset").click();
    const afterReset = await page.evaluate(() => {
      const input = document.querySelector('[data-tool-input="source"]');
      const primary = document.querySelector('[data-jtbd-action="extract"]');
      return { value: input ? input.value : null, label: primary ? primary.textContent?.trim() : null, disabled: primary?.getAttribute("aria-disabled") };
    });
    note(
      `${label}: reset clears the input and the primary names what it waits for`,
      afterReset.value === "" && afterReset.disabled === "true",
      `label="${afterReset.label}" aria-disabled=${afterReset.disabled}`,
    );

    // Invalid input gets the honest error, never a fake result.
    await page.keyboard.type("hello");
    await page.keyboard.press("Enter");
    const invalid = await page.locator('[role="alert"]').first().innerText();
    note(`${label}: invalid input shows the clear error`, invalid.includes("有效的视频链接或 11 位视频 ID"), invalid.slice(0, 60));

    // A video whose HD tiers do not exist: missing tiers are marked, best remaining still saves.
    await page.locator('[data-tool-input="source"]').fill("jNQXAC9IVRw");
    await page.keyboard.press("Enter");
    await awaitSettled(page);
    const missingText = await page.locator("#yt-output").innerText();
    note(
      `${label}: video without HD tiers — missing tier marked, 480×360 still offered`,
      missingText.includes("此视频没有这一档") && missingText.includes("480×360"),
      missingText.includes("此视频没有这一档") ? "missing marker + hqdefault size shown" : missingText.slice(0, 120),
    );
    const hqSave = await page.locator('[data-download="hqdefault"]').count();
    note(`${label}: the best available tier keeps its save button`, hqSave === 1, `hqdefault save buttons=${hqSave}`);
    await measureOverflow(page, `${label} home 390-equivalent`, width);
  } finally {
    await context.close();
  }
}

async function contactFlow(browser) {
  const { context, page } = await openPage(browser);
  try {
    await page.goto(base + "/contact/", { waitUntil: "load" });
    const form = page.locator('[data-shipsite-contact]');
    note("contact: form with message + email + status present", await form.count() === 1, "data-shipsite-contact");
    // Empty submit is refused with the field guidance, never a fake success.
    await form.locator('button[type="submit"]').click();
    const refused = await page.locator('[data-shipsite-status]').innerText();
    note("contact: empty submit refused with guidance", refused.includes("请先填写邮箱和留言内容"), refused.slice(0, 60));
    await form.locator('input[name="email"]').fill("qa-verify@shipsite-test.example");
    await form.locator('textarea[name="message"]').fill("自动检查：验证留言能被 Worker 存进数据库（verify-live）。");
    await form.locator('button[type="submit"]').click();
    await page.waitForSelector('[data-shipsite-status][data-ok="true"]', { timeout: 25_000 });
    const stored = await page.locator('[data-shipsite-status]').innerText();
    note("contact: real submit stored by the Worker", stored.length > 0, stored.slice(0, 60));
    await measureOverflow(page, "contact desktop", 1440);
  } finally {
    await context.close();
  }
}

async function staticPages(browser, width, name) {
  const { context, page } = await openPage(browser, width ? { width, height: 844, mobile: true, touch: true } : {});
  try {
    for (const route of ["/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/size/", "/pricing/"]) {
      await page.goto(base + route, { waitUntil: "load" });
      const heading = await page.locator("h1").first().innerText();
      note(`${name} ${route}: h1 renders`, heading.trim().length > 0, heading.slice(0, 40));
      if (route === "/cookies/") {
        note(`${name} /cookies/: policy renamed per compliance plan`, heading.includes("Cookie 政策"), heading.slice(0, 30));
      }
      if (route === "/size/") {
        const rows = await page.locator(".yt-table tbody tr").count();
        const checked = await page.locator(".yt-checked time").count();
        note(`${name} /size/: five-tier table with its checked date`, rows === 5 && checked === 1, `rows=${rows} checked=${checked}`);
        if (rows !== 5 || checked !== 1) fail(`${name} /size/: table rows=${rows} checked=${checked}`);
        const ladder = await page.locator(".yt-ladder svg").count();
        const backToTool = await page.locator('main a[href="/"]').count();
        note(`${name} /size/: ladder + way back to the tool`, ladder === 1 && backToTool >= 1, `ladder=${ladder} back=${backToTool}`);
        if (ladder !== 1 || backToTool < 1) fail(`${name} /size/: ladder=${ladder} back=${backToTool}`);
      }
      if (route === "/pricing/") {
        const sellControls = await page.locator("[data-shipsite-checkout], [data-shipsite-cta]").count();
        note(`${name} /pricing/: free-first — no checkout or sign-in control`, sellControls === 0, `selling controls=${sellControls}`);
        if (sellControls !== 0) fail(`${name} /pricing/: ${sellControls} checkout/sign-in controls on a free-first site`);
        const plans = await page.locator(".plan-card").count();
        note(`${name} /pricing/: the three plans render`, plans === 3, `plan cards=${plans}`);
        if (plans !== 3) fail(`${name} /pricing/: plan cards=${plans}`);
        const toggle = page.locator(".billing-toggle button");
        const toggleCount = await toggle.count();
        note(`${name} /pricing/: billing toggle with two states`, toggleCount === 2, `buttons=${toggleCount}`);
        if (toggleCount !== 2) fail(`${name} /pricing/: billing toggle buttons=${toggleCount}`);
        else {
          await toggle.nth(1).click();
          const annualState = await page.evaluate(() => ({
            billing: document.querySelector(".plan-grid")?.getAttribute("data-billing") ?? null,
            featured: document.querySelector(".plan-card.featured .plan-name")?.textContent ?? null,
            pressed: document.querySelectorAll('.billing-toggle button[aria-pressed="true"]').length,
          }));
          const annualOk =
            annualState.billing === "annual" &&
            annualState.featured === "Pro（年付）" &&
            annualState.pressed === 1;
          note(`${name} /pricing/: annual moves the featured card`, annualOk, JSON.stringify(annualState));
          if (!annualOk) fail(`${name} /pricing/: annual state ${JSON.stringify(annualState)}`);
          await toggle.nth(0).click();
          const monthlyName = await page.evaluate(
            () => document.querySelector(".plan-card.featured .plan-name")?.textContent ?? null,
          );
          note(`${name} /pricing/: monthly restores the featured card`, monthlyName === "Pro", monthlyName ?? "null");
          if (monthlyName !== "Pro") fail(`${name} /pricing/: monthly featured=${monthlyName}`);
        }
      }
      if (width) await measureOverflow(page, `${name} ${route} @${width}`, width);
    }
  } finally {
    await context.close();
  }
}

async function realFixtureRun(browser) {
  const { context, page } = await openPage(browser);
  const fixture = fixtureText();
  try {
    await page.goto(base + "/", { waitUntil: "load" });
    await page.waitForSelector('[data-tool="thumb-extract"]');
    const started = Date.now();
    await page.locator('[data-tool-input="source"]').fill(fixture.text);
    await page.locator('[data-jtbd-action="extract"]').click();
    await page.waitForSelector('[role="alert"]', { timeout: 30_000 });
    const alert = await page.locator('[role="alert"]').first().innerText();
    const noFakeResults = (await page.locator(".tier-wall").count()) === 0;
    const honest = alert.includes("有效的视频链接或 11 位视频 ID") && noFakeResults;
    results.realInput.push({
      tool: "thumb-extract",
      fixtures: [fixture.fixture],
      ok: honest,
      finished: true,
      seconds: (Date.now() - started) / 1000,
      detail: `${fixture.words}-word text (not a video) → honest invalid-input error, no fake results${process.env.SHIPSITE_FIXTURES ? "" : " [platform manifest absent; synthetic long text]"}`,
    });
    if (!honest) fail(`fixture run: alert="${alert.slice(0, 60)}" fakeResults=${!noFakeResults}`);
  } finally {
    await context.close();
  }
}

// The platform's verify_live runs this script once per browser with
// SHIPSITE_BROWSER set ("chromium" or "webkit"); default to chromium when it
// is not set (a direct local run). The phone context is always Chromium:
// WebKit has no isMobile and no WebGPU to delete.
const which = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();
const launchMain = () => (which === "webkit" ? webkit.launch() : chromium.launch());
const label = which === "webkit" ? "webkit" : "chromium";

const browser = await launchMain();
try {
  await realFixtureRun(browser); // the platform's real input first
  await toolCoreFlow(browser, `${label}-desktop`, { width: 1440, height: 900, withDownload: true });
  await contactFlow(browser);
  await staticPages(browser, null, `${label}-desktop`);
} finally {
  await browser.close();
}

// Phone context: the core loop again at 390x844, touch, no WebGPU.
const chromiumPhone = await chromium.launch();
try {
  await toolCoreFlow(chromiumPhone, "chromium-phone", { width: 390, height: 844, mobile: true, touch: true, withDownload: false });
  await staticPages(chromiumPhone, 390, "chromium-phone");
} finally {
  await chromiumPhone.close();
}

const clean = results.overflow.length === 0 && results.consoleErrors.length === 0 && results.failedRequests.length === 0;
if (!clean) pass = false;
console.log(
  "VERIFY_LIVE " +
    JSON.stringify({
      controls: results.controls,
      downloads: results.downloads,
      overflow: results.overflow,
      consoleErrors: results.consoleErrors,
      failedRequests: results.failedRequests.slice(0, 20),
      realInput: results.realInput,
    }),
);
process.exit(pass ? 0 : 1);
