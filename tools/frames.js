// node tools/frames.js <samples> <worker> <workers> <outdir> : renders every frame i with i % workers == worker as PNG
const { open } = require('./harness');
const fs = require('fs'), path = require('path');
(async () => {
  const [samples, worker, workers, out] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
  fs.mkdirSync(out, { recursive: true });
  const { browser, page } = await open('file://' + path.join(__dirname, '..', 'ferrova.html'));
  await page.evaluate((n) => { window.S.samples = n; }, samples);
  const N = Math.round(await page.evaluate(() => window.DURATION) * 30);
  for (let i = worker; i < N; i += workers) {
    const f = path.join(out, `f${String(i).padStart(4, '0')}.png`);
    if (fs.existsSync(f)) continue;
    const s = Date.now();
    const url = await page.evaluate((t) => { window.seek(t); return document.getElementById('c').toDataURL('image/png'); }, i / 30);
    fs.writeFileSync(f + '.tmp', Buffer.from(url.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f);
    console.log('frame', i, ((Date.now() - s) / 1000).toFixed(1) + 's');
  }
  await browser.close();
})();
