// Build the static publish folder (web/):
//   web/index.html  — tiny HTML shell + inline CSS + meta/OG tags
//   web/app.js      — minified Three.js bundle (no embedded images -> fast first paint)
//   web/sw.js       — offline app-shell service worker
//   web/assets/*    — optimized reference thumbnails + OG cover + icons (lazy-loaded)
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'web');
const siteUrl = (process.env.SITE_URL || 'https://fastfading.github.io/ra2-3d/').replace(/\/?$/, '/');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });

const res = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true, format: 'iife', minify: true, write: false, target: ['es2020'], legalComments: 'none',
});
const js = res.outputFiles[0].text;
fs.writeFileSync(path.join(out, 'app.js'), js);

let html = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
html = html.replaceAll('__SITE_URL__', siteUrl);
fs.writeFileSync(path.join(out, 'index.html'), html);

fs.copyFileSync(path.join(root, 'src/sw.js'), path.join(out, 'sw.js'));

const assetDir = path.join(root, 'assets-src');
for (const f of fs.readdirSync(assetDir)) {
  if (f.startsWith('.')) continue;
  fs.copyFileSync(path.join(assetDir, f), path.join(out, 'assets', f));
}

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
const assets = fs.readdirSync(path.join(out, 'assets'));
console.log('built web/: index.html ' + kb(html.length) + ', app.js ' + kb(js.length) + ', sw.js, ' + assets.length + ' assets (' + kb(assets.reduce((s, f) => s + fs.statSync(path.join(out, 'assets', f)).size, 0)) + ')');
