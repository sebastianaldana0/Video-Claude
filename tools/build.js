// Builds ferrova.html: one self-contained file (kit + sound kit + style inline, three.js from the CDN).
const fs = require('fs'), path = require('path');
const R = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>FERROVA · RodaBase</title>
<meta name="claude:search" content="Animación 3D de 12 segundos para FERROVA: un sofá conserva su tapizado y cambia su base de madera agrietada por la base modular de acero RodaBase, con vista explosionada y detalle de la pata compartida con cuatro tornillos M6. Reproductor con play, barra de tiempo y sonido.">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js" } }</script>
<style>
html,body{margin:0;height:100%;background:#1a1a1c;color:#ece7dc;font:14px/1.4 "IBM Plex Mono",ui-monospace,monospace;overflow:hidden}
#wrap{position:absolute;inset:0 0 52px 0;display:grid;place-items:center}
canvas{display:block;background:#f3eee3;box-shadow:0 8px 40px rgba(0,0,0,.45)}
#bar{position:absolute;left:0;right:0;bottom:0;height:52px;display:flex;align-items:center;gap:12px;padding:0 14px;background:#111113}
button{background:#2a2b30;color:#ece7dc;border:0;border-radius:4px;height:34px;min-width:44px;padding:0 12px;font:inherit;cursor:pointer}
button:focus-visible,input:focus-visible{outline:2px solid #9fb0ff;outline-offset:2px}
input[type=range]{flex:1;accent-color:#9fb0ff}
#time{min-width:110px;text-align:right;font-variant-numeric:tabular-nums}
#msg{position:absolute;inset:0;display:grid;place-items:center;color:#a9a59c}
</style></head>
<body>
<div id="wrap"><canvas id="c" width="1920" height="1080"></canvas><div id="msg">Cargando…</div></div>
<div id="bar">
  <button id="play" aria-label="Reproducir">▶</button>
  <input id="scrub" type="range" min="0" max="12" step="0.001" value="0" aria-label="Tiempo">
  <span id="time">0,00 / 12,00 s</span>
  <button id="snd" aria-pressed="true">Sonido: sí</button>
  <button id="loop" aria-pressed="true">Bucle: sí</button>
</div>
<script>
${R('lib/sound.js')}
</script>
<script type="module">
import * as THREE from 'three';
window.THREE = THREE;
const kit = document.createElement('script'); kit.textContent = ${JSON.stringify(R('lib/stage.js') + '\n' + R('styles/ferrova-rodabase.js'))}; document.head.appendChild(kit);
const style = STYLES[STYLES.length - 1];
const canvas = document.getElementById('c');
const S = await K.run(canvas, style, { samples: style.render.samples });
const D = style.duration, LIVE = 3;
window.seek = (t) => S.seek(t); window.DURATION = D; window.style = style; window.S = S;
const $ = (id) => document.getElementById(id), scrub = $('scrub'), playB = $('play'), sndB = $('snd'), loopB = $('loop'), timeL = $('time');
document.getElementById('msg').remove();
const fit = () => { const w = innerWidth, h = innerHeight - 52, k = Math.min(w / 1920, h / 1080); canvas.style.width = 1920 * k + 'px'; canvas.style.height = 1080 * k + 'px'; };
addEventListener('resize', fit); fit();
let t = 0, playing = false, last = 0, sound = true, loop = true, stopSound = null, still = 0;
const fmt = (x) => x.toFixed(2).replace('.', ',');
const show = () => { scrub.value = t; timeL.textContent = fmt(t) + ' / ' + fmt(D) + ' s'; };
const stopS = () => { if (stopSound) { stopSound(); stopSound = null; } };
const startS = () => { stopS(); if (sound && playing) stopSound = SOUND.live((k) => style.sound(k), t, { voiceover: false }); };
const setPlay = (p) => { playing = p; playB.textContent = p ? '❚❚' : '▶'; playB.setAttribute('aria-label', p ? 'Pausa' : 'Reproducir'); last = performance.now(); if (p) startS(); else { stopS(); still = 1; } };
playB.onclick = () => { if (!playing && t >= D) t = 0; setPlay(!playing); };
scrub.oninput = () => { t = +scrub.value; stopS(); if (playing) startS(); still = 1; show(); S.seek(t, LIVE); };
sndB.onclick = () => { sound = !sound; sndB.textContent = 'Sonido: ' + (sound ? 'sí' : 'no'); sndB.setAttribute('aria-pressed', sound); if (sound) startS(); else stopS(); };
loopB.onclick = () => { loop = !loop; loopB.textContent = 'Bucle: ' + (loop ? 'sí' : 'no'); loopB.setAttribute('aria-pressed', loop); };
addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); playB.click(); } });
function frame(now) {
  if (playing) {
    t += (now - last) / 1000; last = now;
    if (t >= D) { if (loop) { t = 0; startS(); } else { t = D; setPlay(false); } }
    S.seek(t, LIVE); show();
  } else if (still) { still = 0; S.seek(t, 12); }
  requestAnimationFrame(frame);
}
S.seek(0, 12); show(); requestAnimationFrame(frame);
</script></body></html>`;
fs.writeFileSync(path.join(__dirname, '..', 'ferrova.html'), html);
console.log('ferrova.html', (html.length / 1024).toFixed(0), 'KB');
