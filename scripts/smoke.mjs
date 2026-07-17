// Headless runtime smoke test for the atlas.
// Verifies the 3D universe renders, search works, the camera flies, and the
// agent's local planner drives the atlas. Requires the dev server running
// (`npm run dev`) and playwright-core with a Chromium available.
//
//   npm run dev &            # in one shell
//   npm run test:smoke       # in another
//
// Env: BASE_URL (default http://localhost:5173), CHROMIUM_PATH (else channel).
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const EXE = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

const launchOpts = {
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
};
try {
  await (await import('node:fs')).promises.access(EXE);
  launchOpts.executablePath = EXE;
} catch {
  launchOpts.channel = 'chromium';
}

let browser;
try {
  browser = await chromium.launch(launchOpts);
} catch (e) {
  console.log('SKIP: no Chromium available for smoke test —', String(e).split('\n')[0]);
  process.exit(0);
}

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));

const checks = [];
const check = (name, ok, detail) => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`);
};

try {
  await page.goto(BASE, { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('canvas', { timeout: 15000 });
  await page.waitForTimeout(3000);

  const box = await page.locator('canvas').first().boundingBox();
  check('canvas renders', !!box && box.width > 100 && box.height > 100, box && `${Math.round(box.width)}×${Math.round(box.height)}`);

  // Agent local planner.
  await page.getByTitle('Open the AI Navigator').click();
  await page.waitForTimeout(300);
  await page.fill('.agent-input', 'explain utilitarianism');
  await page.locator('.agent-input-row button[type=submit]').click();
  await page.waitForTimeout(2500);
  const reply = (await page.locator('.msg-assistant .msg-body').allInnerTexts()).join(' ');
  check('agent answers (local planner)', /utilitarian/i.test(reply), reply.slice(0, 40));

  // Search + fly-to.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+KeyK');
  await page.waitForTimeout(300);
  await page.fill('.palette-input', 'godel');
  await page.waitForTimeout(400);
  const results = await page.locator('.palette-item .pi-label').allInnerTexts();
  check('search finds nodes', results.length > 0, results[0]);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1800);
  const crumb = await page.locator('.breadcrumb .crumb').allInnerTexts();
  check('camera flies (breadcrumb updates)', crumb.length > 2, crumb.join(' › '));
} catch (e) {
  check('run completed', false, String(e).split('\n')[0]);
}

check('no uncaught page errors', pageErrors.length === 0, pageErrors[0]);
await browser.close();

const failed = checks.filter((c) => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
process.exit(failed.length ? 1 : 0);
