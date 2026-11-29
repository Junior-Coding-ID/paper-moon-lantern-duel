// Functional smoke test: real gameplay (no ?shot) — start, countdown, walk, attack hits,
// block reduces damage, lantern shifts, input buffer exists. Run: node tools/smoke.mjs
import { chromium } from '/tmp/shots-pm/node_modules/playwright-core/index.mjs';
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const gameDir = join(here, '..', 'game');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = join(gameDir, url === '/' ? 'index.html' : url);
  if (!file.startsWith(gameDir) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const fails = [];
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) fails.push(name); };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => { console.log('pageerror:', e.message); fails.push('pageerror'); });
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  check('title state', (await page.evaluate(() => window.__game.state)) === 'title');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  check('countdown state', (await page.evaluate(() => window.__game.state)) === 'countdown');
  await page.waitForTimeout(3200);
  check('fight state', (await page.evaluate(() => window.__game.state)) === 'fight');
  // Walk P1 forward: x must increase.
  const x0 = await page.evaluate(() => window.__game.p1.x);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyD');
  const x1 = await page.evaluate(() => window.__game.p1.x);
  check('P1 walks forward', x1 > x0, `x ${x0} -> ${x1}`);
  // Teleport into range, P1 heavy (Bamboo Thrust) vs unblocked P2 → HP drops by 10.
  await page.evaluate(() => { const g = window.__game; g.p1.x = 600; g.p2.x = 720; g.p2.state = 'idle'; });
  const hp0 = await page.evaluate(() => window.__game.p2.hp);
  await page.keyboard.press('KeyG');
  await page.waitForTimeout(800);
  const hp1 = await page.evaluate(() => window.__game.p2.hp);
  check('Bamboo Thrust hits unblocked (-10)', hp1 === hp0 - 10, `hp ${hp0} -> ${hp1}`);
  // Blocked heavy: 25% of 10 = 3 (rounded) → HP drops by 3, meter +5.
  await page.evaluate(() => { const g = window.__game; g.p1.x = 600; g.p2.x = 720; g.p2.hp = 1000; g.p2.meter = 0; });
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(150);
  await page.keyboard.press('KeyG');
  await page.waitForTimeout(800);
  await page.keyboard.up('ArrowDown');
  const blocked = await page.evaluate(() => ({ hp: window.__game.p2.hp, meter: window.__game.p2.meter, callout: window.__game.callout?.text }));
  check('blocked heavy = -3, meter +5, GUARD! pill', blocked.hp === 997 && blocked.meter === 5 && blocked.callout === 'GUARD!', JSON.stringify(blocked));
  // Lantern shifts side within ~9s of fighting.
  const side0 = await page.evaluate(() => window.__game.lantern.side);
  await page.waitForTimeout(9000);
  const side1 = await page.evaluate(() => window.__game.lantern.side);
  check('lantern shifts side', side0 !== side1, `${side0} -> ${side1}`);
  // Input buffer: press attack during hitstun-free window still registers (buffer ttl 6f).
  const hasBuf = await page.evaluate(() => typeof window.__game.input.peekBuffered === 'function');
  check('input buffer API present', hasBuf);
  // KO flow: set P2 HP low, hit → roundEnd → next round.
  await page.evaluate(() => { const g = window.__game; g.p1.x = 600; g.p2.x = 720; g.p2.hp = 4; g.p2.state = 'idle'; });
  await page.keyboard.press('KeyG');
  await page.waitForTimeout(1200);
  const st = await page.evaluate(() => ({ state: window.__game.state, p1rounds: window.__game.p1.roundsWon }));
  check('KO ends round, P1 takes it', st.state === 'roundEnd' && st.p1rounds === 1, JSON.stringify(st));
  await page.close();
} finally {
  await browser.close();
  server.close();
}
console.log(fails.length === 0 ? 'SMOKE ALL PASS' : `SMOKE FAILURES: ${fails.join(', ')}`);
process.exit(fails.length === 0 ? 0 : 1);
