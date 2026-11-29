// Screenshot tool: serves game/ over HTTP and renders the 4 planned poses with
// headless Chromium (Playwright-core + the cached chromium-1255 build).
// Usage: node tools/shots.mjs
// Writes screenshots/01-cover.jpg … 04-winner.jpg (JPEG q85, 1280x720).
import { chromium } from '/tmp/shots-pm/node_modules/playwright-core/index.mjs';
import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const gameDir = join(root, 'game');
const shotsDir = join(root, 'screenshots');
mkdirSync(shotsDir, { recursive: true });

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = join(gameDir, url === '/' ? 'index.html' : url);
  if (!file.startsWith(gameDir) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
// Precise staging — every shot is posed with exact round / score / timer / HP / x:
//   cover : R2, 1–0, t=44, Ranting x=500 Bamboo Thrust vs Bulan x=715 block, sparks at impact
//   range : R1, 0–0, t=71, spawn 410/870, range guide ON, lantern right
//   light : R2, 1–0, t=38, Ranting x=330 LIGHT vs Bulan x=940 SHADOW
//   winner: R2, 2–0, t=12, Ranting HP 412 vs Bulan KO 0, match result
const shots = [
  ['cover', '01-cover.jpg'],
  ['range', '02-range-study.jpg'],
  ['light', '03-light-shadow.jpg'],
  ['winner', '04-winner.jpg'],
];
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
try {
  for (const [pose, file] of shots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', (m) => { if (m.type() === 'error') console.log(`[${pose}] console error:`, m.text()); });
    page.on('pageerror', (e) => console.log(`[${pose}] pageerror:`, e.message));
    await page.goto(`http://127.0.0.1:${port}/index.html?shot=${pose}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(shotsDir, file), type: 'jpeg', quality: 85 });
    const size = statSync(join(shotsDir, file)).size;
    console.log(`${file}: ${size} bytes (max 262144)`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log('done');
