const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
// Dashboard smoke test (Demo mode, no hardware or cloud needed).
//
//   cd LastBeacon_IoT_Platform
//   python3 -m http.server 8765 &
//   npm i --no-save playwright && npx playwright install chromium
//   node tests/dashboard.e2e.cjs
//
// Offline CDN: set LOCAL_CDN=/path/to/node_modules (with three@0.160.0 and
// @tweenjs/tween.js@23.1.1 installed) to serve those modules locally.
const NM = process.env.LOCAL_CDN;
const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE_URL || 'http://localhost:8765';
let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failures++; };

(async () => {
  fs.mkdirSync(path.join(ROOT, 'test-results'), { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  if (NM) await ctx.route(/unpkg\.com\/(three@0\.160\.0|@tweenjs\/tween\.js@23\.1\.1)\/(.*)/, (route) => {
    const m = route.request().url().match(/unpkg\.com\/(three@0\.160\.0|@tweenjs\/tween\.js@23\.1\.1)\/(.*)/);
    const pkg = m[1].startsWith('three') ? 'three' : '@tweenjs/tween.js';
    route.fulfill({ path: path.join(NM, pkg, m[2]), contentType: 'application/javascript' });
  });
  if (NM) await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ body: '', contentType: 'text/css' }));

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.location().url.endsWith('/dashboard/config.js')) errors.push(m.text()); });

  // 1. file:// shows instructions instead of failing silently
  await page.goto('file://' + ROOT + '/dashboard/index.html');
  await page.waitForTimeout(800);
  check(await page.isVisible('#file-protocol-warning'), 'file:// shows serve instructions');
  errors.length = 0;

  // 2. Unconfigured cloud: friendly status, host button routes to setup panel
  await page.goto(BASE + '/dashboard/');
  await page.waitForSelector('#cloud-status:has-text("not configured")');
  check(true, 'cloud status says not configured');
  await page.click('#host-mode-btn');
  check(await page.isVisible('#cloud-config'), 'HOST without cloud opens cloud setup panel');
  await page.click('#cancel-cloud-btn');
  await page.screenshot({ path: path.join(__dirname, '..', 'test-results', 'shot_setup.png') });

  // 3. Demo mode
  await page.click('#demo-mode-btn');
  await page.waitForSelector('#dashboard:not(.hidden)', { state: 'attached' }); await page.waitForSelector('#mission-panel', { state: 'visible' });
  await page.waitForTimeout(1500);
  const n = await page.evaluate(() => window.__beacon.teams.length);
  check(n === 8, `demo has 8 teams (got ${n})`);
  check((await page.textContent('#role-badge')) === 'DEMO', 'role badge shows DEMO');
  await page.click('#roadmap-btn');
  const road = await page.$$eval('#roadmap-grid .roadmap-item', els => els.map(e => e.textContent));
  check(road.length === 7 && road[2].includes('THE SIREN') && road[5].includes('EDEN'), `roadmap from missions.json: ${road.map(r=>r.split(/\s{2,}|(?=[A-Z][a-z])/)[0]).join(' | ')}`);
  await page.click('#close-roadmap');

  // 4. Serial token handling
  const notices = () => page.$$eval('.notice', els => els.map(e => e.textContent));
  await page.evaluate(() => window.__beacon.handleSerialToken('BEACON:SYNC:0000:VAJRA_VANGUARD:1:COMPLETED'));
  check((await notices()).some(t => t.includes('HOST_ID "0000"')), 'wrong HOST_ID gives a clear fix-it message');
  await page.evaluate(() => window.__beacon.handleSerialToken('BEACON:SYNC:DEMO:ALPHA_NODE:1:COMPLETED'));
  check((await notices()).some(t => t.includes('Unknown TEAM_KEY "ALPHA_NODE"')), 'unknown TEAM_KEY gives a clear fix-it message');
  const target = await page.evaluate(() => { const t = window.__beacon.teams.find(t => t.progress === 0) || window.__beacon.teams[0]; return { key: t.key, p: t.progress }; });
  await page.evaluate((k) => window.__beacon.handleSerialToken(`BEACON:SYNC:DEMO:${k}:6:COMPLETED`), target.key);
  const after = await page.evaluate((k) => window.__beacon.teams.find(t => t.key === k).progress, target.key);
  check(after === 6, `valid serial token advances ${target.key} to 6 (got ${after})`);
  await page.evaluate((k) => window.__beacon.handleSerialToken(`BEACON:SYNC:DEMO:${k}:77:COMPLETED`), target.key);
  const clamped = await page.evaluate((k) => window.__beacon.teams.find(t => t.key === k).progress, target.key);
  check(clamped === 6, `out-of-range mission number (77) is rejected, not clamped to 7 (got ${clamped})`);

  // 5. Double-key authorization (Mission 7)
  const k2 = await page.evaluate(() => { const t = window.__beacon.teams.find(t => t.progress < 6); return t && t.key; });
  if (k2) await page.evaluate((k) => window.__beacon.handleSerialToken(`BEACON:SYNC:DEMO:${k}:6:COMPLETED`), k2);
  const authKey = k2 || target.key;
  await page.evaluate((k) => { document.querySelector(`.team-info[data-team-id="${window.__beacon.teams.find(t=>t.key===k).id}"]`).click(); }, authKey);
  await page.waitForSelector('#briefing-modal:not(.hidden)');
  const settings = await page.textContent('#sketch-settings');
  check(settings.includes('HOST_ID  = "DEMO"') && settings.includes(`TEAM_KEY = "${authKey}"`), 'briefing shows exact sketch settings to copy');
  await page.screenshot({ path: path.join(__dirname, '..', 'test-results', 'shot_briefing.png') });
  check(await page.isVisible('#remote-auth-btn'), 'instructor sees AUTHORIZE FINAL BEACON at mission 7');
  await page.click('#remote-auth-btn');
  await page.waitForTimeout(3600);
  const fin = await page.evaluate((k) => { const t = window.__beacon.teams.find(t => t.key === k); return [t.progress, t.authorized]; }, authKey);
  check(fin[0] === 7 && fin[1] === true, `authorized team fires beacon -> 7/7 (got ${fin})`);
  await page.click('#close-modal');

  // 6. Instructor-only CSV export
  await page.click('#global-status .label');
  await page.waitForTimeout(400);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-data-btn')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  check(dl.suggestedFilename().endsWith('.csv') && csv.startsWith('created_at,session_id,team_key,team_name,mission_id'), `export is a real CSV (${dl.suggestedFilename()}, ${csv.split('\n').length - 1} rows)`);
  await page.click('#close-intel');

  // 7. Old admin backdoor is gone
  await page.keyboard.type('ADM');
  check(!(await page.evaluate(() => 'isAdmin' in window)), 'typing ADM no longer grants admin');

  await page.waitForTimeout(6000);
  await page.screenshot({ path: path.join(__dirname, '..', 'test-results', 'shot_demo.png') });
  check(errors.length === 0, `no page/console errors${errors.length ? ': ' + errors.join(' || ') : ''}`);
  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
})();
