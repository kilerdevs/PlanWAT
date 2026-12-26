// End-to-end checks of the built site in Chromium, Firefox and WebKit (desktop and phone sizes).
// The browser clock is frozen at Thursday 15 Oct 2026, 10:30 (Matematyka II is on), Europe/Warsaw.
const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const THURSDAY_1030 = new Date('2026-10-15T10:30:00+02:00');
const GROUP = '/WCY26KY3S1/';

/* Open the group page at a frozen time; collect uncaught errors, console errors and CSP violations. */
async function openGroup(page, { at = THURSDAY_1030, path = GROUP } = {}) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__csp.push(`${e.violatedDirective} blocked ${e.blockedURI || 'inline'}`);
    });
  });
  await page.clock.setFixedTime(at);
  await page.goto(path);
  await expect(page.locator('.lesson').first()).toBeVisible();
  return problems;
}

/* On desktop the tools sit in a side panel opened from "Narzędzia"; elsewhere they are under the title. */
async function openTools(page) {
  const open = page.locator('#toolsBtn');
  if (await open.isVisible() && (await open.getAttribute('aria-expanded')) !== 'true') await open.click();
}
async function closeTools(page) {
  if ((await page.locator('#toolsBtn').getAttribute('aria-expanded')) === 'true') await page.locator('#toolsClose').click();
}
/* The tools have three tabs (Plan, Eksport, Analiza): open the one that holds a button, then press it. */
async function showTool(page, selector) {
  const button = page.locator(selector);
  if (await button.isVisible()) return;
  await openTools(page);
  if (await button.isVisible()) return;
  const tab = await button.evaluate((n) => n.closest('.toolpanel').id.replace('tp-', 'tt-'));
  await page.locator('#' + tab).click();
}
async function pressTool(page, selector) {
  await showTool(page, selector);
  await page.locator(selector).click();
  await toolsLoaded(page);
}
/* The first tool pressed downloads the tools' code, and only then does its sheet have anything in it (tool-sheet.js). */
async function toolsLoaded(page) {
  await expect(page.locator('html')).not.toHaveAttribute('data-tools', 'loading');
}

const weekLabel = (page) => page.locator('#weekLabel');
const ON_GROUP = /\/WCY26KY3S1\/$/;

/* Every group the build wrote into site/ (a directory holding plan.ics). */
const SITE = path.join(__dirname, '..', '..', 'site');
const GROUPS = fs.readdirSync(SITE).filter((d) => fs.existsSync(path.join(SITE, d, 'plan.ics'))).sort();

test('the root lists the groups (or goes straight to the only one) and links to a group page', async ({ page }) => {
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/');
  // The development notice is hidden for now (see src/index.html).
  // await expect(page.locator('.devnote')).toContainText('w trakcie rozwoju');
  const link = page.locator('a.group[href="WCY26KY3S1/"]');
  await expect(async () => {
    expect(ON_GROUP.test(page.url()) || (await link.count()) > 0).toBe(true);
  }).toPass();
  if (!ON_GROUP.test(page.url())) {
    await expect(page.locator('a.group')).toHaveCount(GROUPS.length);
    await page.locator('.fac-card[data-fac-card="WCY"]').click();
    await link.click();
  }
  await expect(page).toHaveURL(ON_GROUP);
  await expect(page.locator('.lesson').first()).toBeVisible();
});

test('the root shows faculty cards, and its search reaches every group', async ({ page }) => {
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/');
  await expect(page.locator('#overview')).toBeVisible();
  await expect(page.locator('.fac-card[data-fac-card="WCY"]')).toBeVisible();
  await expect(page.locator('section[data-fac-section]:not([hidden])')).toHaveCount(0);

  const search = page.locator('#groupSearch');
  await search.fill('wcy26ky3s1');
  await expect(page.locator('a.group[href="WCY26KY3S1/"]')).toBeVisible();
  await expect(page.locator('#resultCount')).toContainText('1 grupa');
  await expect(page.locator('#overview')).toBeHidden();

  await search.fill('zzz-no-such-group');
  await expect(page.locator('#noResults')).toBeVisible();

  await search.fill('');
  await expect(page.locator('#noResults')).toBeHidden();
  await expect(page.locator('#resultCount')).toBeHidden();
  await expect(page.locator('#overview')).toBeVisible();
  await expect(page.locator('section[data-fac-section]:not([hidden])')).toHaveCount(0);
});

test('the root page has no serious or critical accessibility violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/');
  // a section still fading in reads as low contrast; wait for every finite animation to end
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious).toEqual([]);
});

test('the privacy page is linked from the footer, accessible and runs no script', async ({ page }) => {
  const csp = [];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => { window.__csp = (window.__csp || []).concat(e.violatedDirective); });
  });
  await page.goto('/');
  await expect(page.locator('footer')).toContainText('PlanWAT nigdy nie poprosi Cię o adres e-mail');
  await page.locator('footer a[href="prywatnosc/"]').click();
  await expect(page).toHaveURL(/\/prywatnosc\/$/);
  await expect(page.locator('h1')).toHaveText('Prywatność i zasady');
  // a section still fading in reads as low contrast; wait for every finite animation to end
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
  // read before the scan: axe-core fetches stylesheets itself, which this page's connect-src 'none' blocks
  csp.push(...(await page.evaluate(() => window.__csp || [])));
  expect(csp).toEqual([]);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious).toEqual([]);
  // a phone reads the comparison as cards, never a table scrolled sideways; the contents jump to a section
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.locator('.toc a[href="#hosting"]').click();
  await expect(page).toHaveURL(/#hosting$/);
  await expect(page.locator('#hosting h2')).toBeInViewport();
});

test('the refresh history is linked from the footer, names each pass\'s servers and runs no script', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => { window.__csp = (window.__csp || []).concat(e.violatedDirective); });
  });
  await page.goto('/');
  await page.locator('footer a[href="stan/"]').click();
  await expect(page).toHaveURL(/\/stan\/$/);
  await expect(page.locator('h1')).toHaveText('Odświeżanie planów');
  // tests/fixtures/refresh-runs.json: the newest pass was blocked, on both servers
  await expect(page.locator('#latestTitle')).toHaveText('Zablokowany');
  await expect(page.locator('.latest .pname')).toHaveText(['plebania', 'oracle']);
  const runs = page.locator('.run');
  await expect(runs).toHaveCount(5);
  await expect(runs.nth(1).locator('.srv')).toHaveText(['oracle', 'plebania (wyłączony)']);
  // a row opens in place: the servers' shares, every faculty and the link to the run on GitHub
  const more = runs.nth(1).locator('.more');
  await expect(more).toBeHidden();
  await runs.nth(1).locator(':scope > details > summary').click();
  await expect(more).toBeVisible();
  // who crawled what as a graph; the servers' own list opens in a fold of its own
  await expect(more.locator('.graph')).toBeVisible();
  await expect(more.locator('.graph .srvn.off')).toContainText('wyłączony');
  await more.locator('.tview > summary').click();
  await expect(more.locator('.parts li.off')).toBeVisible();
  await expect(more.locator('.parts li.off')).toContainText('wyłączony');
  await expect(more.locator('.facs li')).toHaveCount(7);
  await expect(more.locator('.runlink a')).toHaveAttribute('href', /^https:\/\/github\.com\/kilerdevs\/PlanWAT\/actions\/runs\/\d+$/);
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
  expect(await page.evaluate(() => window.__csp || [])).toEqual([]);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious).toEqual([]);
  // a phone never scrolls sideways; a wide screen puts the plans and the passes side by side
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  const plans = await page.locator('#plansTitle').boundingBox();
  const passes = await page.locator('#runsTitle').boundingBox();
  expect(passes.x).toBeGreaterThan(plans.x + plans.width);
  expect(Math.abs(passes.y - plans.y)).toBeLessThan(2);
});

test('pages draw with Inter from the site itself and ask no other host for fonts', async ({ page, browserName }) => {
  const foreign = [];
  page.on('request', (r) => { if (r.resourceType() === 'font' && !r.url().startsWith('http://127.0.0.1')) foreign.push(r.url()); });
  await openGroup(page);
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded').length;
  });
  // Chromium and Firefox here have no SF Pro, so they fall back to Inter; WebKit may resolve -apple-system first
  if (browserName !== 'webkit') expect(loaded).toBeGreaterThan(0);
  expect(foreign).toEqual([]);
});

test('a group link in the wrong case goes to the group, keeping the rest of the address', async ({ page }) => {
  await page.goto('/wcy26ky3s1/?t=x#y');
  await expect(page).toHaveURL(/\/WCY26KY3S1\/\?t=x#y$/);
  await page.goto('/wcy26ky3s1');
  await expect(page).toHaveURL(/\/WCY26KY3S1\/$/);
});

test('a mistyped group link suggests the closest groups and a search', async ({ page }) => {
  const csp = [];
  page.on('console', (m) => { if (m.type() === 'error' && /Content.Security/i.test(m.text())) csp.push(m.text()); });
  const res = await page.goto('/WCY26KY3S9/');
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Nie znaleziono strony');
  const guesses = page.locator('#guess-list a');
  await expect(guesses.first()).toBeVisible();
  await expect(page.locator('#guess-list a[href="/WCY26KY3S1/"]')).toHaveCount(1);
  expect(await guesses.count()).toBeLessThanOrEqual(6);
  await expect(guesses.last()).toHaveAttribute('href', '/?q=WCY26KY3S9');
  expect(csp).toEqual([]);
});

test('an address that is no group code shows the plain 404 page', async ({ page }) => {
  await page.goto('/zupelnie/nic/');
  await expect(page.locator('h1')).toHaveText('Nie znaleziono strony');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#guess')).toBeHidden();
});

test('on a weekend without classes the next week is shown', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));

  await page.clock.setFixedTime(new Date('2026-10-17T10:30:00+02:00')); // Saturday
  await page.goto(GROUP);
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(weekLabel(page)).toHaveText('19.10–24.10');

  await page.clock.setFixedTime(new Date('2026-10-18T10:30:00+02:00')); // Sunday
  await page.goto(GROUP);
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(weekLabel(page)).toHaveText('19.10–24.10');

  expect(problems).toEqual([]);
});

test('the address bar follows the week and a week link reopens it', async ({ page }) => {
  await openGroup(page);
  const current = await weekLabel(page).textContent();
  const hist = await page.evaluate(() => history.length);
  // navigating writes the week into the address bar, without adding history entries
  await page.locator('#nextBtn').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#d=2026-10-19');
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
  await page.locator('#prevBtn').click();
  // back on the current week the address goes clean, so a later reload opens "now"
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
  await expect(weekLabel(page)).toHaveText(current);
  expect(await page.evaluate(() => history.length)).toBe(hist);

  // the week sheet's button copies the link to the week on screen
  await page.evaluate(() => {
    window.__copied = null;
    navigator.clipboard.writeText = function (/** @type {string} */ t) { window.__copied = t; return Promise.resolve(); };
  });
  await page.locator('#nextBtn').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#d=2026-10-19');
  await page.locator('#weekBtn').click();
  await page.locator('#weekCopyLink').click();
  await expect(page.locator('#toast')).toContainText('Skopiowano link do tygodnia');
  expect(await page.evaluate(() => window.__copied)).toBe(await page.evaluate(() => location.origin + '/WCY26KY3S1/#d=2026-10-19'));
  await page.keyboard.press('Escape');

  // a week link opens that week and keeps its hash — mid-week dates included; one outside the term is ignored
  await page.goto(GROUP + '#d=2026-10-21');
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
  await expect(page).toHaveURL(/#d=2026-10-21$/);
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
  await page.goto(GROUP + '#d=2026-01-01');
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(weekLabel(page)).toHaveText(current);
});

test('#nastepne jumps to the next class and leaves a clean address bar', async ({ page }) => {
  // Thursday 10:30: the next class is later the same day, in the week already on screen
  const problems = await openGroup(page, { path: GROUP + '#nastepne' });
  await expect(page).toHaveURL(ON_GROUP);
  await expect(page.locator('#weekBody .lesson[data-date="2026-10-15"][data-start="13:30"]')).toBeInViewport();
  // Friday after the last class: the next one is Monday, a week ahead — and the jump still leaves no hash
  await page.clock.setFixedTime(new Date('2026-10-16T13:30:00+02:00'));
  await page.goto(GROUP + '#nastepne');
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
  await expect(page.locator('#weekBody .lesson[data-date="2026-10-19"][data-start="09:50"]')).toBeVisible();
  await expect(page).toHaveURL(ON_GROUP);
  expect(problems).toEqual([]);
});

/* In parts, so that they run side by side: one after another these pages take longer than all the other tests */
const PARTS = 8;
for (let part = 0; part < PARTS; part++) {
  test(`every group page renders its calendar without errors (${part + 1}/${PARTS})`, async ({ page }) => {
    const groups = GROUPS.filter((_, i) => i % PARTS === part);
    test.setTimeout(60_000 + groups.length * 2_000);  // grows with timetables/
    expect(GROUPS.length).toBeGreaterThan(0);
    const problems = [];
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    await page.addInitScript(() => {
      window.__csp = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective));
    });
    await page.clock.setFixedTime(THURSDAY_1030);
    for (const group of groups) {
      await page.goto(`/${group}/`);
      await expect(page.locator('h1'), group).toHaveText(group);
      await expect(page.locator('.lesson, .session-banner').first(), group).toBeVisible();
      await expect(page.locator('.session-banner', { hasText: 'Nie udało się' }), group).toHaveCount(0);
      expect(await page.evaluate(() => window.__csp), group).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test('renders the current week from plan.ics with live status and no CSP violations', async ({ page }) => {
  const problems = await openGroup(page);
  await expect(page.locator('h1')).toHaveText('WCY26KY3S1');
  // the title search engines index is the one after the script ran: it keeps the built one
  await expect(page).toHaveTitle('Plan zajęć WCY26KY3S1 – Wydział Cybernetyki, WAT | PlanWAT');
  await expect(weekLabel(page)).toHaveText('12.10–17.10');
  await expect(page.locator('#weekMeta')).toHaveText('Tydzień 3 z 22 · 13 bloków');
  await expect(page.locator('.lesson')).toHaveCount(13);
  await expect(page.locator('.dow')).toHaveText(['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek']);

  const live = page.locator('#live');
  await expect(live).toBeVisible();
  await expect(live).toContainText('Teraz · do 11:25');
  await expect(live).toContainText('Matematyka II');
  await expect(live).toContainText('314 S');
  await expect(page.locator('.lesson.is-now .subj')).toHaveText('Matematyka II');
  await expect(page.locator('.lesson.is-next .st-text')).toHaveText('Następne · za 3 h');

  expect(await page.evaluate(() => window.__csp)).toEqual([]);
  expect(problems).toEqual([]);
});

test('the group page links back to the list of groups', async ({ page }) => {
  await openGroup(page);
  const back = page.locator('#backLink');
  await expect(back).toBeVisible();
  await expect(back).toHaveAttribute('href', '../');
  await expect(back).toHaveText('Wszystkie grupy');
});

test('a change of building between classes shows the walk and links to the map', async ({ page }) => {
  await openGroup(page);
  await page.locator('#viewSeg button[data-view="list"]').click();
  // Friday 16 Oct: 307 S until 9:35, then 201 65 from 9:50
  const walk = page.locator('#listView .gap').filter({ hasText: 'Do bud. 65' }).first();
  await expect(walk).toContainText('~6 min pieszo');
  await expect(walk).not.toHaveClass(/tight/);
  await expect(walk.locator('a')).toHaveAttribute('href', '../mapa/?b=65');
});

test('arrow buttons, keys and the current-week pill move between weeks', async ({ page }) => {
  await openGroup(page);
  const pill = page.locator('#todayBtn');

  await page.locator('#nextBtn').click();
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
  await expect(pill).toHaveClass(/\bshow\b/);
  await pill.click();
  await expect(weekLabel(page)).toHaveText('12.10–17.10');
  await expect(pill).not.toHaveClass(/\bshow\b/);

  await page.keyboard.press('ArrowLeft');
  await expect(weekLabel(page)).toHaveText('05.10–10.10');
  await page.keyboard.press('t');
  await expect(weekLabel(page)).toHaveText('12.10–17.10');
});

test('the week sheet closes with Escape and picks a week', async ({ page }) => {
  await openGroup(page);
  const sheet = page.locator('#weekSheet');

  await page.locator('#weekBtn').click();
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.opt[aria-selected="true"] .opt-label')).toHaveText('12.10–17.10');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  await page.locator('#weekBtn').click();
  await sheet.locator('.opt[data-i="13"]').click();
  await expect(sheet).toBeHidden();
  await expect(weekLabel(page)).toHaveText('28.12–02.01');
  await expect(page.locator('.session-banner')).toContainText('Brak zajęć w tym tygodniu');
  // the banner says it once: no row of day names each reading "Brak zajęć" under it
  await expect(page.locator('#weekBody .dayhead')).toHaveCount(0);
});

test('the legend highlights one subject across the week', async ({ page }) => {
  await openGroup(page);
  await page.locator('#legend summary').click();
  const chip = page.locator('.chip[data-subject="Matematyka II"]');
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.lesson.is-dim')).toHaveCount(11);
  await chip.click();
  await expect(page.locator('.lesson.is-dim')).toHaveCount(0);
});

test('the download button saves the group calendar', async ({ page, request }) => {
  await openGroup(page);
  const link = page.locator('#icsLink');
  await expect(link).toHaveAttribute('href', 'plan.ics');
  await expect(link).toHaveAttribute('download', 'plan-WCY26KY3S1.ics');

  const res = await request.get(GROUP + 'plan.ics');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('text/calendar');
  expect((await res.text()).startsWith('BEGIN:VCALENDAR')).toBe(true);

  await showTool(page, '#icsLink');
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toBe('plan-WCY26KY3S1.ics');
});

test('phones open at the class that is on now', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'auto-scroll is for the phone list layout');
  await openGroup(page);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeGreaterThan(300);
  await expect.poll(async () => {
    const head = await page.locator('.day.is-today .dayhead').boundingBox();
    return head ? Math.round(head.y) : -1;
  }, { timeout: 5000 }).toBeLessThan(200);
});

test('with reduced motion the page still navigates and opens the sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGroup(page);
  await page.locator('#nextBtn').click();
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
  await page.locator('#weekBtn').click();
  await expect(page.locator('#weekSheet')).toBeVisible();
});

/* Hold every request matching `url` until the returned function is called. */
async function holdRoute(page, url) {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  await page.route(url, async (route) => { await gate; await route.continue(); });
  return release;
}

test('without JavaScript the page still lists the week it was built in', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(GROUP);
  await expect(page.locator('.plainweek h2')).toHaveText('Tydzień 12 października – 18 października');
  await expect(page.locator('.plainweek li').first()).toHaveText('09:50–11:25 Matematyka I (Wykład), 314 S');
  await expect(page.locator('#weekBody .skel')).toBeHidden();
  const [list, week] = await Promise.all([page.locator('.plainweek').boundingBox(), page.locator('#weekBody').boundingBox()]);
  expect(list.width).toBeGreaterThan(week.width * 0.8);  // the whole week's width, not one day's column
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await context.close();
});

test('a slow plan holds the week in a skeleton as wide as the week, gone once the plan is in', async ({ page }) => {
  const release = await holdRoute(page, '**/plan.ics');
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto(GROUP);
  const skel = page.locator('#weekBody .skel');
  await expect(skel).toBeVisible();
  // the five day columns on a wide screen, the single column on a phone
  const [box, week] = await Promise.all([skel.boundingBox(), page.locator('#weekBody').boundingBox()]);
  expect(box.width).toBeGreaterThan(week.width * 0.8);
  release();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(skel).toHaveCount(0);
});

test('a calendar that cannot be loaded shows an error and disables navigation', async ({ page }) => {
  await page.route('**/plan.ics', (route) => route.fulfill({ status: 500, body: 'unavailable' }));
  await page.goto(GROUP);
  await expect(page.locator('.session-banner')).toContainText('Nie udało się wczytać danych planu');
  await expect(page.locator('#prevBtn')).toBeDisabled();
  await expect(page.locator('#weekBtn')).toBeDisabled();
});

test('the group page has no serious or critical accessibility violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGroup(page);
  // a section still fading in reads as low contrast; wait for every finite animation to end
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious).toEqual([]);
});

/* ---------- tools: views, progress, statistics, calendar, sharing, comparison, catch-up ---------- */

const tool = (page) => page.locator('#toolSheet');
const noCsp = async (page) => expect(await page.evaluate(() => window.__csp)).toEqual([]);

test('the list view shows today onwards with the class on now, and can show past days', async ({ page }) => {
  const problems = await openGroup(page);
  await page.locator('#viewSeg button[data-view="list"]').click();
  await expect(page.locator('#weekBody')).toBeHidden();
  const list = page.locator('#listView');
  await expect(list.locator('.dow').first()).toHaveText('Dziś · Czwartek');
  await expect(list.locator('.lesson.is-now .subj')).toHaveText('Matematyka II');
  await expect(list.locator('.gap').first()).toContainText('Okienko');
  const past = list.locator('.past-toggle');
  await expect(past).toContainText('Pokaż odbyte');
  const before = await list.locator('.day').count();
  await past.click();
  await expect.poll(() => list.locator('.day').count()).toBeGreaterThan(before);

  await page.locator('#viewSeg button[data-view="week"]').click();
  await expect(list).toBeHidden();
  await expect(page.locator('.lesson')).toHaveCount(13);
  await noCsp(page);
  expect(problems).toEqual([]);
});

test('the month view opens the week of a picked day', async ({ page }) => {
  await openGroup(page);
  await page.locator('#viewSeg button[data-view="month"]').click();
  await expect(page.locator('#monthTitle')).toHaveText('Październik 2026');
  await expect(page.locator('.mday.is-today')).toHaveCount(1);
  await page.locator('#monthNext').click();
  await expect(page.locator('#monthTitle')).toHaveText('Listopad 2026');
  await page.locator('#monthPrev').click();
  // Each cell is named by its own text, so the name holds what it shows (axe's label-content-name-mismatch).
  await expect(page.locator('.mday', { hasText: /^21/ })).toHaveAccessibleName(/^21 paź, Środa: (\d+ blok(i|ów)?|brak zajęć)$/);
  await expect(page.locator('.mday.is-today')).toHaveAccessibleName(/^15 paź, Czwartek: .+, dziś$/);
  await page.locator('.mday', { hasText: /^21/ }).click();
  await expect(page.locator('#monthView')).toBeHidden();
  await expect(weekLabel(page)).toHaveText('19.10–24.10');
});

test('each view takes its own keys, and the hint line names them', async ({ page }) => {
  const problems = await openGroup(page);
  const hint = page.locator('#pageHint .kb');
  await expect(hint).toContainText('zmieniają tydzień');
  await page.locator('#viewSeg button[data-view="month"]').click();
  await expect(hint).toContainText('zmieniają miesiąc');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#monthTitle')).toHaveText('Listopad 2026');
  await page.keyboard.press('t');
  await expect(page.locator('#monthTitle')).toHaveText('Październik 2026');
  await page.locator('#viewSeg button[data-view="list"]').click();
  await expect(hint).toHaveText('T bieżące zajęcia · Esc czyści wyróżnienie');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('t');
  await expect(page.locator('#listView .lesson.flash')).toBeInViewport();
  expect(problems).toEqual([]);
});

test('the Live card leads back to the week view from the other views', async ({ page }) => {
  await openGroup(page);
  await page.locator('#viewSeg button[data-view="month"]').click();
  await page.locator('#live').click();
  await expect(page.locator('#weekBody')).toBeVisible();
  await expect(page.locator('#viewSeg button[data-view="week"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#weekBody .lesson.is-now')).toBeInViewport();
});

test('when today is over the Live card turns to the next day with classes', async ({ page }) => {
  await openGroup(page, { at: new Date('2026-10-15T21:00:00+02:00') });
  const live = page.locator('#live');
  await expect(live).toContainText('Następne · jutro');
  await live.click();
  await expect(page.locator('#weekBody .lesson[data-date="2026-10-16"].flash')).toHaveCount(1);
  // over a break it names the day and how far it is; the tap goes to that week
  await openGroup(page, { at: new Date('2026-12-24T12:00:00+01:00') });
  await expect(live).toContainText('Następne · czw 07.01 (za 14 dni)');
  await live.click();
  await expect(weekLabel(page)).toHaveText('04.01–09.01');
  // after the last class there is nothing to show
  await page.clock.setFixedTime(new Date('2027-02-22T23:00:00+01:00'));
  await page.reload();
  await expect(weekLabel(page)).not.toHaveText('\u00a0');
  await expect(live).toBeHidden();
});

test('the chosen view is remembered', async ({ page }) => {
  await openGroup(page);
  await page.locator('#viewSeg button[data-view="list"]').click();
  await page.reload();
  await expect(page.locator('#listView .lesson').first()).toBeVisible();
  await expect(page.locator('#viewSeg button[data-view="list"]')).toHaveAttribute('aria-pressed', 'true');
});

test('on desktop a break is written between the cards, so it never stretches the class beside it', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'the day x block grid is desktop-only');
  await openGroup(page);
  const notes = page.locator('#weekBody .gap');
  await expect(notes.first()).toBeVisible();
  const bad = await page.evaluate(() => {
    const out = [], box = (e) => e.getBoundingClientRect();
    for (const note of document.querySelectorAll('#weekBody .gap')) {
      const card = note.previousElementSibling, next = note.nextElementSibling;
      if (box(note).top < box(card).bottom || box(note).bottom > box(next).top) out.push('over a card: ' + note.textContent);
      if (Math.abs(box(note).left - box(card).left) > 1) out.push('in another column: ' + note.textContent);
    }
    // no card is taller than the fullest one of its row needs: the text's end to the card's foot
    const rows = {};
    for (const card of document.querySelectorAll('#weekBody .lesson')) {
      (rows[card.getAttribute('data-start')] = rows[card.getAttribute('data-start')] || []).push(box(card).bottom - box(card.querySelector('.meta')).bottom);
    }
    for (const start of Object.keys(rows)) if (Math.min(...rows[start]) > 24) out.push('empty cards at ' + start);
    return out;
  });
  expect(bad).toEqual([]);
});

test('week blocks sharing a start time have one height on desktop', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-safari' || testInfo.project.name === 'mobile-chrome',
    'the day x block grid is desktop-only');
  await openGroup(page);
  const heights = await page.locator('#weekBody .lesson').evaluateAll((els) =>
    els.map((e) => ({ start: e.getAttribute('data-start'), h: e.getBoundingClientRect().height })));
  const byStart = {};
  heights.forEach(({ start, h }) => { (byStart[start] = byStart[start] || []).push(h); });
  expect(Object.keys(byStart).length).toBeGreaterThan(1);
  Object.entries(byStart).forEach(([start, hs]) => {
    expect({ start, spread: Math.max(...hs) - Math.min(...hs) }.spread).toBeLessThanOrEqual(1);
  });
});

test('subject progress counts classes and finds where to catch up in other groups', async ({ page }) => {
  await openGroup(page);
  await page.locator('#progress summary').click();
  const row = page.locator('.subj-row', { hasText: 'Matematyka II' });
  await expect(row.locator('.subj-n')).toHaveText(/^\d+ z \d+$/);
  await expect(row.locator('.subj-meta').first()).toContainText('Następne:');
  // a bar per type: the lecture and the exercises keep their own count
  await expect(row.locator('.ptype-name')).toHaveCount(2);
  expect((await row.locator('.ptype-name').allTextContents()).sort()).toEqual(['Wykład', 'Ćwiczenia'].sort());
  await expect(row.locator('.ptype-n').first()).toHaveText(/^\d+ z \d+$/);
  // the exercises tile lists its meetings; the subject's "Gdzie odrobić?" sits with them
  const exercises = row.locator('.ptype', { hasText: 'Ćwiczenia' });
  await exercises.click();
  await expect(exercises).toHaveAttribute('aria-expanded', 'true');
  await row.getByRole('button', { name: 'Gdzie odrobić: Matematyka II' }).click();
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Gdzie odrobić: Matematyka II');
  await expect(tool(page).locator('p[role="status"]')).toContainText(/Znaleziono \d+ termin|Brak takich zajęć/);
  // lectures are not made up: the type switch offers only the exercises
  await expect(tool(page).locator('#cuType')).not.toContainText('Wykład');
  // only peer groups of the same major and year, each carrying its ordinal in the term
  const rows = tool(page).locator('ul.rows li');
  await expect.poll(() => rows.count()).toBeGreaterThan(0);
  for (const li of await rows.all()) {
    await expect(li.locator('.x')).toHaveText(/^WCY26KY/);
    await expect(li.locator('.m')).toContainText(/· nr \d+/);
  }
  await page.locator('#cuFree').check();
  await expect(tool(page).locator('.tag.warn')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(tool(page)).toBeHidden();
  // a past exercise meeting picked from the list opens "Gdzie odrobić?" for that very meeting
  const done = row.locator('button.meet.is-done').first();
  const n = await done.locator('b').textContent();
  await done.click();
  await expect(tool(page)).toContainText(`Spotkanie: Ćwiczenia nr ${n} z`);
  await page.keyboard.press('Escape');
  // the lecture's meetings are listed, but not to be made up
  await row.locator('.ptype', { hasText: 'Wykład' }).click();
  await expect(exercises).toHaveAttribute('aria-expanded', 'false');
  await expect(row.locator('.meet').first()).toBeVisible();
  await expect(row.locator('button.meet')).toHaveCount(0);
  await noCsp(page);
});

test('a class found in "Gdzie odrobić?" opens in its group plan and can be added to mine and removed', async ({ page }) => {
  await openGroup(page);
  const findMath = async () => {
    if (!(await page.locator('#progress').evaluate((/** @type {HTMLDetailsElement} */ d) => d.open))) await page.locator('#progress summary').click();
    const row = page.locator('.subj-row', { hasText: 'Matematyka II' });
    const tile = row.locator('.ptype', { hasText: 'Ćwiczenia' });
    if ((await tile.getAttribute('aria-expanded')) !== 'true') await tile.click();
    await row.getByRole('button', { name: 'Gdzie odrobić: Matematyka II' }).click();
    await expect.poll(() => tool(page).locator('#cuList li').count()).toBeGreaterThan(0);
  };
  await findMath();
  // the class links to its group's page at that class
  const href = await tool(page).locator('#cuList a.cu-open').first().getAttribute('href');
  const [, group, date, start] = /\/(WCY26KY\w+)\/#d=(\d{4}-\d{2}-\d{2})&s=(\d{2}:\d{2})$/.exec(href);
  // added: the button turns into "Usuń z planu" and the class shows in my plan as a make-up class
  await page.locator('#cuAdd0').click();
  await expect(page.locator('#toast')).toContainText('Dodano do planu');
  await expect(page.locator('#cuAdd0')).toHaveText('Usuń z planu');
  await expect(page.locator('#cuAdd0')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await page.goto(`${GROUP}#d=${date}&s=${start}`); // same page: the hash alone takes it to the class
  const added = page.locator(`#weekBody .lesson[data-catchup-of="${group}"][data-date="${date}"][data-start="${start}"]`);
  await expect(added).toBeVisible();
  await expect(added.locator('.type')).toContainText(`Odrabianie · `);
  await expect(added.locator('.type')).toContainText(group);
  await expect(page).toHaveURL(ON_GROUP); // the link's hash is gone once used
  // tapping it offers its group's plan or taking it out of mine
  await added.locator('.subj').click();
  await expect(page.locator('#toolTitle')).toHaveText('Odrabianie: Matematyka II');
  expect(await page.locator('#addedOpen').getAttribute('href')).toBe(href);
  await page.locator('#addedRemove').click();
  await expect(page.locator('#toast')).toContainText('Usunięto z planu');
  await expect(added).toHaveCount(0);
  // added again, then removed from "Moje dodatkowe zajęcia" (no Edytuj: its time is the other group's)
  await findMath();
  await page.locator('#cuAdd0').click();
  await page.keyboard.press('Escape');
  await pressTool(page, '#extrasBtn');
  const item = tool(page).locator('.extra-item', { hasText: 'Odrabianie' });
  await expect(item).toContainText(group);
  await expect(item.getByRole('button', { name: /^Edytuj/ })).toBeHidden();
  page.once('dialog', (d) => d.accept());
  await item.getByRole('button', { name: /^Usuń/ }).click();
  await expect(tool(page).locator('.extra-item', { hasText: 'Odrabianie' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  // the other group's page opens at that week with the class flashed
  await page.goto(href);
  await expect(page.locator(`#weekBody .lesson.flash[data-date="${date}"][data-start="${start}"]`)).toHaveCount(1);
  await noCsp(page);
});

test('statistics sum up the semester and a week column opens it', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#statsBtn');
  await expect(page.locator('#toolTitle')).toHaveText('Statystyki planu');
  await expect(tool(page).locator('.tile b').first()).toHaveText('216');
  await expect(tool(page).locator('.cols button')).toHaveCount(22);
  await expect(tool(page).locator('.cols button.is-cur')).toHaveCount(1);
  await expect(tool(page).locator('.cols button[aria-current="date"]')).toHaveCount(1);
  await tool(page).getByRole('button', { name: 'Pokaż dane liczbowe' }).click();
  await expect(tool(page).locator('table.data thead th')).toHaveCount(5);
  await expect(tool(page).locator('table.data tbody tr')).toHaveCount(22);
  // a column is a link to that week: it closes the sheet and writes #d=<monday>
  await tool(page).locator('.cols button').first().click();
  await expect(tool(page)).toBeHidden();
  await expect(weekLabel(page)).toHaveText('28.09–03.10');
  await expect(page).toHaveURL(/#d=2026-09-28$/);
});

test('the calendar sheet offers subscription links and the file', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#calBtn');
  await expect(page.locator('#calApple')).toHaveAttribute('href', /^webcal:\/\/127\.0\.0\.1:\d+\/WCY26KY3S1\/plan\.ics$/);
  await expect(page.locator('#calGoogle')).toHaveAttribute('href', /^https:\/\/calendar\.google\.com\/calendar\/render\?cid=webcal%3A%2F%2F/);
  await expect(page.locator('#calFile')).toBeVisible();

  // the reminder switch points the subscription actions at the calendar with alarms
  await page.locator('#calRemind').check();
  await expect(page.locator('#calApple')).toHaveAttribute('href', /^webcal:\/\/127\.0\.0\.1:\d+\/WCY26KY3S1\/plan-przypomnienia\.ics$/);
  await expect(page.locator('#calGoogle')).toHaveAttribute('href', /plan-przypomnienia\.ics$/);
  await page.locator('#calRemind').uncheck();

  // the downloaded file is generated in the browser with the chosen reminder
  await page.locator('#calFileRemind .choice[data-value="30"]').click();
  const first = page.waitForEvent('download');
  await page.locator('#calFile').click();
  expect((await first).suggestedFilename()).toBe('plan-WCY26KY3S1-przypomnienie-30min.ics');
  await page.locator('#calFileRemind .choice[data-value="0"]').click();
  const second = page.waitForEvent('download');
  await page.locator('#calFile').click();
  expect((await second).suggestedFilename()).toBe('plan-WCY26KY3S1.ics');
});

test('share hands the page link to the system share sheet', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { window.__shared = d; return Promise.resolve(); } });
  });
  await openGroup(page);
  await pressTool(page, '#shareBtn');
  await expect(page.locator('#sharePreview')).toContainText('Plan WCY26KY3S1');
  await expect(page.locator('#sharePreview')).toContainText('Matematyka II');
  const png = page.waitForEvent('download');
  await page.locator('#shareImage').click();
  const file = await png;
  expect(file.suggestedFilename()).toBe('plan-WCY26KY3S1-2026-10-15.png');
  const pngBytes = fs.readFileSync(await file.path());
  expect(pngBytes.subarray(1, 4).toString()).toBe('PNG');
  expect(pngBytes.readUInt32BE(16)).toBe(1080);
  expect(pngBytes.readUInt32BE(20)).toBe(1350);
  await page.locator('#shareLink').click();
  await expect.poll(() => page.evaluate(() => window.__shared && window.__shared.url)).toMatch(/\/WCY26KY3S1\/$/);
});

test('without a system share sheet the day is copied, with one button for each thing', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); });
  await openGroup(page, { at: new Date('2026-09-20T10:00:00+02:00') }); // before the semester: neither day can be picked
  await pressTool(page, '#shareBtn');
  await expect(page.locator('#shareCopy')).toHaveText('Kopiuj tekst');
  await expect(page.locator('#shareText')).toHaveCount(0);
  await expect(page.locator('#shareLink')).toHaveText('Kopiuj link do planu');
  for (const day of ['Dziś', 'Jutro']) await expect(page.locator('#shareQuick').getByText(day)).toBeDisabled();
});

test('choice rows keep a clear gap before the block they introduce', async ({ page }) => {
  await openGroup(page);
  // measured at rest: a field that was just shown settles a few pixels into place (scroll-linked effects, like the
  // header's, always count as running and are left out)
  const gap = async (first, second) => {
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.timeline !== document.timeline
      || a.effect.getComputedTiming().iterations === Infinity));
    return page.evaluate(([a, b]) => {
      return document.querySelector(b).getBoundingClientRect().top - document.querySelector(a).getBoundingClientRect().bottom;
    }, [first, second]);
  };

  await pressTool(page, '#calBtn');
  await expect(page.locator('#calFile')).toBeVisible();
  expect(await gap('#calFileRemind', '#calFile')).toBeGreaterThanOrEqual(10);
  await page.locator('#toolClose').click();
  await expect(tool(page)).toBeHidden();

  await pressTool(page, '#shareBtn');
  await expect(page.locator('#shareCanvas')).toBeVisible();
  expect(await gap('#shareDate', '#shareQuick')).toBeGreaterThanOrEqual(10);
  await page.locator('#toolClose').click();
  await expect(tool(page)).toBeHidden();

  await pressTool(page, '#profileBtn');
  await expect(tool(page).locator('.pm-hero')).toBeVisible();
  await tool(page).locator('#pmt-like').click();
  await expect(tool(page).locator('.pm-sim li').first()).toBeVisible();
  expect(await gap('#pmMode', '.pm-list')).toBeGreaterThanOrEqual(10);
});

test('a break is a day note, not a class, and the statistics separate it from teaching', async ({ page }) => {
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.clock.setFixedTime(new Date('2027-02-10T10:00:00+01:00'));
  await page.goto('/WME24BM1S1/');
  await expect(page.locator('.day-note', { hasText: 'Przerwa' })).toHaveCount(5);

  await pressTool(page, '#statsBtn');
  await expect(tool(page).locator('.tile').nth(1)).toContainText(' zajęć');
  await expect(tool(page)).toContainText('Poza zajęciami');
  await expect(tool(page)).toContainText('Rezerwacje sal');
  await expect(tool(page)).toContainText('Bloki sesji');
  await page.keyboard.press('Escape');
  await expect(page.locator('#toolSheet')).toBeHidden();
  expect(problems).toEqual([]);
});

test("the tools' code comes with the first tool opened, and a failed download can be tried again", async ({ page }) => {
  const asked = [];
  let fail = true;
  await page.route('**/assets/group-tools-*.js', (route) => { asked.push(1); return fail ? route.abort() : route.continue(); });
  await openGroup(page);
  await page.waitForLoadState('load');
  expect(asked).toHaveLength(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-tools');
  await pressTool(page, '#statsBtn');
  await expect(page.locator('#toast')).toContainText('Nie udało się otworzyć narzędzia');
  await expect(page.locator('#toolSheet')).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-tools');
  fail = false;
  await page.locator('#statsBtn').click();
  await expect(page.locator('#toolTitle')).toHaveText('Statystyki planu');
  await expect(page.locator('html')).toHaveAttribute('data-tools', 'ready');
  await page.keyboard.press('Escape');
  await expect(page.locator('#toolSheet')).toBeHidden();
  await pressTool(page, '#shareBtn');
  await expect(page.locator('#toolTitle')).toHaveText('Udostępnij');
  expect(asked).toHaveLength(2);
  await noCsp(page);
});

test('the session sheet lists exams and credits, filters them and exports them', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#sessionBtn');
  await expect(page.locator('#toolTitle')).toHaveText('Sesja egzaminacyjna');
  await expect(tool(page).locator('.session-row').first()).toContainText('Zaliczenie');
  const file = page.waitForEvent('download');
  await page.locator('#sessionDownload').click();
  expect((await file).suggestedFilename()).toBe('egzaminy-i-zaliczenia-WCY26KY3S1.ics');
  await page.locator('#sessionKind .choice[data-value="exam"]').click();
  await expect(tool(page)).toContainText('Brak nadchodzących terminów');
  await expect(page.locator('#sessionDownload')).toBeDisabled();
  await page.keyboard.press('Escape');
});

test('an exam I add shows in the session sheet and in the plan, and can be edited there', async ({ page }) => {
  const problems = await openGroup(page);
  await pressTool(page, '#sessionBtn');
  await page.locator('#sessionAdd').click();
  await expect(page.locator('#extraKind .choice[data-value="exam"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#extraWeekly')).toBeHidden();  // an exam has a date, not a weekday
  await page.locator('#extraTitle').fill('Matematyka II');
  await page.locator('#extraRoom').fill('2 S');
  await page.locator('#extraDate').fill('2026-10-17');
  await page.locator('#extraSave').click();
  await expect(page.locator('#toolTitle')).toHaveText('Sesja egzaminacyjna');
  await expect(tool(page).locator('.session-next')).toContainText('Najbliższy termin za 2 dni');
  await expect(tool(page).locator('.session-next')).toContainText('sob 17.10 · 10:00–12:00 · 2 S · Egzamin');
  const row = tool(page).locator('.session-row', { hasText: 'Matematyka II' });
  await expect(row).toContainText('Egzamin');
  await expect(row.locator('.my-date')).toHaveText('17 paź');
  const size = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 568 });  // the smallest phone: nothing is wider than the sheet
  expect(await page.locator('#toolBody').evaluate((b) => b.scrollWidth - b.clientWidth)).toBeLessThanOrEqual(0);
  const box = (sel) => row.locator(sel).boundingBox();
  const [date, cap, main] = [await box('.my-date'), await box('.cap'), await box('.my-main')];
  expect(date.x + date.width).toBeLessThanOrEqual(cap.x);  // the date, the capsule, the name: side by side
  expect(cap.x + cap.width).toBeLessThanOrEqual(main.x);
  await page.setViewportSize(size);
  await row.getByRole('button', { name: 'Edytuj mój termin: Matematyka II' }).click();
  await page.locator('#extraStart').fill('09:00');
  await page.locator('#extraSave').click();
  await expect(row).toContainText('09:00–12:00');
  const file = page.waitForEvent('download');
  await page.locator('#sessionDownload').click();
  expect(fs.readFileSync(await (await file).path(), 'utf-8')).toContain('DTSTART;TZID=Europe/Warsaw:20261017T090000');
  await page.keyboard.press('Escape');
  await expect(page.locator('.lesson.is-extra')).toContainText('Egzamin · mój termin');
  await page.reload();
  await expect(page.locator('.lesson.is-extra')).toHaveCount(1);
  expect(problems).toEqual([]);
  await noCsp(page);
});

test('an exam after the end of the semester gets its week, and the semester keeps its length', async ({ page }) => {
  const problems = await openGroup(page);
  const bar = await page.locator('#semTrack').getAttribute('aria-valuenow');
  await pressTool(page, '#sessionBtn');
  await page.locator('#sessionAdd').click();
  await page.locator('#extraTitle').fill('Fizyka 2');
  await page.locator('#extraDate').fill('2029-01-10');
  await expect(page.locator('#extraWarn')).toHaveText('Wybierz dzień od 28.09.2026 do 17.05.2027.');
  await page.locator('#extraDate').fill('2027-03-04');  // the plan ends on 22 February
  await expect(page.locator('#extraWarn')).toHaveText('Brak kolizji z Twoimi zajęciami tego dnia.');
  await page.locator('#extraSave').click();
  await expect(tool(page).locator('.session-row', { hasText: 'Fizyka 2' })).toContainText('Egzamin');
  await page.keyboard.press('Escape');
  await expect(page.locator('#toolSheet')).toBeHidden();
  await expect(page.locator('#weekMeta')).toContainText('Tydzień 3 z 22');
  await closeTools(page);
  await page.locator('#weekBtn').click();
  await expect(page.locator('#weekList .opt')).toHaveCount(23);
  await page.locator('#weekList .opt').last().click();
  await expect(page.locator('#weekMeta')).toContainText('Poza semestrem');
  await expect(page.locator('.lesson.is-extra')).toContainText('Fizyka 2');
  await page.reload();
  await expect(page.locator('#semTrack')).toHaveAttribute('aria-valuenow', bar);
  await expect(page.locator('.lesson.is-extra')).toContainText('Fizyka 2');  // #d= still opens that week
  page.on('dialog', (d) => d.accept());
  await pressTool(page, '#extrasBtn');
  await page.locator('#extraList .link', { hasText: 'Usuń' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#weekMeta')).toContainText('Tydzień 3 z 22');  // the week is gone, so is the reader
  expect(problems).toEqual([]);
});

test('between semesters an exam can be added before the new one starts', async ({ page }) => {
  const problems = await openGroup(page, { at: new Date('2026-09-10T10:00:00+02:00') });
  await pressTool(page, '#sessionBtn');
  await page.locator('#sessionAdd').click();
  await page.locator('#extraTitle').fill('Fizyka poprawka');
  await page.locator('#extraDate').fill('2026-09-16');
  await page.locator('#extraSave').click();
  await expect(tool(page).locator('.session-next')).toContainText('Najbliższy termin za 6 dni');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#live')).toContainText('Fizyka poprawka');
  await expect(page.locator('#weekMeta')).toContainText('Poza semestrem');
  expect(problems).toEqual([]);
});

test('retakes under a faculty short name are in the session sheet, named in full', async ({ page }) => {
  await openGroup(page, { path: '/WCY25IX2S0/', at: new Date('2026-10-01T10:00:00+02:00') });
  await pressTool(page, '#sessionBtn');
  const row = tool(page).locator('.session-row', { hasText: 'Fizyka 1' });
  await expect(row).toContainText('Zaliczenie poprawkowe');
  await expect(tool(page).locator('#toolBody')).not.toContainText('Zp.');
});

test('my extra classes appear in the plan, survive a reload and stay out of the statistics', async ({ page }) => {
  const problems = await openGroup(page);
  await pressTool(page, '#extrasBtn');
  await page.locator('#extraAdd').click();
  await page.locator('#extraTitle').fill('SKS test');
  await page.locator('#extraStart').fill('18:00');
  await page.locator('#extraEnd').fill('19:30');
  await page.locator('#extraSave').click();
  await expect(page.locator('#extraList')).toContainText('SKS test');
  await page.keyboard.press('Escape');
  await expect(page.locator('#toolSheet')).toBeHidden();
  await expect(page.locator('.lesson.is-extra')).toHaveCount(1);
  await expect(page.locator('.lesson.is-extra')).toContainText('SKS test');

  await pressTool(page, '#statsBtn');
  await expect(tool(page).locator('.tile b').first()).toHaveText('216');
  await page.keyboard.press('Escape');
  await expect(page.locator('#toolSheet')).toBeHidden();

  await page.reload();
  await expect(page.locator('.lesson.is-extra')).toHaveCount(1);
  page.on('dialog', (d) => d.accept());
  await pressTool(page, '#extrasBtn');
  await page.locator('#extraList .link', { hasText: 'Usuń' }).click();
  await expect(page.locator('#extraList')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#toolSheet')).toBeHidden();
  await expect(page.locator('.lesson.is-extra')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a missed class is marked, counted against my limit and offered for making up', async ({ page }) => {
  const problems = await openGroup(page);
  await pressTool(page, '#absentBtn');
  await expect(page.locator('#toolTitle')).toHaveText('Nieobecności');
  // the newest first: Matematyka II started at 9:50, later classes today cannot be missed yet
  const first = tool(page).locator('#absentLast li').first();
  await expect(first).toContainText('Matematyka II');
  await expect(first).toContainText('09:50');
  await first.getByRole('button', { name: /^Nie było mnie/ }).click();
  await expect(page.locator('#absentLast0')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#absentLast0')).toBeFocused();
  const row = tool(page).locator('#absentAll li').first();
  await expect(row).toContainText('1 nieobecność');
  await row.getByRole('button', { name: /^Zajęcia i limit: Matematyka II/ }).click();
  await expect(page.locator('#toolTitle')).toHaveText('Matematyka II');
  await page.locator('#absentLimit .choice[data-value="1"]').click();
  await expect(tool(page).locator('.tag.over')).toHaveText('1 z 1');
  await tool(page).locator('#absentList li').nth(1).getByRole('button', { name: /^Nie było mnie/ }).click();
  await expect(tool(page).locator('.tag.over')).toHaveText('2 z 1 · ponad limit');
  await page.locator('#absentBack').click();
  await expect(tool(page).locator('#absentAll li').first()).toContainText('2 z 1');
  await page.keyboard.press('Escape');
  const today = page.locator('.lesson[data-date="2026-10-15"][data-start="09:50"]');
  await expect(today.locator('.tag')).toHaveText('Nieobecność');
  await page.reload();
  await expect(today.locator('.tag')).toHaveText('Nieobecność');
  // taken back in the sheet of the class itself
  if (await today.locator('button.subj').count()) {
    await today.locator('button.subj').click();
    await page.locator('#cuAbsent').uncheck();
    await expect(today.locator('.tag')).toHaveCount(0);
  }
  expect(problems).toEqual([]);
  await noCsp(page);
});

test('an absence whose class left the plan can still be taken back', async ({ page }) => {
  const problems = await openGroup(page);
  await page.evaluate(() => localStorage.setItem('planwat:absent:WCY26KY3S1', '["2026-10-08|07:15|Matematyka II|Wykład"]'));
  await page.reload();
  await pressTool(page, '#absentBtn');
  await tool(page).getByRole('button', { name: /^Zajęcia i limit: Matematyka II/ }).first().click();
  await expect(tool(page).locator('#absentGone li')).toContainText('07:15');
  await tool(page).locator('#absentGone button').click();
  await expect(page.locator('#absentGone')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('planwat:absent:WCY26KY3S1'))).toBe('[]');
  expect(problems).toEqual([]);
});

test('a make-up class takes an absence off the limit', async ({ page }) => {
  await openGroup(page);
  // an exercise of a subject with peers, missed; the same meeting added from another group
  const lesson = await page.evaluate(() => {
    const plan = window.PlanICS, I = window.PlanInsights;
    return fetch('plan.ics').then((r) => r.text()).then((t) => {
      const p = plan.toPlan(plan.parse(t)), ord = I.ordinals(p);
      const l = I.lessons(p).filter((x) => I.canCatchUp(x.type_full) && x.date < '2026-10-15').pop();
      return { id: I.absenceId(l), subject: l.subject_full, type: l.type_full, n: ord[I.lessonKey(l)].n };
    });
  });
  await page.evaluate((l) => {
    localStorage.setItem('planwat:absent:WCY26KY3S1', JSON.stringify([l.id]));
    localStorage.setItem('planwat:limit:WCY26KY3S1', JSON.stringify([[l.subject, l.type, 1]]));
  }, lesson);
  await page.reload();
  await pressTool(page, '#absentBtn');
  await expect(tool(page).locator('#absentAll li').first()).toContainText('1 z 1');
  await tool(page).locator('#absentAll li').first().getByRole('button').click();
  await tool(page).getByRole('button', { name: /^Gdzie odrobić/ }).click();
  await expect(page.locator('#toolTitle')).toHaveText('Gdzie odrobić: ' + lesson.subject);
  await expect(page.locator('#cuAbsent')).toBeChecked();
  await page.keyboard.press('Escape');
  await page.evaluate((l) => localStorage.setItem('planwat:extras:WCY26KY3S1', JSON.stringify([{ id: 'xm', title: l.subject, start: '18:00',
    end: '19:35', weekly: false, date: '2026-10-21', catchup: { group: 'WCY26KY2S1', type: l.type, n: l.n } }])), lesson);
  await page.goto('/');
  await page.goto(GROUP);
  await pressTool(page, '#absentBtn');
  await expect(tool(page).locator('#absentAll li').first()).toContainText('w tym odrabiane: 1');
  await expect(tool(page).locator('#absentAll li').first()).toContainText('0 z 1');
});

test("a room's plan opens from the free rooms and by its link, day by day", async ({ page }) => {
  const problems = await openGroup(page);
  await page.goto('/');
  await page.goto(GROUP + '#wolne=date=2026-10-15&time=08:00&dur=30&q=314&later=1');
  await tool(page).getByRole('button', { name: /^Plan sali 314/ }).first().click();
  await expect(page.locator('#toolTitle')).toHaveText('Sala 314 S');
  await expect(page.locator('#roomDay')).toHaveText('Czwartek, 15 paź');
  await expect(page.locator('#roomList')).toContainText('Matematyka II');
  await expect(page.locator('#roomFree')).toContainText('Wolna: ');
  await page.locator('#roomNext').click();
  await expect(page.locator('#roomDay')).toHaveText('Piątek, 16 paź');
  await expect(page.locator('#roomNext')).toBeFocused();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#sala=room=314%20S&date=2026-10-16');
  await page.locator('#roomBack').click();
  await expect(page.locator('#toolTitle')).toHaveText('Wolne sale');
  await expect(page.locator('#frQuery')).toHaveValue('314');
  await page.goto('/');
  await page.goto(GROUP + '#sala=room=314%20S&date=2026-10-15');
  await expect(page.locator('#roomList')).toContainText('Matematyka II');
  await page.goto('/');
  await page.goto(GROUP + '#sala=room=nie-ma&date=2026-10-15');
  await expect(tool(page)).toContainText('Nie ma tej sali w opublikowanych planach.');
  // without the file of subjects the hours still show
  await page.route('**/data/rooms-subjects.json', (route) => route.abort());
  await page.goto('/');
  await page.goto(GROUP + '#sala=room=314%20S&date=2026-10-15');
  await expect(page.locator('#roomList')).toContainText('09:50');
  expect(problems.filter((p) => !/rooms-subjects|Failed to load|ERR_FAILED/.test(p))).toEqual([]);
});

test('comparing groups shows both plans and the shared free time', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#compareBtn');
  const input = page.locator('#cmpInput');
  await input.fill('wcy26ky1s1');
  await input.press('Enter');
  await expect(tool(page).locator('.gchips .chip')).toHaveCount(2);
  await expect(page.locator('#cmpWeek')).toHaveText('12.10–17.10');
  await expect(tool(page).locator('.cmp-day').first()).toContainText('Wszyscy wolni');
  // one row per class: a lecture both groups share is there once, a class of one group names it
  await expect(tool(page).locator('.cmp-row .cmp-who', { hasText: 'Wszystkie grupy' }).first()).toBeVisible();
  await expect(tool(page).locator('.cmp-row .cmp-who', { hasText: 'WCY26KY1S1' }).first()).toBeVisible();
  const rows = await tool(page).locator('.cmp-day').first().locator('.cmp-row').evaluateAll((all) => all.map((li) =>
    [...li.children].filter((c) => !c.classList.contains('cmp-who')).map((c) => c.textContent).join('|')));
  expect(new Set(rows).size).toBe(rows.length);
  await tool(page).getByRole('button', { name: 'Następny tydzień' }).click();
  await expect(page.locator('#cmpWeek')).toHaveText('19.10–24.10');
  await tool(page).getByRole('button', { name: 'Usuń WCY26KY1S1 z porównania' }).click();
  await expect(tool(page).locator('.gchips .chip')).toHaveCount(1);
  await noCsp(page);
});

test('on the smallest phone no tool is wider than its sheet and no text overlaps', async ({ page }) => {
  test.slow();  // twelve sheets and as many page loads: over 30 s on a busy runner
  await page.setViewportSize({ width: 320, height: 568 });
  const fits = async (what) => expect(await page.locator('#toolBody').evaluate((b) => b.scrollWidth - b.clientWidth), what).toBeLessThanOrEqual(0);
  await openGroup(page);
  // narrower still (a folded phone, a window with a scroll bar): the tools button is whole and on the screen
  await page.setViewportSize({ width: 280, height: 653 });
  const button = await page.locator('#toolsBtn').boundingBox();
  expect(button.width).toBeGreaterThanOrEqual(40);
  expect(button.x + button.width).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
  await page.setViewportSize({ width: 320, height: 568 });
  await pressTool(page, '#statsBtn');
  await tool(page).getByRole('button', { name: 'Pokaż dane liczbowe' }).click();
  await expect(tool(page).locator('table.data')).toBeVisible();
  await fits('statistics');
  const close = async () => { await page.keyboard.press('Escape'); await expect(tool(page)).toBeHidden(); };
  await close();
  await pressTool(page, '#calBtn');
  await page.locator('#calRemind').check(); // the longer lines under the calendars
  await fits('calendar');
  await close();
  await pressTool(page, '#shareBtn');
  await expect(page.locator('#shareCanvas')).toBeVisible();
  await fits('share');
  await close();
  await pressTool(page, '#subjectsBtn');
  await fits('my subjects');
  await close();
  await pressTool(page, '#absentBtn');
  await page.locator('#absentLast0').click();
  await fits('absences');
  await tool(page).locator('#absentAll .link').first().click();
  await page.locator('#absentLimit .choice[data-value="0"]').click();
  await expect(tool(page).locator('.tag.over')).toBeVisible();
  await fits('absences of a subject');
  await close();
  await page.evaluate(() => localStorage.setItem('planwat:favs', '["WCY26KY3S1","WCY26KY1S1"]'));
  await pressTool(page, '#moveBtn');
  await expect(page.locator('#moveCode')).toBeVisible();
  await fits('moving settings');
  await close();
  await page.goto('/');  // a new page: the sheet just closed is still clearing its link from the address
  await page.goto(GROUP + '#porownaj=groups=WCY26KY1S1');
  await expect(tool(page).locator('.cmp-row').first()).toBeVisible();
  await fits('comparison');
  // the time, the capsule and the name stand side by side in every row (a group code used to print over the subject)
  expect(await tool(page).locator('.cmp-row').evaluateAll((rows) => rows.filter((li) => {
    const b = [...li.children].map((c) => c.getBoundingClientRect());
    return b.some((r, i) => i && r.left < b[i - 1].right);
  }).length)).toBe(0);
  await page.goto('/');
  await page.goto(GROUP + '#wolne=date=2026-10-16&time=10:30&dur=90&later=1');
  await expect(tool(page).locator('.fr-card').first()).toBeVisible();
  await fits('free rooms');
  await page.goto('/');
  await page.goto(GROUP + '#sala=room=314%20S&date=2026-10-15');
  await expect(page.locator('#roomList')).toBeVisible();
  await fits('a room');
  for (const tab of ['you', 'map', 'like', 'how']) {
    await page.goto('/');
    await page.goto(GROUP + '#mapa=tab=' + tab);
    await expect(tool(page).locator('#pmp-' + tab)).toBeVisible();
    await expect(tool(page).locator('.pm-hero')).toBeAttached();
    await fits('plan map: ' + tab);
  }
});

test('physical education shows SWF and every map link is real: none points at ?b=null', async ({ page }) => {
  await openGroup(page);
  await expect(page.locator('.lesson .room', { hasText: /^SWF$/ }).first()).toBeAttached();
  await expect(page.locator('a[href$="mapa/?b=OSS"]').first()).toBeAttached();
  await expect(page.locator('a[href*="?b=null"], a[href*="?b=undefined"]')).toHaveCount(0);
  // the walk to it reads "SWF", not the full name
  await expect(page.locator('a[href$="mapa/?b=OSS"]:not(:text-is("SWF"))')).toHaveCount(0);
});

test('the plan map explains the coefficient and every number, tab by tab', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#profileBtn');
  const sheet = tool(page);
  // Twój plan
  const hero = sheet.locator('.pm-hero');
  await expect(hero.locator('.pm-herotext strong')).toHaveText('Współczynnik przejebania™');
  await expect(hero.locator('.pm-big b')).toHaveText(/^\d{1,3}$/);
  await expect(hero).toContainText('porównanych planów jest lżejszych niż WCY26KY3S1');
  await expect(sheet.locator('.pm-gauge')).toHaveAttribute('aria-label', /^Współczynnik \d+ na 100$/);
  await sheet.locator('.pm-what summary').click();
  await expect(sheet.locator('.pm-what p')).toContainText('jaka część porównanych planów jest lżejsza');
  await expect(sheet.locator('.pm-arch strong')).not.toBeEmpty();
  await expect(sheet.locator('.pm-arch .pm-badge')).toHaveText(/^[1-8]$/);
  await expect(sheet.locator('.pm-trait').first()).toContainText('Ty:');
  await expect(sheet.locator('.pm-trait').first()).toContainText('średnia:');
  // Mapa: the canvas, the numbered legend that defines the badges, and the plan's own card
  await sheet.locator('#pmt-map').click();
  await expect(sheet.locator('canvas#pmMap')).toBeVisible();
  await expect(sheet.locator('.pm-card strong')).toHaveText('WCY26KY3S1 (Twój plan)');
  const legend = sheet.locator('.pm-legrow');
  await expect(legend).toHaveCount(8);
  await expect(legend.first().locator('.pm-badge')).toHaveText('1');
  await expect(legend.first()).toContainText('grup');
  await expect(sheet.locator('.pm-legrow.mine')).toContainText('Twój');
  await legend.first().click();
  await expect(legend.first()).toHaveAttribute('aria-pressed', 'true');
  await legend.first().click();
  await expect(legend.first()).toHaveAttribute('aria-pressed', 'false');
  // Podobne: other plans, each with how it differs
  await sheet.locator('#pmt-like').click();
  await expect(sheet.locator('.pm-sim a').first()).toHaveAttribute('href', /^\.\.\/[A-Z0-9_]+\/$/);
  await expect(sheet.locator('.pm-sim li').first()).toContainText(/podobny|trochę inny/);
  await sheet.getByRole('button', { name: 'Lżejszego' }).click();
  await expect(sheet.locator('#pmMode [aria-pressed="true"]')).toHaveText('Lżejszego');
  await expect(sheet.locator('.pm-sim li').first()).toContainText('współczynnik');
  // Metoda: a definition for every feature and a row for every archetype
  await sheet.locator('#pmt-how').click();
  await expect(sheet.locator('.pm-feats li')).toHaveCount(13);
  await expect(sheet.locator('.pm-feats li').first().locator('.pm-def')).not.toBeEmpty();
  await expect(sheet.locator('.pm-tab tbody tr')).toHaveCount(8);
  await expect(sheet.locator('.pm-tab tbody tr.mine')).toHaveCount(1);
  await noCsp(page);
});

test('the tools row has three tabs, moves with the arrow keys and remembers the one used last', async ({ page }) => {
  await openGroup(page);
  await openTools(page);
  const tabs = page.locator('#toolTabs [role="tab"]');
  await expect(tabs).toHaveText(['Plan', 'Eksport', 'Analiza']);
  await expect(page.locator('#tp-plan')).toBeVisible();
  await expect(page.locator('#tp-export')).toBeHidden();
  await expect(page.locator('#favBtn')).toBeVisible();
  await expect(page.locator('#statsBtn')).toBeHidden();
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tt-export')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#icsLink')).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.locator('#tt-analysis')).toBeFocused();
  await expect(page.locator('#profileBtn')).toBeVisible();
  await page.reload();
  await openTools(page);
  await expect(page.locator('#tt-analysis')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#profileBtn')).toBeVisible();
  await expect(page.locator('#favBtn')).toBeHidden();
});

test('the tools open from the view bar (from the side on desktop, from the bottom on phones)', async ({ page }, testInfo) => {
  await openGroup(page);
  if (!testInfo.project.name.startsWith('mobile')) {
    const box = await page.locator('#weekBody').boundingBox();
    expect(box.y).toBeLessThan(page.viewportSize().height / 2);
  }
  const open = page.locator('#toolsBtn');
  await expect(page.locator('#favBtn')).toBeHidden();
  await open.click();
  await expect(open).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#favBtn')).toBeVisible();
  await expect(page.locator('#tt-plan')).toBeFocused();
  await page.keyboard.press('ArrowRight'); // moves between the tabs, not the weeks
  await expect(page.locator('#tt-export')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#weekLabel')).toHaveText('12.10–17.10');
  await page.keyboard.press('Escape');
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#icsLink')).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await page.locator('#toolsScrim').click({ position: { x: 20, y: 20 } });
  await expect(page.locator('#icsLink')).toBeHidden();
  /* a sheet opened from the panel comes up over it, and closing it leaves the panel where it was */
  await pressTool(page, '#calBtn');
  await expect(tool(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tool(page)).toBeHidden();
  await expect(page.locator('#calBtn')).toBeVisible();
  await expect(page.locator('#calBtn')).toBeFocused();
});

test('free rooms hold their place with skeleton cards while the room data loads', async ({ page }) => {
  const release = await holdRoute(page, '**/data/rooms.json');
  await openGroup(page);
  await pressTool(page, '#roomsBtn');
  await expect(tool(page).locator('#frResult .skel-cards')).toBeVisible();
  await expect(tool(page).locator('#frResult [role="status"]')).toHaveText('Wczytywanie rezerwacji sal…');
  release();
  await expect(tool(page).locator('.fr-card').first()).toBeVisible();
  await expect(tool(page).locator('.skel')).toHaveCount(0);
});

test('free rooms lists rooms with no class at the chosen time, with a day bar on each', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#roomsBtn');
  await expect(page.locator('#frDate')).toHaveValue('2026-10-15');
  await expect(page.locator('#frTime')).toHaveValue('10:30');
  const status = tool(page).locator('#frResult .fr-sum');
  await expect(status).toContainText(/wolnych sal|wolne sale|wolna sala/);
  await expect(tool(page).locator('.fr-card').first().locator('.fr-bar')).toHaveCount(1);
  await expect(tool(page).locator('#frAsof')).toContainText('Według opublikowanych planów');
  await page.locator('#frPresetTomorrow').click();
  await expect(page.locator('#frDate')).toHaveValue('2026-10-16');
  await expect(page.locator('#frTime')).toHaveValue('08:00');
  await page.locator('#frPresetNow').click();
  await expect(page.locator('#frDate')).toHaveValue('2026-10-15');
  await expect(page.locator('#frTime')).toHaveValue('10:30');
  // 314 S hosts a class right now, so it is not free; asking for later rooms may list it with a later start
  await page.locator('#frQuery').fill('314 S');
  await expect(tool(page).locator('.fr-card.fr-card:not(.later) .fr-room', { hasText: /^314 S$/ })).toHaveCount(0);
  await page.locator('#frLater').check();
  await expect(tool(page).locator('.fr-card.later').first()).toContainText('dopiero od');
  await page.locator('#frDate').fill('2030-01-01');
  await page.locator('#frDate').dispatchEvent('change');
  await expect(tool(page).locator('#frResult')).toContainText('Brak danych dla tego dnia');
  await noCsp(page);
});

test('favourites and recent groups appear on the front page', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#favBtn');
  await expect(page.locator('#favBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/');
  await expect(page.locator('#favList a.pick')).toHaveText(['WCY26KY3S1']);
  await expect(page.locator('#recentWrap')).toBeHidden(); // the only recent group is already a favourite
  await page.locator('#favList a.pick').click();
  await expect(page).toHaveURL(ON_GROUP);
  await pressTool(page, '#favBtn');
  await expect(page.locator('#favBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/');
  await expect(page.locator('#recentList a.pick')).toHaveText(['WCY26KY3S1']);
});

test('enter in the front page search opens the only matching group', async ({ page }) => {
  await page.goto('/');
  await page.locator('#groupSearch').fill('wcy26ky3s1');
  await page.locator('#groupSearch').press('Enter');
  await expect(page).toHaveURL(ON_GROUP);
});

test('a plan that changed since the last visit says what changed', async ({ page }) => {
  await openGroup(page);
  await expect(page.locator('#changeNotice')).toBeHidden();
  await page.evaluate(() => {
    const key = 'planwat:seen:WCY26KY3S1';
    const seen = JSON.parse(localStorage.getItem(key));
    seen.shift();
    seen.push('2026-10-16|08:00|09:35|Stary przedmiot|Wykład|1 S');
    localStorage.setItem(key, JSON.stringify(seen));
  });
  await page.reload();
  await expect(page.locator('#changeNotice')).toBeVisible();
  await expect(page.locator('#changeText')).toHaveText('Plan zmienił się od ostatniej wizyty: 1 nowe zajęcia, 1 usunięte.');
  await page.locator('#changeShow').click();
  await expect(tool(page)).toContainText('Stary przedmiot');
  await page.keyboard.press('Escape');
  await page.locator('#changeOk').click();
  await expect(page.locator('#changeNotice')).toBeHidden();
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(page.locator('#changeNotice')).toBeHidden();
});

test('a moved class is one change with both rooms, tagged in the plan until it is confirmed', async ({ page }) => {
  await openGroup(page);
  await page.evaluate(() => {
    const key = 'planwat:seen:WCY26KY3S1';
    const seen = JSON.parse(localStorage.getItem(key));
    const i = seen.findIndex((k) => k.startsWith('2026-10-15|09:50|'));
    seen[i] = seen[i].replace(/[^|]*$/, '203 65');
    localStorage.setItem(key, JSON.stringify(seen));
  });
  // the front page marks the group once it is a favourite
  await page.evaluate(() => localStorage.setItem('planwat:favs', '["WCY26KY3S1"]'));
  await page.goto('/');
  await expect(page.locator('#favList .pick')).toHaveText('WCY26KY3S1 Zmiany');
  await expect(page.locator('#liveCards .now-group')).toContainText('Zmiany');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);  // the badge fits

  await page.goto(GROUP);
  await expect(page.locator('#changeText')).toHaveText('Plan zmienił się od ostatniej wizyty: 1 przeniesione zajęcia.');
  await expect(page.locator('#weekBody .lesson .tag')).toHaveText(['Zmiana sali']);
  await page.locator('#changeShow').click();
  await expect(tool(page).locator('.mylist li')).toHaveCount(1);
  await expect(tool(page).locator('.mylist .my-move')).toHaveText('sala 203 65 → sala 314 S');
  await page.keyboard.press('Escape');
  await page.locator('#changeOk').click();
  await expect(page.locator('#weekBody .lesson .tag')).toHaveCount(0);
  await page.goto('/');
  await expect(page.locator('#liveCards .now-card')).toHaveCount(1);
  await expect(page.locator('#favList .pick')).toHaveText('WCY26KY3S1');
  await noCsp(page);
});

test('hiding a subject is not a change of the plan', async ({ page }) => {
  await openGroup(page);
  await page.evaluate(() => localStorage.setItem('planwat:hide:WCY26KY3S1', '["Matematyka II"]'));
  await page.reload();
  await expect(page.locator('#hiddenNotice')).toBeVisible();
  await expect(page.locator('#changeNotice')).toBeHidden();
  await page.evaluate(() => localStorage.setItem('planwat:hide:WCY26KY3S1', '[]'));
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(page.locator('#changeNotice')).toBeHidden();
});

test('a hidden subject the faculty dropped is no change, and an emptied plan forgets nothing', async ({ page }) => {
  await openGroup(page);
  const seen = await page.evaluate(() => {
    const key = 'planwat:seen:WCY26KY3S1';
    const all = JSON.parse(localStorage.getItem(key)).concat('2026-10-16|08:00|09:35|Stary przedmiot|Wykład|1 S');
    localStorage.setItem(key, JSON.stringify(all));
    localStorage.setItem('planwat:hide:WCY26KY3S1', '["Stary przedmiot"]');
    return all.length;
  });
  await page.route('**/plan.ics', async (route) => {
    const body = (await (await route.fetch()).text()).replace(/BEGIN:VEVENT[\s\S]*END:VEVENT\r?\n/, '');
    await route.fulfill({ status: 200, contentType: 'text/calendar', body });
  });
  await page.goto('/');
  await page.goto(GROUP);
  await expect(page.locator('#staleNotice')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('planwat:seen:WCY26KY3S1')).length)).toBe(seen);
  await page.unroute('**/plan.ics');
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(page.locator('#changeNotice')).toBeHidden();
});

test('on a phone in another time zone the class on campus now is still the one marked', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ timezoneId: 'America/New_York', baseURL, serviceWorkers: 'block' });
  const page = await context.newPage();
  await openGroup(page);
  await expect(page.locator('#weekBody .lesson.is-now')).toHaveAttribute('data-start', '09:50');
  await context.close();
});

test('a page left open overnight moves to the new day and takes the new plan', async ({ page }) => {
  await openGroup(page);
  await expect(page.locator('.day.is-today .lesson').first()).toHaveAttribute('data-date', '2026-10-15');
  await page.route('**/plan.ics', async (route) => {
    const body = (await (await route.fetch()).text()).replace(/SUMMARY:[^\r\n]*/, 'SUMMARY:Nowy przedmiot');
    await route.fulfill({ status: 200, contentType: 'text/calendar', body });
  });
  await page.clock.setFixedTime(new Date('2026-10-16T07:00:00+02:00'));
  const reloaded = page.waitForEvent('load');
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await reloaded;
  await expect(page.locator('.day.is-today .lesson').first()).toHaveAttribute('data-date', '2026-10-16');
  await expect(page.locator('#changeNotice')).toBeVisible();
});

test('a class added in another tab is still there after one is added here', async ({ page }) => {
  await openGroup(page);
  await pressTool(page, '#extrasBtn');
  await page.evaluate(() => localStorage.setItem('planwat:extras:WCY26KY3S1', JSON.stringify([{ id: 'other', title: 'Z innej karty',
    start: '18:00', end: '19:00', weekly: false, date: '2026-10-21' }])));
  await page.locator('#extraAdd').click();
  await page.locator('#extraTitle').fill('Z tej karty');
  await page.locator('#extraStart').fill('16:00');
  await page.locator('#extraEnd').fill('17:00');
  await page.locator('#extraSave').click();
  await expect(page.locator('#extraList')).toContainText('Z tej karty');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('planwat:extras:WCY26KY3S1')).map((x) => x.title).sort()))
    .toEqual(['Z innej karty', 'Z tej karty']);
});

test('a group whose plan did not load is named, never shown as free', async ({ page }) => {
  await openGroup(page);
  await page.route('**/WCY26KY1S1/plan.ics', (route) => route.fulfill({ status: 500, body: '' }));
  await page.goto('/');
  await page.goto(GROUP + '#porownaj=groups=WCY26KY1S1&week=2026-10-12');
  await expect(tool(page)).toContainText('Nie udało się wczytać planu: WCY26KY1S1');
  await expect(tool(page)).not.toContainText('Wszyscy wolni');
});

test('a new semester starts with its own settings and leaves the old ones with the old plan', async ({ page }) => {
  await openGroup(page);
  await expect(page.locator('#termLine')).toHaveAttribute('data-term', '2026-27-zima');
  await page.evaluate(() => {
    localStorage.setItem('planwat:hide:WCY26KY3S1', '["Matematyka II"]');
    localStorage.setItem('planwat:extras:WCY26KY3S1', JSON.stringify([
      { id: 'xa', title: 'SKS zimą', start: '18:00', end: '19:30', weekly: true, dow: 3, from: '2026-10-01' },
      { id: 'xb', title: 'Poprawka z fizyki', start: '10:00', end: '12:00', weekly: false, date: '2027-02-25', kind: 'exam' }]));
  });
  // the site turns to summer: a new plan under the same address
  await page.route(new RegExp(GROUP + '$'), async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace('data-term="2026-27-zima"', 'data-term="2026-27-lato"') });
  });
  await page.route('**/plan.ics', async (route) => {
    const res = await route.fetch();
    const month = { 202609: '202703', 202610: '202703', 202611: '202704', 202612: '202705', 202701: '202707', 202702: '202708' };
    const body = (await res.text()).replace(/^(DTSTART|DTEND|X-PLAN-SEMESTER)([^:]*:)(\d{6})/gm, (_, a, b, m) => a + b + month[m])
      .replace(/(SEMESTER-START:)\d+/, '$120270301');
    await route.fulfill({ response: res, body });
  });
  await page.clock.setFixedTime(new Date('2027-02-23T10:00:00+01:00'));
  await page.goto('/');
  await page.goto(GROUP);
  await expect(page.locator('#toast')).toContainText('Nowy semestr');
  await expect(page.locator('#hiddenNotice')).toBeHidden();
  await expect(page.locator('#changeNotice')).toBeHidden();
  await expect(page.locator('#live')).toContainText('Poprawka z fizyki');  // still to come, so it stays in sight
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('planwat:hide:WCY26KY3S1:plan-2026-27-zima.ics')))).toEqual(['Matematyka II']);
  await pressTool(page, '#extrasBtn');
  await expect(page.locator('#extraList .extra-item')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  await expect(page.locator('#toast')).not.toContainText('Nowy semestr');
});

test('settings move to another browser with a link, after a confirmation', async ({ page, browser }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.name = t; return Promise.resolve(); } } });
  });
  const problems = await openGroup(page);
  await pressTool(page, '#moveBtn');
  await expect(tool(page)).toContainText('Nie masz tu jeszcze nic do przeniesienia');
  await expect(page.locator('#moveCode')).toHaveCount(0);
  await page.evaluate(() => {
    localStorage.setItem('planwat:favs', '["WCY26KY3S1","WCY26KY1S1"]');
    localStorage.setItem('planwat:hide:WCY26KY3S1', '["Matematyka II"]');
    localStorage.setItem('planwat:extras:WCY26KY3S1', JSON.stringify([
      { id: 'xa', title: 'SKS <b>żagle</b>', room: 'SWF', start: '18:00', end: '19:30', weekly: false, date: '2026-10-15', from: '2026-10-01' }]));
  });
  await page.reload();
  await pressTool(page, '#moveBtn');
  await expect(page.locator('#moveCode')).toBeVisible();
  await page.locator('#moveCopy').click();
  await expect(page.locator('#toast')).toContainText('Skopiowano link z ustawieniami');
  const link = await page.evaluate(() => window.name);
  expect(link).toMatch(/\/WCY26KY3S1\/#przenies=dane=[\w-]+$/);

  const context = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Europe/Warsaw', locale: 'pl-PL' });
  const other = await context.newPage();
  await other.clock.setFixedTime(THURSDAY_1030);
  await other.goto(link);
  await expect(other.locator('#toolTitle')).toHaveText('Ustawienia z linku');
  await expect(tool(other).locator('.rows li')).toHaveCount(3);
  await expect(tool(other)).toContainText('WCY26KY3S1: Matematyka II');  // by name, so the reader knows what they save
  await expect(other).toHaveURL(ON_GROUP);  // the settings are not left in the address
  expect(await other.evaluate(() => localStorage.getItem('planwat:favs'))).toBe(null);  // nothing saved before the tap
  await other.locator('#moveSave').click();
  await expect(other.locator('.lesson.is-extra')).toContainText('SKS <b>żagle</b>');
  await expect(other.locator('#hiddenNotice')).toBeVisible();
  await expect(other.locator('#favBtn')).toHaveAttribute('aria-pressed', 'true');
  await context.close();

  // pasted instead of opened; anything else is refused
  await page.locator('#movePaste').fill('https://example.com/#sesja=kind=all');
  await page.locator('#moveOpen').click();
  await expect(page.locator('#toast')).toContainText('To nie jest link z ustawieniami');
  await page.locator('#movePaste').fill(link);
  await page.locator('#movePaste').press('Enter');
  await expect(page.locator('#toolTitle')).toHaveText('Ustawienia z linku');
  expect(problems).toEqual([]);
  await noCsp(page);
});

test('tool links open the sheet their address describes and keep it current', async ({ page }) => {
  const closeSheet = async () => {
    await page.locator('#toolClose').click();
    await expect(tool(page)).toBeHidden();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
  };
  const hashIs = async (hash) => expect.poll(() => page.evaluate(() => location.hash)).toBe(hash);

  const problems = await openGroup(page, { path: GROUP + '#sesja=kind=exam&past=1&remind=30' });
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Sesja egzaminacyjna');
  await expect(page.locator('#sessionKind .choice[data-value="exam"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#sessionPast')).toBeChecked();
  await expect(page.locator('#sessionRemind .choice[data-value="30"]')).toHaveAttribute('aria-pressed', 'true');
  await hashIs('#sesja=kind=exam&past=1&remind=30');
  await page.locator('#sessionKind .choice[data-value="credit"]').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#sesja=kind=credit&past=1&remind=30');
  await closeSheet();

  await page.goto(GROUP + '#wolne=date=2026-10-16&time=10:30&dur=90&later=1&q=3');
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Wolne sale');
  await expect(page.locator('#frDate')).toHaveValue('2026-10-16');
  await expect(page.locator('#frTime')).toHaveValue('10:30');
  await expect(page.locator('#frLater')).toBeChecked();
  await expect(page.locator('#frQuery')).toHaveValue('3');
  await expect(page.locator('#frDur .choice[data-value="90"]')).toHaveAttribute('aria-pressed', 'true');
  await hashIs('#wolne=date=2026-10-16&time=10:30&dur=90&q=3&later=1');
  await page.locator('#frQuery').fill('308');
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#wolne=date=2026-10-16&time=10:30&dur=90&q=308&later=1');
  await closeSheet();

  await page.goto(GROUP + '#porownaj=groups=WCY26KY1S1&week=2026-10-19');
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Porównaj grupy');
  await expect(page.locator('.gchips .chip')).toHaveCount(2);
  await expect(page.locator('.gchips .chip')).toHaveText(['WCY26KY3S1 (ta grupa)', 'WCY26KY1S1']);
  await expect(page.locator('#cmpWeek')).toHaveText('19.10–24.10');
  await hashIs('#porownaj=groups=WCY26KY1S1&week=2026-10-19');
  await tool(page).getByRole('button', { name: 'Następny tydzień' }).click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#porownaj=groups=WCY26KY1S1&week=2026-10-26');
  await closeSheet();

  await page.goto(GROUP + '#odrab=subject=Matematyka%20II&type=%C4%86wiczenia&free=0');
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Gdzie odrobić: Matematyka II');
  await expect(page.locator('#cuType .choice[data-value="Ćwiczenia"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#cuFree')).not.toBeChecked();
  await hashIs('#odrab=subject=Matematyka%20II&type=%C4%86wiczenia&free=0');
  await page.locator('#cuType .choice[data-value=""]').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#odrab=subject=Matematyka%20II&free=0');
  await closeSheet();

  await page.goto(GROUP + '#mapa=tab=like&mode=lighter');
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Mapa planów');
  await expect(page.locator('#pmt-like')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#pmMode .choice[data-value="lighter"]')).toHaveAttribute('aria-pressed', 'true');
  await hashIs('#mapa=tab=like&mode=lighter');
  await page.locator('#pmt-map').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#mapa=tab=map&mode=lighter');
  await closeSheet();

  // an unknown or malformed address is ignored, and the week/class links still work around the new tools
  for (const bad of ['#nieznane=1', '#constructor=x=1']) {
    await page.goto(GROUP + bad);
    await expect(page.locator('.lesson').first()).toBeVisible();
    await expect(page.locator('#toolSheet')).toBeHidden();
  }
  expect(problems).toEqual([]);
  await noCsp(page);
});

test('the plan history tool stays hidden without a feed and renders documented changes when opened', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = await openGroup(page);
  // the test build has no --history: no button, no request for zmiany.json
  await expect(page.locator('#historyBtn')).toBeHidden();
  await showTool(page, '#historyBtn');
  const feed = {
    days: 30,
    changes: [
      { at: '2026-12-05T06:30',
        added: [['2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '314 S']],
        removed: [['2026-10-05', '08:00', '09:35', 'Matematyka', 'Wykład', '1.16/16']] },
      { at: '2026-12-04T03:29', added: [['2026-12-16', '16:00', '17:35', 'Matematyka dyskretna I', 'Ćwiczenia', '317 S']],
        removed: [['2026-12-11', '13:30', '15:05', 'Matematyka dyskretna I', 'Ćwiczenia', '252 S']] },
      { at: '2026-12-03T12:15', added: [],
        removed: [['2026-10-07', '12:00', '13:35', '-', 'Egzamin', '2 S']] },
    ],
  };
  await page.route('**/WCY26KY3S1/zmiany.json', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) }));
  await page.locator('#historyBtn').evaluate((el) => { el.removeAttribute('hidden'); });
  await page.locator('#historyBtn').click();
  const sheet = tool(page);
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('#toolTitle')).toHaveText('Historia zmian');
  await expect(sheet).toContainText('Zmiany planu z ostatnich 30 dni, od najnowszej.');
  await expect(sheet.locator('.skel')).toHaveCount(0);
  await expect(sheet.locator('h3')).toHaveText(['05.12.2026, 06:30', '04.12.2026, 03:29', '03.12.2026, 12:15']);
  await expect(sheet.locator('.history-sub')).toHaveText([
    'Przeniesione (1)', 'Przeniesione (1)', 'Usunięte (1)',
  ]);
  await expect(sheet.locator('.mylist li')).toHaveCount(3);
  await expect(sheet.locator('.my-date').first()).toHaveText('5 paź');
  await expect(sheet.locator('.mylist li').nth(0)).toContainText('Matematyka');
  await expect(sheet.locator('.mylist li').nth(0)).toContainText('sala 1.16/16 → sala 314 S');
  // another date: one move under the new day, not a new class and a removed one
  await expect(sheet.locator('.my-date').nth(1)).toHaveText('16 gru');
  await expect(sheet.locator('.my-move').nth(1)).toHaveText('pt 11.12, 13:30–15:05, sala 252 S → śr 16.12, 16:00–17:35, sala 317 S');
  await expect(sheet.locator('.mylist li').nth(2).locator('b').last()).toHaveText('Egzamin');  // no subject: the type names it
  await expect(sheet.locator('.mylist li').nth(2)).toContainText('śr 12:00–13:35 · 2 S');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#toolSheet')).opacity === '1');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  expect(await page.evaluate(() => window.__csp)).toEqual([]);
  expect(problems).toEqual([]);
});

test('the list view and the tool sheets have no serious or critical accessibility violations', async ({ page }) => {
  test.slow(); // several full axe scans
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGroup(page);
  const scan = async () => {
    // a sheet still fading in reads as low contrast; wait for every finite animation to end and for an open sheet to be
    // fully opaque (WebKit can report its fade as done a frame or two early)
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity)
      && Array.prototype.every.call(document.querySelectorAll('dialog[open]'), (d) => getComputedStyle(d).opacity === '1'));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    return results.violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  };
  await page.locator('#progress summary').click();
  await page.locator('#viewSeg button[data-view="list"]').click();
  expect(await scan()).toEqual([]);
  await page.locator('#viewSeg button[data-view="month"]').click();
  expect(await scan()).toEqual([]);
  for (const id of ['#statsBtn', '#sessionBtn', '#roomsBtn', '#profileBtn', '#calBtn', '#subjectsBtn', '#extrasBtn', '#moveBtn', '#shareBtn']) {
    await pressTool(page, id);
    await expect(tool(page)).toBeVisible();
    await expect(tool(page).locator('.skel')).toHaveCount(0);
    expect(await scan(), id).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(tool(page)).toBeHidden();
  }
});

test('the front page shows what is on now in a favourite group', async ({ page }) => {
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.addInitScript(() => localStorage.setItem('planwat:favs', JSON.stringify(['WCY26KY3S1'])));
  await page.goto('/');
  const card = page.locator('#liveCards a.now-card');
  await expect(card).toHaveCount(1);
  await expect(card).toHaveClass(/live/);
  await expect(card).toContainText('Teraz · do');
  await expect(card).toContainText('314 S');
  await card.click();
  await expect(page).toHaveURL(ON_GROUP);
});

test('the front page holds a favourite group\'s card in place while its plan loads', async ({ page }) => {
  const release = await holdRoute(page, '**/WCY26KY3S1/plan.ics');
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.addInitScript(() => localStorage.setItem('planwat:favs', JSON.stringify(['WCY26KY3S1'])));
  await page.goto('/');
  await expect(page.locator('#liveSec')).toBeVisible();
  await expect(page.locator('#liveCards .skel-card')).toHaveCount(1);
  await expect(page.locator('#liveCards')).toHaveAttribute('aria-busy', 'true');
  release();
  await expect(page.locator('#liveCards a.now-card')).toHaveCount(1);
  await expect(page.locator('#liveCards .skel-card')).toHaveCount(0);
  await expect(page.locator('#liveCards')).not.toHaveAttribute('aria-busy');
});

test('a star on a group tile adds it to the favourites, and a faculty narrows to an intake year', async ({ page }) => {
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/');
  await expect(page.locator('#saved')).toBeHidden();
  await page.locator('.fac-card[data-fac-card="WCY"]').click();
  const star = page.locator('button.star[data-star="WCY26KY3S1"]');
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#favList a.pick')).toHaveText(['WCY26KY3S1']);
  await expect(page.locator('#liveCards a.now-card')).toHaveCount(1);
  await star.click();
  await expect(page.locator('#saved')).toBeHidden();

  // the faculty view: its title, its intake years, only its groups; the back button returns to the cards
  await expect(page.locator('#facTitle')).toContainText('WCY');
  await expect(page.locator('section[data-fac-section]:not([hidden])')).toHaveCount(1);
  await page.locator('#years .chip[data-year="2026"]').click();
  await expect(page.locator('#years .chip[data-year="2026"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/[?&]w=WCY&r=2026/);
  const years = await page.locator('#groupList li.row:not([hidden])').evaluateAll((rows) => rows.map((r) => r.dataset.year));
  expect(new Set(years)).toEqual(new Set(['2026']));
  await page.locator('#facBack').click();
  await expect(page.locator('#overview')).toBeVisible();
  await expect(page.locator('.fac-card[data-fac-card="WCY"]')).toBeFocused();
  await expect(page.locator('section[data-fac-section]:not([hidden])')).toHaveCount(0);
});

test('the front page search takes the "/" key and a ?q= link', async ({ page }) => {
  await page.goto('/?q=wcy26ky3');
  await expect(page.locator('#groupSearch')).toHaveValue('wcy26ky3');
  await expect(page.locator('a.group[href="WCY26KY3S1/"]')).toBeVisible();
  await page.locator('#clearSearch').click();
  await expect(page.locator('#groupSearch')).toHaveValue('');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('/');
  await expect(page.locator('#groupSearch')).toBeFocused();
});

test('a faculty and intake year lead to a group, and coming back restores them', async ({ page }) => {
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/');
  await page.locator('.fac-card[data-fac-card="WCY"]').click();
  await expect(page.locator('#facTitle')).toBeFocused();
  await page.locator('#years .chip[data-year="2026"]').click();
  await page.locator('a.group[href="WCY26KY3S1/"]').click();
  await expect(page).toHaveURL(ON_GROUP);
  await expect(page.locator('.lesson').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('#facHead')).toBeVisible();
  await expect(page.locator('#years .chip[data-year="2026"]')).toHaveAttribute('aria-pressed', 'true');
  // the back gesture leaves the faculty for the cards
  await page.goBack();
  await expect(page.locator('#overview')).toBeVisible();
  await expect(page.locator('#facHead')).toBeHidden();
});

test('each class shows which meeting of its subject and type it is', async ({ page }) => {
  const problems = await openGroup(page);
  const types = await page.locator('#weekBody .lesson .type').allTextContents();
  expect(types.some((t) => /^(Wykład|Ćwiczenia|Laboratorium) · \d+\/\d+$/.test(t))).toBe(true);
  for (const t of types) {
    const m = t.match(/(\d+)\/(\d+)$/);
    if (m) expect(Number(m[1])).toBeLessThanOrEqual(Number(m[2]));
  }
  expect(problems).toEqual([]);
});

test('tapping a class finds where to make up that very meeting', async ({ page }) => {
  await openGroup(page);
  // a lecture is not made up: the class on now (Matematyka II, a lecture) opens nothing
  await expect(page.locator('#weekBody .lesson.is-now')).not.toHaveAttribute('data-catchup', '');
  const lesson = page.locator('#weekBody .lesson[data-catchup][data-subject="Matematyka II"]').first();
  const type = (await lesson.locator('.type').textContent()).match(/^(.+) · (\d+)\/(\d+)$/);
  expect(type).not.toBeNull();
  await lesson.locator('.time').click();
  await expect(tool(page)).toBeVisible();
  await expect(page.locator('#toolTitle')).toHaveText('Gdzie odrobić: Matematyka II');
  await expect(tool(page)).toContainText(`Spotkanie: ${type[1]} nr ${type[2]} z ${type[3]}`);
  await expect(tool(page).locator('p[role="status"]')).toContainText(/Znaleziono \d+ termin|Brak tego spotkania/);
  for (const li of await tool(page).locator('ul.rows li').all()) {
    await expect(li.locator('.m')).toContainText(`· nr ${type[2]}`);
  }
  // the whole subject is one step away
  await tool(page).getByRole('button', { name: 'Pokaż wszystkie terminy przedmiotu' }).click();
  await expect(tool(page).locator('#cuType')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tool(page)).toBeHidden();

  // the room link inside the class keeps going to the map, and the subject is a keyboard-reachable button
  await expect(lesson.locator('.room a')).toHaveAttribute('href', /^\.\.\/mapa\/\?b=/);
  // only the room text is the map link: the pin next to it belongs to the class like everything else
  await lesson.locator('.room svg').click();
  await expect(tool(page)).toBeVisible();
  // the pin opened the catch-up tool for this meeting: still this group's page, now carrying the tool's link
  await expect(page).toHaveURL(new RegExp('/WCY26KY3S1/#odrab=subject=Matematyka%20II&type='
    + encodeURIComponent(type[1]) + '&n=' + type[2] + '&of=' + type[3]));
  await page.keyboard.press('Escape');
  await expect(tool(page)).toBeHidden();
  await lesson.locator('button.subj').focus();
  await page.keyboard.press('Enter');
  await expect(tool(page)).toBeVisible();
  await noCsp(page);
});

test('a plan whose lessons all predate the semester says the faculty has not published it yet', async ({ page }) => {
  await page.route('**/plan.ics', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/X-PLAN-SEMESTER-START:\d+/, 'X-PLAN-SEMESTER-START:20990101');
    await route.fulfill({ response: res, body });
  });
  const problems = await openGroup(page);
  await expect(page.locator('#staleNotice')).toBeVisible();
  expect(problems).toEqual([]);
});

test('a term the faculty has not published has no lessons at all, and says so', async ({ page }) => {
  await page.route('**/plan.ics', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/BEGIN:VEVENT[\s\S]*?END:VEVENT\r?\n/g, '');
    await route.fulfill({ response: res, body });
  });
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto(GROUP);
  await expect(page.locator('#staleNotice')).toBeVisible();
  // the notice in the stack says it once; the week only says it is empty
  await expect(page.locator('#notices #staleNotice')).toContainText('nie opublikował jeszcze planu');
  await expect(page.locator('#weekBody .session-banner').first()).toContainText('Brak zajęć w tym tygodniu');
  await expect(page.locator('.session-banner').first()).not.toContainText('sesja egzaminacyjna');
  await expect(page.locator('.lesson')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a current plan does not show the unpublished notice', async ({ page }) => {
  await openGroup(page);
  await expect(page.locator('#staleNotice')).toBeHidden();
});

test('a group with two terms switches between them with ?t= and exports the term on show', async ({ page }) => {
  const nav = '<nav class="termswitch" id="termSwitch" aria-label="Semestr"><a href="./" data-term="2026-27-zima" aria-current="true">Zima 2026/27</a>' +
    '<a href="./?t=2026-27-lato" data-term="2026-27-lato">Lato 2026/27</a></nav>';
  await page.route(/\/WCY26KY3S1\/(\?.*)?$/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace(/(<p class="sub[^>]*id="termLine">[^<]*<\/p>)/, `$1${nav}`) });
  });
  await page.route('**/plan-2026-27-lato.ics', async (route) => {
    const res = await page.request.get(new URL('plan.ics', route.request().url()).href);
    await route.fulfill({ status: 200, contentType: 'text/calendar', body: (await res.text()).replace(/X-PLAN-TERM:.*/, 'X-PLAN-TERM:semestr letni 2026/27') });
  });
  const problems = await openGroup(page, { path: `${GROUP}?t=2026-27-lato` });
  await expect(page.locator('#termLine')).toContainText('letni');
  await expect(page.locator('#icsLink')).toHaveAttribute('href', 'plan-2026-27-lato.ics');
  await expect(page.locator('#factUpdated')).toBeHidden();
  await expect(page.locator('#termSwitch a[aria-current]')).toHaveText('Zima 2026/27'); // markup is static: current term of the build
  // the map gets the same semester, and "Gdzie odrobić?" (this semester's plans) is not offered
  await expect(page.locator('a.daymap').first()).toHaveAttribute('href', /&t=2026-27-lato$/);
  await expect(page.locator('#weekBody [data-catchup]')).toHaveCount(0);
  await page.goto(GROUP + '?t=nope');
  await expect(page.locator('#icsLink')).toHaveAttribute('href', 'plan.ics');
  expect(problems).toEqual([]);
});

test('"Moje przedmioty" hides a subject everywhere, remembers it, and the downloaded file leaves it out', async ({ page }) => {
  const problems = await openGroup(page);
  const before = await page.locator('#weekBody .lesson').count();
  const firstSubject = (await page.locator('#weekBody .lesson .subj').first().textContent()).trim();
  await pressTool(page, '#subjectsBtn');
  const boxes = page.locator('#toolBody .mysubjects input');
  expect(await boxes.count()).toBeGreaterThan(1);
  await page.locator('#toolBody .mysubjects label').filter({ has: page.getByText(firstSubject, { exact: true }) }).locator('input').uncheck();
  await page.getByRole('button', { name: 'Zastosuj' }).click();
  await expect(page.locator('#hiddenNotice')).toBeVisible();
  expect(await page.locator('#weekBody .lesson').count()).toBeLessThan(before);
  const shown = (await page.locator('#weekBody .lesson .subj').allTextContents()).map((t) => t.trim());
  expect(shown).not.toContain(firstSubject);
  const href = await page.locator('#icsLink').getAttribute('href');
  expect(href.startsWith('blob:')).toBe(true);
  await showTool(page, '#icsLink');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#icsLink').click()]);
  const text = fs.readFileSync(await download.path(), 'utf-8');
  const titles = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).filter((l) => l.startsWith('SUMMARY:'));
  expect(titles.length).toBeGreaterThan(0);
  // the published titles carry the class type: "SUMMARY:<subject> (<type>)"
  expect(titles.filter((l) => l === 'SUMMARY:' + firstSubject || l.startsWith('SUMMARY:' + firstSubject + ' ('))).toEqual([]);
  expect(titles.some((l) => / \([^()]+\)$/.test(l))).toBe(true);
  expect(text).toContain('BEGIN:VCALENDAR');
  await closeTools(page);
  await page.locator('#hiddenEdit').click();
  await page.getByRole('button', { name: 'Pokaż wszystkie' }).click();
  await expect(page.locator('#hiddenNotice')).toBeHidden();
  await expect(page.locator('#weekBody .lesson')).toHaveCount(before);  // waits for the redraw
  expect(problems).toEqual([]);
});

test('"Moje przedmioty" can hide one kind of a subject\'s classes and keep the rest', async ({ page }) => {
  const problems = await openGroup(page);
  const subject = 'Matematyka I';  // a lecture on Monday and exercises on Friday of the opening week
  const ofSubject = page.locator('#weekBody .lesson').filter({ has: page.getByText(subject, { exact: true }) });
  await expect(ofSubject).toHaveCount(2);
  const types = (await ofSubject.locator('.type').allTextContents()).map((t) => t.trim());
  await pressTool(page, '#subjectsBtn');
  const item = page.locator('#toolBody .mysub').filter({ has: page.locator('.mysub-head').getByText(subject, { exact: true }) });
  const parts = item.locator('.mysub-parts');
  await expect(parts).toBeHidden();
  await item.locator('.mysub-toggle').click();
  await expect(item.locator('.mysub-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(parts.locator('label')).toHaveText(['wykłady', 'ćwiczenia']);
  await parts.locator('label').filter({ hasText: 'ćwiczenia' }).locator('input').uncheck();
  expect(await item.locator('.mysub-head input').evaluate((/** @type {HTMLInputElement} */ n) => n.indeterminate)).toBe(true);
  await page.getByRole('button', { name: 'Zastosuj' }).click();

  await expect(page.locator('#hiddenText')).toContainText('Ukryto 1 rodzaj zajęć');
  await expect(ofSubject).toHaveCount(1);
  expect((await ofSubject.locator('.type').textContent()).trim()).toBe(types[0]);
  await showTool(page, '#icsLink');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#icsLink').click()]);
  const events = fs.readFileSync(await download.path(), 'utf-8').replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1);
  const kinds = events.filter((e) => e.split(/\r?\n/).some((l) => l.startsWith('SUMMARY:' + subject + ' ('))).map((e) => /^CATEGORIES:(.*)$/m.exec(e)[1].trim());
  expect(kinds).toContain('Wykład');
  expect(kinds).not.toContain('Ćwiczenia');

  await page.reload();
  await expect(page.locator('#hiddenText')).toContainText('Ukryto 1 rodzaj zajęć');
  await expect(ofSubject).toHaveCount(1);
  await closeTools(page);
  await page.locator('#hiddenEdit').click();
  await expect(item.locator('.mysub-parts')).toBeVisible();  // opened where part of a subject is hidden
  expect(await item.locator('.mysub-head input').evaluate((/** @type {HTMLInputElement} */ n) => n.indeterminate)).toBe(true);
  await item.locator('.mysub-head input').check();  // a mixed subject's box shows all of it again
  await expect(item.locator('.mysub-parts input:checked')).toHaveCount(2);
  await page.getByRole('button', { name: 'Zastosuj' }).click();
  await expect(page.locator('#hiddenNotice')).toBeHidden();
  await expect(ofSubject).toHaveCount(2);
  expect(problems).toEqual([]);
});

test('the system light theme is followed, and a stored choice wins and survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const problems = await openGroup(page);
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe('rgb(242, 242, 247)');
  // the footer's Motyw swaps its row of tools for the three choices
  await page.locator('#themeBtn').click();
  await page.locator('[data-theme-set="dark"]').click();
  expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
  // a chosen theme fades over for a moment, so wait for its final colour
  await expect.poll(bg).toBe('rgb(0, 0, 0)');
  await page.reload();
  await expect(page.locator('.lesson').first()).toBeVisible();
  expect(await bg()).toBe('rgb(0, 0, 0)');
  await expect(page.locator('[data-theme-set="dark"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#themeBtn').click();
  await page.locator('[data-theme-set="auto"]').click();
  await expect.poll(bg).toBe('rgb(242, 242, 247)');
  expect(problems).toEqual([]);
});

test('the front page and a group page in the light theme have no serious or critical accessibility violations', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  const scan = async () => {
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  };
  await openGroup(page);
  expect(await scan()).toEqual([]);
  await page.locator('#viewSeg button[data-view="list"]').click();
  expect(await scan()).toEqual([]);
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  expect(await scan()).toEqual([]);
});

test('the map page stays dark whatever the system theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/mapa/');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(0, 0, 0)');
});

test('printing a week gives one clean A4 sheet without the page chrome', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only');
  await openGroup(page);
  await page.emulateMedia({ media: 'print' });
  const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
  expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(1);
  for (const gone of ['.tools', '.viewbar', '.live', '#progress', '.legend', '.themeswitch']) {
    await expect(page.locator(gone).first()).toBeHidden();
  }
  await expect(page.locator('.dow').first()).toBeVisible();
});

test('the fullest week still prints on one sheet, one line per class', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only');
  const plan = JSON.parse(fs.readFileSync(path.join(__dirname, '../fixtures/wcy26ky3s1.plan.json'), 'utf8'));
  const count = (w) => Object.values(w.days).flat().length;
  const fullest = plan.weeks.reduce((a, b) => (count(b) > count(a) ? b : a));
  await page.setViewportSize({ width: 794, height: 1123 }); // A4 at 96 dpi: the width the sheet is laid out at
  await openGroup(page, { at: new Date(`${fullest.monday}T09:00:00+01:00`) });
  await page.emulateMedia({ media: 'print' });
  const left = async (s) => Math.round((await page.locator(s).boundingBox()).x);
  expect(await left('#weekBtn')).toBe(await left('#groupName')); // nothing hangs over the edge, where it is cut off
  expect(await page.locator('#weekBody .lesson').count()).toBeGreaterThan(14);
  const wrapped = await page.locator('#weekBody .lesson').evaluateAll((rows) => rows.filter((r) => {
    const top = (s) => { const x = r.querySelector(s); return x ? x.getBoundingClientRect() : null; };
    const start = top('.time b'), end = top('.time .end'), type = top('.type'), subj = top('.subj');
    return end.top > start.bottom - 2 || (type && type.height && type.top > subj.bottom - 2);
  }).length);
  expect(wrapped).toBe(0);
  const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
  expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length).toBe(1);
});

test('the list and the month print themselves, not the week above them', async ({ page }) => {
  await openGroup(page);
  await page.locator('#viewSeg [data-view="list"]').click();
  await expect(page.locator('#listView .dow').first()).toHaveText(/^Dziś · /);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#weekBody')).toBeHidden();
  await expect(page.locator('.past-toggle')).toBeHidden();
  await expect(page.locator('#listView .rel').first()).toBeHidden(); // "today" means nothing on paper
  await expect(page.locator('#listView .dow').first()).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.locator('#viewSeg [data-view="month"]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#weekBody')).toBeHidden();
  await expect(page.locator('#monthGrid')).toBeVisible();
});

test('"Moje przedmioty" keeps its buttons in view and saves only a change that leaves something', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openGroup(page);
  await pressTool(page, '#subjectsBtn');
  const apply = page.getByRole('button', { name: 'Zastosuj' }), all = page.getByRole('button', { name: 'Pokaż wszystkie' });
  await expect(apply).toBeInViewport({ ratio: 1 });  // without scrolling past the whole list
  // the bar sits on the sheet's bottom edge wherever the list is scrolled: nothing shows through under it
  for (const to of [0, 120, 99999]) {
    const gap = await page.locator('#toolBody').evaluate((b, y) => {
      b.scrollTop = y;
      return b.getBoundingClientRect().bottom - b.querySelector('.sheet-foot').getBoundingClientRect().bottom;
    }, to);
    expect(Math.abs(gap), 'scrolled to ' + to).toBeLessThanOrEqual(1);
  }
  await expect(apply).toBeDisabled();
  await expect(all).toBeDisabled();
  const boxes = page.locator('.mysub-head input');
  await boxes.first().uncheck();
  await expect(apply).toBeEnabled();
  await expect(page.locator('.mysub').first()).toHaveClass(/is-off/);
  await boxes.first().check();
  await expect(apply).toBeDisabled();
  for (const box of await boxes.all()) await box.uncheck();
  await expect(apply).toBeDisabled();
  await expect(tool(page).getByText('Zostaw przynajmniej jeden przedmiot.')).toBeVisible();
});

test('on the smallest phone every slide of the tour and the news fits: no cut text, no drawing past its frame', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => localStorage.setItem('planwat:tour', '1'));
  await openGroup(page, { path: `${GROUP}?news=1` });
  const misfits = (id) => page.evaluate((sel) => {
    const track = document.querySelector(sel), out = [];
    if (track.scrollHeight > track.clientHeight) out.push('text is cut off by ' + (track.scrollHeight - track.clientHeight));
    for (const art of track.querySelectorAll('.tour-art')) {
      const frame = art.getBoundingClientRect(), title = art.parentElement.querySelector('h3').textContent;
      for (const el of art.querySelectorAll('.tm-pt, .tm-res, .tm-found, .tm-list, .tm-bubble, .tm-paper, .tm-facts, .tm-tool, .tm-btn, .tm-qr')) {
        const box = el.getBoundingClientRect();
        if (box.width && (box.left < frame.left - 1 || box.right > frame.right + 1)) out.push(title + ': ' + el.className);
      }
    }
    const bars = track.querySelector('.tm-bars'), facts = track.querySelector('.tm-facts');
    if (bars && bars.getBoundingClientRect().bottom > facts.getBoundingClientRect().top) out.push('the chart runs into the tiles');
    return out;
  }, id);
  await expect(page.locator('#newsSheet')).toBeVisible();
  expect(await misfits('#newsTrack')).toEqual([]);
  await page.click('#newsSkip');
  await pressTool(page, '#tourBtn');
  await expect(page.locator('#tourSheet')).toBeVisible();
  expect(await misfits('#tourTrack')).toEqual([]);
});

test('the first-visit tour opens once, pages with Dalej and is not repeated', async ({ page }) => {
  const problems = await openGroup(page, { path: `${GROUP}?tour=1` });
  const tour = page.locator('#tourSheet');
  await expect(tour).toBeVisible();
  await expect(page.locator('#tourSheet h3').first()).toHaveText('Przesuń, aby zmienić tydzień');
  await page.click('#tourNext');
  await expect(page.locator('#tourDots button[aria-current="true"]')).toHaveAttribute('aria-label', 'Krok 2 z 10');
  for (let i = 0; i < 8; i++) await page.click('#tourNext');
  await expect(page.locator('#tourNext')).toHaveText('Zaczynamy');
  await expect(page.locator('#tourSkip')).toBeHidden();
  await page.click('#tourNext');
  await expect(tour).toBeHidden();
  await page.reload();
  await page.waitForTimeout(2000);
  await expect(tour).toBeHidden();
  await pressTool(page, '#tourBtn');
  await expect(tour).toBeVisible();
  await page.click('#tourSkip');
  await expect(tour).toBeHidden();
  expect(problems).toEqual([]);
});

test('"Co nowego" opens once per release for returning visitors, never on a first visit', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('planwat:tour', '1'); sessionStorage.setItem('seeded', '1'); } });
  const problems = await openGroup(page, { path: `${GROUP}?news=1` });
  const news = page.locator('#newsSheet');
  await expect(news).toBeVisible();
  await expect(page.locator('#newsSheet h3').first()).toHaveText('Nieobecności');
  for (let i = 0; i < 5; i++) await page.click('#newsNext');
  await expect(page.locator('#newsNext')).toHaveText('Gotowe');
  await page.click('#newsNext');
  await expect(news).toBeHidden();
  await page.reload();
  await page.waitForTimeout(2000);
  await expect(news).toBeHidden();
  expect(problems).toEqual([]);
});

test('"Co nowego" joins the releases somebody missed in one slideshow and skips what they have seen', async ({ page }) => {
  const titles = page.locator('#newsSheet h3'), dots = page.locator('#newsDots button');
  await page.addInitScript(() => {
    localStorage.setItem('planwat:tour', '1');
    if (location.search.includes('seen')) localStorage.setItem('planwat:news', '"2.2.0-2"');
  });
  await openGroup(page, { path: `${GROUP}?news=1` });
  await expect(page.locator('#newsSheet')).toBeVisible();
  const latest = ['Nieobecności', 'Plan sali'];
  await expect(titles).toHaveText([...latest, 'Zmiany w planie', 'Własne terminy egzaminów', 'Ustawienia na drugim urządzeniu', 'Plan bez internetu']);
  await expect(dots).toHaveCount(6);
  await expect(page.locator('#newsTrack > *').last()).toHaveAttribute('aria-label', 'Nowość 6 z 6');
  await openGroup(page, { path: `${GROUP}?news=1&seen` });
  await expect(page.locator('#newsSheet')).toBeVisible();
  await expect(titles).toHaveText(latest);
  await expect(dots).toHaveCount(2);
  await expect(page.locator('#newsTrack > *').last()).toHaveAttribute('aria-label', 'Nowość 2 z 2');
});

test('a first visit gets the tour instead of the news', async ({ page }) => {
  await openGroup(page, { path: `${GROUP}?tour=1&news=1` });
  await expect(page.locator('#tourSheet')).toBeVisible();
  await page.click('#tourSkip');
  await page.reload();
  await page.waitForTimeout(2000);
  await expect(page.locator('#newsSheet')).toBeHidden();
});

test('the tour stays closed for automated browsers unless asked', async ({ page }) => {
  await openGroup(page);
  await page.waitForTimeout(2000);
  await expect(page.locator('#tourSheet')).toBeHidden();
});

test('every finished class has its tick, on earlier days as well as today, and later ones do not', async ({ page }) => {
  await openGroup(page);
  const past = page.locator('.day.is-past .lesson');
  expect(await past.count()).toBeGreaterThan(0);
  expect(await page.locator('.day.is-past .lesson:not(.is-done)').count()).toBe(0);
  await expect(past.first().locator('.tick')).toBeVisible();
  const future = page.locator('.day:not(.is-past):not(.is-today) .lesson');
  if (await future.count()) await expect(future.first().locator('.tick')).toBeHidden();
  // an earlier week is all ticked too
  const before = await weekLabel(page).innerText();
  await page.keyboard.press('ArrowLeft');
  await expect(weekLabel(page)).not.toHaveText(before);
  const earlier = page.locator('.lesson');
  await expect(earlier.first()).toBeVisible();
  expect(await page.locator('.lesson:not(.is-done)').count()).toBe(0);
  await expect(earlier.first().locator('.tick')).toBeVisible();
});

test('the front page has no install link; installing is offered on the group page only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#installBtn')).toHaveCount(0);
  await page.goto(GROUP);
  await expect(page.locator('#installBtn')).toHaveCount(1);
});

test('"Gdzie odrobić?" lists only the type of the class that was clicked', async ({ page }) => {
  await openGroup(page);
  const subject = 'Podstawy grafiki inżynierskiej'; // has both a lecture and exercises in this plan
  for (const [type, other] of [['Ćwiczenia', 'Wykład']]) {
    await page.goto(GROUP);
    const row = page.locator(`#weekBody .lesson[data-subject="${subject}"]`).filter({ hasText: type }).first();
    await row.locator('.subj').click({ force: true });
    await expect(page.locator('#toolSheet')).toBeVisible();
    await expect(page.locator('#toolBody > p').first()).toContainText(`Spotkanie: ${type} nr`);
    await expect(page.locator('#cuType')).toHaveCount(0); // no "all types" switch while a meeting is chosen
    const rows = page.locator('#toolBody .rows li');
    await expect(page.locator('#toolBody [role="status"]')).toBeVisible();
    const texts = await rows.allInnerTexts();
    for (const t of texts) { expect(t).toContain(type); expect(t).not.toContain(other); }
    await page.keyboard.press('Escape');
  }
});
