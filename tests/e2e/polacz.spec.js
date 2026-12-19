// End-to-end checks of /polacz/, the page that merges a few groups' plans into one timetable
// in the browser. The browser clock is frozen at Thursday 15 Oct 2026, 10:30, Europe/Warsaw.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const THURSDAY_1030 = new Date('2026-10-15T10:30:00+02:00');
// two groups of one term the build always publishes: they share some classes and clash in others
const PAIR = ['WCY26KY3S1', 'WCY26KY1S1'];

/* Open /polacz/ at a frozen time; collect uncaught errors and console errors. */
async function openPolacz(page, path = '/polacz/') {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto(path);
  return problems;
}

async function addGroup(page, code) {
  await page.fill('#groupInput', code);
  await page.click('#addGroup');
  await expect(page.locator(`.chip:has-text("${code}")`)).toBeVisible();
}

/* Walk the weeks until the merged marks show up: a lesson listing both groups, and a clash. */
async function scanWeeks(page) {
  let sawShared = false, sawClash = false;
  for (let i = 0; i < 30 && !(sawShared && sawClash); i++) {
    sawShared = sawShared || (await page.locator('.lesson').evaluateAll(
      (ls) => ls.some((l) => l.querySelectorAll('.src').length >= 2)));
    sawClash = sawClash || (await page.locator('.lesson.clash .tag').count()) > 0;
    if (sawShared && sawClash) return;
    const next = page.locator('#nextWeek');
    if (await next.isDisabled()) break;
    await next.click();
  }
  expect(sawShared, 'a lesson lists both groups').toBe(true);
  expect(sawClash, 'a clash is marked').toBe(true);
}

test('the merge page starts empty, merges two groups and exports the result', async ({ page }) => {
  const problems = await openPolacz(page);
  await expect(page.locator('h1')).toHaveText('Połącz plany');
  await expect(page.locator('#planSect')).toBeHidden();
  await expect(page.locator('#pickHint')).toContainText('2 do 4');

  await addGroup(page, PAIR[0]);
  await expect(page.locator('#planSect')).toBeVisible();  // one group is already a plan
  await expect(page.locator('#summary')).toContainText(/zaję/);
  await expect(page).toHaveURL(new RegExp('\\?g=' + PAIR[0] + '$'));

  await addGroup(page, PAIR[1]);
  await expect(page.locator('#summary')).toContainText(/wspóln/);
  await expect(page.locator('#summary')).toContainText(/kolizj/);
  await scanWeeks(page);

  // accessibility of the merged view, with a clash on screen
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // the week navigation moves between the merged weeks
  const label = await page.locator('#weekLabel').textContent();
  await page.locator('#nextWeek').click();
  expect(await page.locator('#weekLabel').textContent()).not.toBe(label);
  await page.locator('#prevWeek').click();
  await expect(page.locator('#weekLabel')).toHaveText(label);

  // the download is one calendar with both groups' lessons, shared ones once, UIDs unique
  await page.evaluate(() => {
    window.__copied = null;
    navigator.clipboard.writeText = function (/** @type {string} */ t) { window.__copied = t; return Promise.resolve(); };
  });
  await page.locator('#linkBtn').click();
  await expect(page.locator('#toast')).toContainText('Skopiowano link');
  expect(await page.evaluate(() => window.__copied))
    .toBe(await page.evaluate((g) => location.origin + '/polacz/?g=' + g, PAIR.join(',')));

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#dlBtn').click()]);
  expect(download.suggestedFilename()).toBe('planwat-polaczone.ics');
  const stream = await download.createReadStream();
  let text = '';
  for await (const chunk of stream) text += chunk;
  expect(text.startsWith('BEGIN:VCALENDAR')).toBe(true);
  expect(text.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  expect(text).toContain('WCY26KY3S1\\, WCY26KY1S1');  // X-WR-CALNAME escapes the comma
  expect(text).toContain('-PT15M');  // the merged plan carries the usual 15-minute reminder
  const uids = text.match(/^UID:.+$/gm) || [];
  expect(uids.length).toBeGreaterThan(10);
  expect(new Set(uids).size).toBe(uids.length);

  // the choice survives a reload, and a shared link opens straight into the merge
  await page.reload();
  await expect(page.locator('#planSect')).toBeVisible();
  await expect(page.locator('.chip')).toHaveCount(2);

  const page2 = await page.context().newPage();
  await openPolacz(page2, '/polacz/?g=' + PAIR.join(','));
  await expect(page2.locator('.chip')).toHaveCount(2);
  await expect(page2.locator('#planSect')).toBeVisible();

  expect(problems).toEqual([]);
});

test('a group page\'s "Połącz plany" opens the merge with that group added to the saved ones, and it can be removed', async ({ page }) => {
  await page.addInitScript((g) => { if (!localStorage.getItem('planwat:myplan')) localStorage.setItem('planwat:myplan', JSON.stringify([g])); }, PAIR[1]);
  await page.clock.setFixedTime(THURSDAY_1030);
  await page.goto('/' + PAIR[0] + '/');
  await page.click('#tt-plan');
  await page.click('#mergeLink');
  await expect(page).toHaveURL(/\/polacz\//);
  await expect(page.locator('.chip')).toHaveCount(2);
  await expect(page.locator(`.chip:has-text("${PAIR[0]}")`)).toBeVisible();
  await page.click(`button[aria-label="Usuń grupę ${PAIR[0]}"]`);
  await expect(page.locator('.chip')).toHaveCount(1);
  await expect(page).toHaveURL(new RegExp('\\?g=' + PAIR[1] + '$'));
});

test('a group of another term is skipped with a warning, and a bad code is refused', async ({ page }) => {
  const problems = await openPolacz(page);

  // a code that is not a group code never reaches the network
  await page.fill('#groupInput', 'to nie grupa!');
  await page.click('#addGroup');
  await expect(page.locator('.chip')).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('Niepoprawny kod');

  // the same group twice is refused too
  await addGroup(page, PAIR[0]);
  await addGroup(page, PAIR[0]);
  await expect(page.locator('.chip')).toHaveCount(1);
  await expect(page.locator('#toast')).toContainText('już jest wybrana');

  // a group the build does not publish fails loudly instead of silently
  await addGroup(page, 'NOPE26X1S1');
  await expect(page.locator('#status')).toContainText('NOPE26X1S1');
  await expect(page.locator('#planSect')).toBeVisible();  // the real group still renders

  // the 404 for the unknown group is the page doing its job; nothing else may go wrong
  expect(problems.filter((p) => !p.includes('404'))).toEqual([]);
});
