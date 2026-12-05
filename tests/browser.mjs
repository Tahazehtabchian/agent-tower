import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createTower } from '../dist/server/main.js';

const edge = join(process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)', 'Microsoft/Edge/Application/msedge.exe');
const executablePath = process.env.TOWER_BROWSER || (existsSync(edge) ? edge : undefined);
const port = Number(process.env.TOWER_TEST_PORT || 4190);
const origin = 'http://127.0.0.1:' + port;
const data = mkdtempSync(join(tmpdir(), 'tower-ui-'));
const output = 'test-results';
mkdirSync(output, { recursive: true });
const { server } = createTower({ TOWER_DATA_DIR: data, TOWER_ORIGIN: origin });
let browser;
let installContext;
try {
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  const launch = { executablePath, headless: true, args: ['--disable-background-networking'] };
  installContext = await chromium.launchPersistentContext(join(data, 'browser-profile'), launch);
  const installPage = installContext.pages()[0];
  await installPage.goto(origin);
  const cdp = await installContext.newCDPSession(installPage);
  const manifest = await cdp.send('Page.getAppManifest');
  assert.deepEqual(manifest.errors, []);
  const installability = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(installability.installabilityErrors, []);
  await installContext.close();
  installContext = undefined;
  browser = await chromium.launch(launch);
  const demoPin = '26031857';
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 940 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write']
  });
  await desktop.route('https://api.github.com/repos/Tahazehtabchian/agent-tower/releases/latest', route =>
    route.fulfill({ json: { tag_name: 'v1.0.10' }, headers: { 'Access-Control-Allow-Origin': '*' } }));
  const page = await desktop.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  await page.locator('[name="pin"]').fill(demoPin);
  await page.locator('form[data-form="login"] button.primary').click();
  await page.locator('.building').first().waitFor();
  assert.equal(await page.locator('.building').count(), 3);
  await page.locator('.release-badge.has-update').click();
  assert.match(await page.locator('#update-status').textContent(), /1\.0\.10/);
  await page.locator('[data-action="copy-update"][data-value="powershell"]').click();
  await page.locator('#notice:not([hidden])').waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /git pull --ff-only/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto(origin + '/#new/instagram');
  await page.locator('[name="title"]').fill('Synthetic Bookshop');
  await page.locator('[name="brief"]').fill('A short introduction to a fictional bookshop');
  await page.locator('form[data-form="project"] button').click();
  await page.waitForURL('**/#project/*');
  const project = page.url().split('/').at(-1);
  assert.equal(await page.locator('a[download]').count(), 0);
  for (let index = 0; index < 6; index++) {
    const form = page.locator('form[data-form="stage"][data-revision="' + index + '"]');
    await form.locator('textarea').fill('Synthetic stage ' + index);
    await form.locator('button[value="yes"]').click();
  }
  const file = page.waitForEvent('download');
  await page.locator('a[href*="/markdown"]').click();
  assert.equal((await file).suggestedFilename(), 'tower-production.md');
  assert.equal(await page.locator('a[href$="/video"]').count(), 0);
  await page.goto(origin + '/#knowledge');
  await page.locator('[name="title"]').fill('Synthetic brand guide');
  await page.locator('[name="origin"]').fill('demo.md');
  await page.locator('select[name="project"]').selectOption(project);
  await page.locator('[name="text"]').fill('Bookshop uses a clear, informal tone.');
  await page.locator('form[data-form="source"] button').click();
  await page.locator('[data-action="source-approve"]').click();
  await page.locator('.source .succeeded').waitFor();
  await page.goto(origin + '/#assistant/' + project);
  await page.locator('[name="subject"]').fill('What tone does the Bookshop use?');
  await page.locator('form[data-form="run"] button').click();
  await page.waitForURL('**/#run/*');
  assert.match(await page.locator('textarea[name="result"]').inputValue(), /clear, informal tone/);
  for (const url of ['https://chatgpt.com/', 'https://claude.ai/', 'https://gemini.google.com/']) {
    assert.equal(await page.locator('main a[href="' + url + '"]').count(), 1);
  }
  assert.deepEqual(errors, []);

  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 940 }, isMobile: width === 390 });
    const check = await context.newPage();
    check.on('pageerror', error => errors.push(error.message));
    await check.goto(origin);
    await check.locator('[name="pin"]').fill(demoPin);
    await check.locator('form[data-form="login"] button.primary').click();
    await check.locator('.building').first().waitFor();
    for (const lang of ['fa', 'en']) {
      const controls = check.locator(width === 390 ? '.sidebar .preferences' : '.topbar .preferences');
      if (lang === 'en') await controls.locator('[data-action="language"]').click();
      for (const theme of ['light', 'dark']) {
        if (await check.locator('html').getAttribute('data-theme') !== theme) await controls.locator('[data-action="theme"]').click();
        for (const path of ['home', 'instagram']) {
          await check.goto(origin + '/#' + path);
          await check.locator(path === 'home' ? '.hero h1' : '.map-row').first().waitFor();
          await check.evaluate(() => document.fonts.ready);
          assert.equal(await check.locator('html').getAttribute('dir'), lang === 'fa' ? 'rtl' : 'ltr');
          assert.equal(await check.locator('html').getAttribute('data-theme'), theme);
          assert.ok(await check.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          if (path === 'home') {
            assert.ok(await check.locator('main img').evaluateAll(images => images.every(img => img.complete && img.naturalWidth > 0)));
          } else {
            assert.equal(await check.locator('.map-row .role-card').count(), 21);
            assert.equal(await check.locator('.owner-card').count(), 1);
            await check.locator('#role-search').fill('Trend scout');
            assert.equal(await check.locator('.map-row .role-card:not([hidden])').count(), 1);
            await check.locator('#role-search').clear();
          }
          await check.screenshot({ path: join(output, [path, width, lang, theme].join('-') + '.png'), fullPage: true });
        }
      }
    }
    if (width === 390) {
      await check.locator('[data-action="menu"]').click();
      assert.equal(await check.locator('[data-action="menu"]').getAttribute('aria-expanded'), 'true');
      await check.locator('.sidebar a[href="#knowledge"]').click();
      await check.locator('form[data-form="source"]').waitFor();
      assert.equal(await check.locator('[data-action="menu"]').getAttribute('aria-expanded'), 'false');
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('Browser verified 16 screenshots across two routes, two widths, both languages and both themes.');
  console.log('Installability, owner login, production export, case-scoped brand source and assistant were verified.');
} finally {
  await installContext?.close();
  await browser?.close();
  if (server.listening) await new Promise(resolve => server.close(resolve));
  rmSync(data, { recursive: true, force: true });
}
