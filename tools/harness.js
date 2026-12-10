// shared: launch chromium with local routes for three.js and Google Fonts
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DEPS = '/tmp/claude-0/s/532394524621/scratchpad/deps';
async function open(url, { gpu = true } = {}) {
  const args = ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'];
  const browser = await chromium.launch({ args });
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  page.on('console', (m) => { const t = m.text(); if (!/GPU stall|Automatic fallback|GL Driver Message/.test(t)) console.log('[page]', t.slice(0, 400)); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.187.0/build/*', (r) => { const f = path.join(DEPS, 'node_modules/three/build', path.basename(new URL(r.request().url()).pathname)); r.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }); });
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: fs.readFileSync(path.join(DEPS, 'fonts.css'), 'utf8'), contentType: 'text/css', headers: { 'access-control-allow-origin': '*' } }));
  await page.route('https://fonts.gstatic.com/**', (r) => { const f = path.join(DEPS, 'gfonts', new URL(r.request().url()).pathname.slice(1).replace(/\//g, '_')); r.fulfill({ body: fs.readFileSync(f), contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }); });
  await page.goto(url);
  await page.waitForFunction(() => window.READY === true || typeof window.seek === 'function', null, { timeout: 600000 });
  return { browser, page };
}
async function grab(page, t, type = 'image/jpeg', q = 0.92) {
  return page.evaluate(([t, type, q]) => { window.seek(t); return document.querySelector('canvas').toDataURL(type, q); }, [t, type, q]);
}
module.exports = { open, grab };
