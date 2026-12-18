import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2);
const out = args[0] || 'shot';
const opts = Object.fromEntries(args.slice(1).map((a) => {
  const i = a.indexOf('=');
  return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)];
}));
const exe = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  executablePath: exe, headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--allow-file-access-from-files', '--enable-webgl', '--disable-gpu-sandbox'],
});
const page = await browser.newPage({ viewport: { width: +(opts.w || 1600), height: +(opts.h || 1000) }, deviceScaleFactor: +(opts.dpr || 1) });
const logs = [];
page.on('console', (m) => { const t = m.text(); if (!t.includes('Feedback loop') && !t.includes('DevTools')) logs.push(m.type() + ': ' + t); });
page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 6).join('\n')));
const t0 = Date.now();
await page.goto('file://' + path.resolve('web/index.html') + (opts.hash || ''), { waitUntil: 'load' });
let ready = false;
try {
  await page.waitForFunction(() => window.__ra2 && window.__ra2.ready, { timeout: +(opts.timeout || 30000) });
  ready = true;
} catch (e) { logs.push('WAIT TIMEOUT'); }
await page.evaluate(() => { const c = document.querySelector('#curtain'); if (c) c.style.display = 'none'; });
if (ready) {
  if (opts.eval) {
    try { await page.evaluate((code) => { (0, eval)(code); }, opts.eval); } catch (e) { logs.push('EVAL ERR: ' + e.message); }
  }
  if (opts.wait) await page.waitForTimeout(+(opts.wait));
  await page.waitForTimeout(+(opts.settle || 180));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  fs.mkdirSync('shots', { recursive: true });
  await page.screenshot({ path: path.join('shots', out.endsWith('.png') ? out : out + '.png') });
  const info = await page.evaluate(() => window.__ra2 && window.__ra2.stats ? window.__ra2.stats() : null).catch(() => null);
  console.log('ready=' + ready, 'ms=' + (Date.now() - t0), JSON.stringify(info));
} else {
  console.log('NOT READY ms=' + (Date.now() - t0));
  await page.screenshot({ path: path.join('shots', 'not_ready.png') });
}
if (logs.length) console.log(logs.slice(0, 25).join('\n'));
await browser.close();
