// End-to-end interaction + visual smoke test for the single-file RA2 3D archive.
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'web', 'index.html');
const shots = path.join(root, 'shots');
fs.mkdirSync(shots, { recursive: true });
const exe = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const R = (f) => path.join(shots, f);
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

let passed = 0; const failures = [];
const check = (cond, msg) => {
  if (cond) { passed++; console.log('  PASS', msg); }
  else { failures.push(msg); console.log('  FAIL', msg); }
};

const browser = await chromium.launch({
  executablePath: exe, headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--allow-file-access-from-files', '--enable-webgl', '--disable-gpu-sandbox'],
});
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const consoleErrors = []; const pageErrors = [];
page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !t.includes('DevTools')) consoleErrors.push(t); });
page.on('pageerror', (e) => pageErrors.push(String(e && e.stack || e)));
const stats = () => page.evaluate(() => window.__ra2.stats());

console.log('\n[1] Load single-file build');
await page.goto('file://' + dist, { waitUntil: 'load' });
await page.waitForFunction(() => window.__ra2 && window.__ra2.ready, { timeout: 30000 });
await page.waitForTimeout(1400);
let s = await stats();
check(s.ready === true, 'app reports ready');
check(s.mode === 'overview' && s.view === 'hero', 'starts in overview / hero');
check(await page.evaluate(() => document.querySelector('#curtain').classList.contains('gone')), 'loading curtain dismissed');
check(s.calls > 500 && s.triangles > 250000, 'scene renders real geometry (calls=' + s.calls + ', tris=' + s.triangles + ')');
check(await page.evaluate(() => { const c = document.querySelector('#stage'); return Math.abs(c.clientWidth - innerWidth) < 2 && Math.abs(c.clientHeight - innerHeight) < 2; }), 'canvas fills viewport');
await page.screenshot({ path: R('final_overview.png') });

console.log('\n[2] Tesla Coil mode + chain lightning');
await page.click('#mode-tabs button[data-mode="tesla"]');
await page.waitForTimeout(1500);
s = await stats();
check(s.mode === 'tesla', 'switched to tesla mode via tab');
check(dist2(s.camera.target, [-3.35, 2.62, -0.12]) < 0.35, 'camera tweened to tesla hero target');
check(await page.evaluate(() => document.querySelector('#fire-label').textContent.includes('磁暴')), 'fire button label updates');
await page.click('#fire-btn');
await page.waitForTimeout(920);
s = await stats();
check(s.teslaFiring === true, 'tesla firing timeline active');
check(s.teslaBolts > 0, 'lightning bolts alive during discharge (' + s.teslaBolts + ')');
check(await page.evaluate(() => document.querySelector('#fire-btn').classList.contains('busy')), 'fire button shows busy pulse');
await page.screenshot({ path: R('final_tesla_fire.png') });
await page.waitForTimeout(2300);

console.log('\n[3] Prism Tower mode + sky beam');
await page.click('#mode-tabs button[data-mode="prism"]');
await page.waitForTimeout(1500);
s = await stats();
check(s.mode === 'prism', 'switched to prism mode via tab');
check(dist2(s.camera.target, [1.45, 2.8, -0.1]) < 0.35, 'camera tweened to prism hero target');
await page.click('#fire-btn');
await page.waitForTimeout(1400);
s = await stats();
check(s.beamActive === true, 'prism charge -> beam timeline active');
await page.screenshot({ path: R('final_prism_fire.png') });
await page.waitForTimeout(1900);
s = await stats();
check(s.beamActive === false, 'prism beam finishes and resets');
await page.click('#view-chips .chip[data-view="detail"]');
await page.waitForTimeout(1400);
s = await stats();
check(s.view === 'detail', 'view chip switches to detail camera');
await page.screenshot({ path: R('final_prism_detail.png') });

console.log('\n[4] Reference modal (fresh online images)');
await page.click('#ref-btn');
await page.waitForTimeout(450);
check(await page.evaluate(() => !document.querySelector('#ref-modal').classList.contains('hidden')), 'reference modal opens');
const imgs = await page.evaluate(() => Array.from(document.querySelectorAll('#ref-grid img')).map((i) => ({ ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, alt: i.alt })));
check(imgs.length === 2, 'prism mode shows 2 fresh online reference images');
check(imgs.every((i) => i.ok), 'all reference images decoded');
await page.click('#ref-close');
await page.waitForTimeout(350);
check(await page.evaluate(() => document.querySelector('#ref-modal').classList.contains('hidden')), 'reference modal closes');

console.log('\n[5] Keyboard, auto-rotate, UI toggle, resize');
await page.click('#mode-tabs button[data-mode="overview"]');
await page.waitForTimeout(1450);
s = await stats(); const cam0 = s.camera.pos;
check(s.mode === 'overview', 'back to overview');
// overview reference modal embeds all 5 fresh online images
await page.click('#ref-btn');
await page.waitForTimeout(450);
const imgsAll = await page.evaluate(() => Array.from(document.querySelectorAll('#ref-grid img')).map((i) => i.complete && i.naturalWidth > 0));
check(imgsAll.length === 5 && imgsAll.every(Boolean), 'overview modal shows 5 fresh online reference images');
await page.screenshot({ path: R('final_refs.png') });
await page.click('#ref-close');
await page.waitForTimeout(350);
await page.click('#rotate-btn');
await page.waitForTimeout(900);
s = await stats();
check(s.autoRotate === true, 'auto-rotate toggles on');
check(dist2(s.camera.pos, cam0) > 0.05, 'camera orbits while auto-rotating');
await page.click('#rotate-btn');
check((await stats()).autoRotate === false, 'auto-rotate toggles off');
await page.keyboard.press('r'); await page.waitForTimeout(1300);
await page.keyboard.press('2'); await page.waitForTimeout(1350);
check((await stats()).mode === 'prism', 'keyboard 2 switches to prism');
await page.keyboard.press('0'); await page.waitForTimeout(1350);
check((await stats()).mode === 'overview', 'keyboard 0 returns to overview');
await page.evaluate(() => window.__ra2.toggleUI(false));
check(await page.evaluate(() => document.querySelector('#ui').classList.contains('hidden')), 'toggleUI hides HUD');
await page.evaluate(() => window.__ra2.toggleUI(true));
await page.setViewportSize({ width: 1280, height: 800 });
await page.waitForTimeout(500);
check(await page.evaluate(() => { const c = document.querySelector('#stage'); return Math.abs(c.clientWidth - 1280) < 2 && Math.abs(c.clientHeight - 800) < 2; }), 'resize keeps canvas in sync');
const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); }));
console.log('  measured rAF fps (headless):', fps);
check(fps >= 10, 'animation loop runs smoothly in headless (' + fps + ' fps)');

console.log('\n[6] Error logs');
check(pageErrors.length === 0, 'no page errors' + (pageErrors.length ? ': ' + pageErrors[0].slice(0, 200) : ''));
check(consoleErrors.length === 0, 'no console errors' + (consoleErrors.length ? ': ' + consoleErrors[0].slice(0, 200) : ''));
s = await stats();
check(s.errors.length === 0, 'runtime error list empty');

console.log('\n[7] Mobile layout (390 x 844 @2x)');
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
const mErr = []; mp.on('pageerror', (e) => mErr.push(String(e)));
await mp.goto('file://' + dist, { waitUntil: 'load' });
await mp.waitForFunction(() => window.__ra2 && window.__ra2.ready, { timeout: 30000 });
await mp.waitForTimeout(1500);
const layout = await mp.evaluate(() => {
  const r = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, vis: cs.display !== 'none' && cs.visibility !== 'hidden' }; };
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    fire: r('#fire-btn'), card: r('#info-card'), dock: r('#dock'), tabs: r('#mode-tabs'),
  };
});
check(layout.overflowX <= 1, 'no horizontal overflow on mobile');
check(layout.fire && layout.fire.vis && layout.fire.l >= 0 && layout.fire.r <= 390 && layout.fire.b <= 844, 'fire button fully on screen');
check(layout.card && layout.card.l >= 0 && layout.card.r <= 391, 'info card fits mobile width');
check(layout.dock && layout.dock.b <= 845 && layout.dock.l >= 0 && layout.dock.r <= 390, 'dock stays within mobile viewport');
check(mErr.length === 0, 'no mobile page errors');
await mp.screenshot({ path: R('final_mobile.png') });
await mctx.close();

await browser.close();
console.log('\n==========================================');
console.log(failures.length === 0 ? `ALL ${passed} CHECKS PASSED` : `${passed} passed, ${failures.length} FAILED:\n- ${failures.join('\n- ')}`);
process.exit(failures.length ? 1 : 0);
