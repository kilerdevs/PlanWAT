// The social-card shooter behind build.py --og: one browser for every card, so a few hundred groups take
// seconds per hundred rather than one browser start each. Usage: node og-shoot.js <cards-dir> <site-dir>
// Shoots <cards-dir>/<GROUP>.html into <site-dir>/<GROUP>/og.png; a non-zero exit means stop and fall back.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('@playwright/test');

(async () => {
  const [cards, site] = process.argv.slice(2);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (const name of fs.readdirSync(cards).filter((n) => n.endsWith('.html')).sort()) {
      await page.goto(pathToFileURL(path.join(cards, name)).href);
      await page.waitForSelector('#shot-ready', { state: 'attached', timeout: 30_000 });
      const png = path.join(site, name.slice(0, -5), 'og.png');
      fs.mkdirSync(path.dirname(png), { recursive: true });
      await page.screenshot({ path: png });
    }
  } finally {
    await browser.close();
  }
})().catch((err) => { console.error(String(err && err.stack || err)); process.exit(1); });
