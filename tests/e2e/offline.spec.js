// The offline copy: once the service worker has seen the group page, it opens without a network.
// Chromium only: Playwright drives service workers reliably there.
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { test, expect } = require('@playwright/test');

const THURSDAY_1030 = new Date('2026-10-15T10:30:00+02:00');

test.use({ serviceWorkers: 'allow' });

test('the group page and its plan open offline from the saved copy', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers are tested in Chromium');
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/WCY26KY3S1/');
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(page.locator('#offlineNotice')).toBeHidden();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  // the first visit is not yet controlled by the worker; the second one goes through it and is saved
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(page.locator('.lesson').first()).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(page.locator('#offlineNotice')).toBeVisible();
  await expect(page.locator('#offlineNotice')).toContainText('offline');
  // the tools' code is a file of its own, never opened so far: the worker has it too
  const tools = page.locator('#toolsBtn');
  if (await tools.isVisible()) await tools.click();
  await page.locator('#tt-analysis').click();
  await page.locator('#statsBtn').click();
  await expect(page.locator('#toolTitle')).toHaveText('Statystyki planu');

  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('#offlineNotice')).toBeHidden();
});

test('the manifest and the worker are served from the site', async ({ request }) => {
  const manifest = await request.get('/WCY26KY3S1/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).start_url).toBe('./');
  const sw = await request.get('/sw.js');
  expect(sw.headers()['content-type']).toMatch(/javascript/);
  expect(await sw.text()).toMatch(/var VERSION = '[0-9a-f]{16}';/);
  expect(await sw.text()).toMatch(/save-offline/);  // the worker takes the "save on the device" request
  expect((await request.get('/robots.txt')).ok()).toBe(true);
  expect(await (await request.get('/.well-known/security.txt')).text()).toContain('Contact: ');
  expect((await request.get('/prywatnosc/')).ok()).toBe(true);
});

test('the save button asks the worker for the plan now and reports when it is saved', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers are tested in Chromium');
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/WCY26KY3S1/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  // the button shows up once the worker is registered; it sits in the Plan tab of the tools
  const tools = page.locator('#toolsBtn');  // on desktop the tools sit in a side panel
  if (await tools.isVisible()) await tools.click();
  await expect(page.locator('#saveBtn')).toBeVisible();
  await page.locator('#saveBtn').click();
  await expect(page.locator('#toast')).toContainText('Plan zapisany na urządzeniu');
  await expect(page.locator('#saveBtnText')).toHaveText('Zapisano na urządzeniu');
  // the worker really saved the page, the plan and the manifest in its cache
  const saved = await page.evaluate(async () => {
    const found = {};
    for (const key of await window.caches.keys()) {
      const cache = await window.caches.open(key);
      for (const rel of ['', 'plan.ics', 'manifest.webmanifest']) {
        if (await cache.match(rel)) found[rel] = true;
      }
    }
    return Object.keys(found).sort();
  });
  expect(saved).toEqual(['', 'manifest.webmanifest', 'plan.ics']);
});

test('a server in trouble gives way to the saved plan', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers are tested in Chromium');
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/WCY26KY3S1/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(page.locator('.lesson').first()).toBeVisible();
  let refused = 0;
  await context.route('**/plan.ics', (route) => { refused++; return route.fulfill({ status: 503, body: 'down' }); });
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  expect(refused).toBeGreaterThan(0);
});

/* The built site behind a server that can publish an update: a new worker version whose group script has a new name,
   and the old name gone, as after a deploy. */
async function updatableSite(baseURL) {
  const site = { updated: false, url: '', close: () => {} };
  const NEW = 'assets/group-app-ffffffff.js';
  let old = '';
  const published = fs.readdirSync(path.join(__dirname, '../../site'), { recursive: true })
    .map((file) => '/' + String(file).split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1'));
  const server = http.createServer(async (req, res) => {
    try {
      const wanted = site.updated && req.url === '/' + NEW ? '/' + old : req.url;
      const known = published.find((address) => address === wanted);  // only the built files, whatever is asked for
      if (!known || (site.updated && req.url === '/' + old)) { res.writeHead(404).end(); return; }
      const answer = await fetch(baseURL + known);
      let body = Buffer.from(await answer.arrayBuffer());
      if (req.url === '/sw.js') {
        const sw = body.toString('utf-8');
        old = /assets\/group-app-[0-9a-f]{8}\.js/.exec(sw)[0];
        if (site.updated) body = Buffer.from(sw.replace(/VERSION = '\w+'/, "VERSION = '0123456789abcdef'").replace(old, NEW));
      }
      res.writeHead(answer.status, { 'Content-Type': answer.headers.get('content-type'), 'Cache-Control': 'no-store' }).end(body);
    } catch { res.writeHead(502).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(null)));
  site.url = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`;
  site.close = () => { server.closeAllConnections(); server.close(); };
  return site;
}

test('a saved plan still opens offline after the site was updated', async ({ page, context, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'service workers are tested in Chromium');
  const site = await updatableSite(baseURL);
  try {
    await page.clock.setFixedTime(THURSDAY_1030);
    await page.goto(site.url + '/WCY26KY3S1/');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const tools = page.locator('#toolsBtn');
    if (await tools.isVisible()) await tools.click();
    await page.locator('#saveBtn').click();
    await expect(page.locator('#saveBtnText')).toHaveText('Zapisano na urządzeniu');

    // the update arrives while only the front page is open
    site.updated = true;
    await page.goto(site.url + '/');
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await expect.poll(() => page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      return !r.installing && !r.waiting && r.active.state === 'activated' && !!(await window.caches.match('/assets/group-app-ffffffff.js'));
    })).toBe(true);

    await context.setOffline(true);
    await page.goto(site.url + '/WCY26KY3S1/');
    await expect(page.locator('.lesson').first()).toBeVisible();
    await expect(page.locator('#offlineNotice')).toBeVisible();

    // the old script stays only because the saved plan loads it; one cache holds everything
    const cached = await page.evaluate(async () => {
      const names = await window.caches.keys();
      const reqs = await (await window.caches.open(names[0])).keys();
      return { caches: names.length, scripts: reqs.map((r) => new URL(r.url).pathname).filter((p) => /group-app/.test(p)).length };
    });
    expect(cached).toEqual({ caches: 1, scripts: 2 });
  } finally {
    site.close();
  }
});

test('plans saved by an older version move to the new cache, and code nothing loads is dropped', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'service workers are tested in Chromium');
  // what a worker of version 2.1 left behind: its own cache, with a plan and a script no saved page names
  // (planted from the privacy page, which registers no worker: the new one must find it already there)
  await page.goto('/prywatnosc/');
  await page.evaluate(async () => {
    const old = await window.caches.open('planwat:' + location.origin + '/:00000000000000aa');
    await old.put('/OLDGROUP/plan.ics', new Response('saved before'));
    await old.put('/assets/group-app-00000000.js', new Response('unused'));
  });
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect.poll(() => page.evaluate(() => window.caches.keys().then((k) => k.length))).toBe(1);
  await expect.poll(() => page.evaluate(async () => !!(await window.caches.match('/assets/group-app-00000000.js')))).toBe(false);
  expect(await page.evaluate(async () => (await window.caches.match('/OLDGROUP/plan.ics')).text())).toBe('saved before');
});

test('Chromium finds nothing that stops the front page, a group and the map from being installed', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'installability is read from Chromium');
  for (const path of ['/', '/WCY26KY3S1/', '/mapa/']) {
    await page.goto(path);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true)).catch(() => {});
    await page.reload();
    const cdp = await context.newCDPSession(page);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    expect(installabilityErrors, path).toEqual([]);
    expect((await cdp.send('Page.getAppManifest')).errors, path).toEqual([]);
  }
});

test('an install button appears when the browser offers installation, and asks it to prompt', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-safari', 'iOS has no install prompt: it shows a Safari hint instead');
  await page.addInitScript(() => { window.__prompted = 0; });
  await page.goto('/WCY26KY3S1/');
  await expect(page.locator('#installBtn')).toBeHidden();
  await page.evaluate(() => {
    const e = /** @type {any} */ (new Event('beforeinstallprompt', { cancelable: true }));
    e.prompt = () => { window.__prompted++; return Promise.resolve(); };
    window.dispatchEvent(e);
  });
  const tools = page.locator('#toolsBtn'); // on desktop the tools sit in a side panel
  if (await tools.isVisible()) await tools.click();
  await expect(page.locator('#installBtn')).toBeVisible();
  await page.locator('#installBtn').click();
  expect(await page.evaluate(() => window.__prompted)).toBe(1);
  await expect(page.locator('#installBtn')).toBeHidden();
});
