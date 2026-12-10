// node tools/stills.js samples t1 t2 ... -> writes frames to scratch/stills/t_<t>.jpg
const { open, grab } = require('./harness');
const fs = require('fs');
(async () => {
  const [samples, ...ts] = process.argv.slice(2);
  const out = '/tmp/claude-0/s/532394524621/scratchpad/stills'; fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const { browser, page } = await open('file://' + __dirname + '/../ferrova.html'); await page.evaluate((n) => { window.S.samples = n; }, +samples);
  console.log('ready', (Date.now() - t0) / 1000, 's');
  console.log(await page.evaluate(() => { const g = document.querySelector('canvas').getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/a'; }));
  for (const t of ts) {
    const s = Date.now();
    const url = await grab(page, +t);
    fs.writeFileSync(`${out}/t_${t}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    console.log('t', t, (Date.now() - s) / 1000, 's');
  }
  await browser.close();
})();
