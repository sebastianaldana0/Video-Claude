const { open } = require('./harness');
(async () => {
  const ts = process.argv.slice(2).map(Number);
  const { browser, page } = await open('file://' + __dirname + '/dev.html?samples=1');
  const res = await page.evaluate((ts) => ts.map((t) => { window.S.seek(t, 1); const d = window.S.debug, row = { t }; for (const [k, f] of Object.entries(d.anchors)) row[k] = d.proj(f(t)).map(Math.round).join(','); return row; }), ts);
  for (const r of res) console.log(JSON.stringify(r));
  await browser.close();
})();
