// Renders the four key frames with the STAGE kit (16 samples, one canvas, S.seek) and writes storyboard.html.
// node tools/storyboard.js [samples]
const { open, grab } = require('./harness');
const fs = require('fs'), path = require('path');

const BEATS = [
  { n: 1, a: '0,0', b: '2,5', t: 1.6, name: 'La base cede',
    text: ['FERROVA · RENOVACIÓN DE MOBILIARIO', 'CAMBIO DE BASE', '① TAPIZADO EN BUEN ESTADO', '② BASE DE MADERA AGRIETADA'],
    moves: 'Abre con el sofá completo en tres cuartos sobre su base de roble envejecido. La grieta del travesaño frontal se abre de golpe (1,0 s) y la base da un pequeño tirón. El cuerpo tapizado sube 160 mm, flota, y la base de madera sale arrastrada hacia la izquierda.',
    camera: 'Grúa lenta con teleobjetivo: baja desde el tres cuartos hasta la grieta (foco en ella, fondo desenfocado) y retrocede un poco para ver el cuerpo elevado.',
    sound: 'Crujido de madera que se acelera y chasquido seco con astillas en 1,0 s; soplo suave al elevar; arrastre grave de madera sobre el suelo.' },
  { n: 2, a: '2,5', b: '5,5', t: 5.0, name: 'Entra RodaBase y se abre',
    text: ['③ RODABASE · ACERO GRAFITO', 'RODABASE · 1800 × 688 MM', '3 MÓDULOS · 8 PATAS', '④ PATA COMPARTIDA', '⑤ PATA EXTERIOR'],
    moves: 'La base de acero entra desde la derecha bajo el sofá suspendido y asienta (3,3 s). El cuerpo sube fuera del encuadre. La base se abre: los tres módulos de 600 mm suben y se separan como marcos, con tablas y asientos ligeramente escalonados; las 8 patas se quedan abajo, apartadas, con sus tornillos colgando bajo cada placa.',
    camera: 'Retrocede y sube en un solo movimiento hasta ver los tres módulos y todos sus apoyos; profundidad de campo más amplia.',
    sound: 'Deslizamiento metálico y golpe de asiento; soplo al abrir; cuatro roces escalonados y tintineos cortos de acero al quedar cada grupo en su sitio; tic y pop en cada etiqueta.' },
  { n: 3, a: '5,5', b: '9,0', t: 8.75, name: 'Una placa, dos vigas',
    text: ['DETALLE · PATA COMPARTIDA', 'UNA PLACA, DOS VIGAS', '① VIGA · MÓDULO 1', '② VIGA · MÓDULO 2', '③ PLACA SOLDADA A LA PATA', '④ 4 × M6'],
    moves: 'Los módulos se juntan y bajan hasta flotar sobre las placas. La pata compartida entra con su placa como una sola pieza (se inclinan juntas y se enderezan al llegar). Los extremos de las dos vigas contiguas bajan a la vez sobre la misma placa de 200 mm (7,55 s). Cuatro tornillos M6 suben desde abajo, giran y quedan apretados uno tras otro, a 50 y 80 mm de cada extremo (8,0 – 8,6 s).',
    camera: 'Se acerca a la pata compartida delantera izquierda, a la altura de la placa, con foco muy corto en la unión; avanza despacio mientras entran los tornillos.',
    sound: 'Roce al entrar la pata y toque metálico; golpe de acero doble cuando asientan las vigas; por cada tornillo, carraca de rosca ascendente y clic de apriete con un brillo metálico.' },
  { n: 4, a: '9,0', b: '12,0', t: 11.5, name: 'Mismo sofá, base nueva',
    text: ['MISMO TAPIZADO', 'NUEVA BASE GRAFITO', '1800 MM', '688 MM'],
    moves: 'El mismo cuerpo tapizado desciende sobre la base ensamblada y se asienta con un leve rebote de los cojines (10,35 s). Se dibujan las cotas de anchura y profundidad. El último segundo queda quieto.',
    camera: 'Retrocede y sube hasta recuperar exactamente el encuadre inicial en tres cuartos (10,9 s) y se queda fija.',
    sound: 'Soplo largo de descenso; golpe mullido de tapicería con roce de tela; campanilla suave en el resultado y silencio con el ambiente de estudio.' },
];
const ASSUME = [
  'Configuración H60 del PDF: 1800 × 688 mm, tres módulos de 600 mm, 6 vigas, 9 tablas, 18 asientos inferiores y 8 patas (4 exteriores y 4 compartidas). Perfiles de 40 × 60 × 4 mm; patas de 40 × 40 × 120 mm; placa exterior 100 × 40 × 4 mm y compartida 200 × 40 × 4 mm; tornillos M6 a 50 y 80 mm de cada extremo de viga.',
  'Las tablas (600 mm) van entre las vigas en los extremos y el centro de cada módulo (a 20, 300 y 580 mm), como en la planta del PDF. La altura total de la base queda en 184 mm (pata 120 + placa 4 + viga 60).',
  'Los tornillos se modelan como M6 de cabeza hexagonal de 10 mm con arandela, 12 mm de caña. Las cabezas a ras de las vigas marcan los pares de M6 horizontales (agujeros a 12/28, 292/308 y 572/588 mm).',
  'El cuerpo tapizado no tiene medidas en el encargo: lo he supuesto con la misma huella que la base (1800 × 688 mm), brazos de 150 mm, asiento a 440 mm, brazos a 600 mm y respaldo a 800 mm del suelo, con tres cojines de asiento y tres de respaldo. Tela tejida color teja.',
  'La base de madera dañada se ha inventado: bastidor de roble teñido y envejecido de la misma huella, con seis patas torneadas y la grieta en el travesaño frontal, bajo el primer módulo.',
  'El cuerpo se eleva 160 mm en el primer tramo («ligeramente») y después sube fuera del encuadre mientras la base está abierta. Los brazos metálicos B688 del PDF no aparecen: el sofá conserva sus brazos tapizados.',
  'La capacidad de 400 kg y las roscas están pendientes de validar según el PDF, así que no se muestran en el vídeo.',
];

(async () => {
  const samples = +(process.argv[2] || 16);
  const { browser, page } = await open('file://' + __dirname + '/dev.html?samples=' + samples);
  const imgs = [];
  for (const b of BEATS) { const s = Date.now(); imgs.push(await grab(page, b.t, 'image/jpeg', 0.9)); console.log('beat', b.n, (Date.now() - s) / 1000, 's'); }
  await browser.close();
  const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const panel = (b, i) => `
    <article class="panel">
      <figure><img src="${imgs[i]}" alt="Fotograma clave del tramo ${b.n}: ${esc(b.name)}" width="1920" height="1080"><figcaption>${b.t.toFixed(2).replace('.', ',')} s</figcaption></figure>
      <div class="meta">
        <div class="head"><span class="num">${b.n}</span><h2>${esc(b.name)}</h2><span class="time">${b.a} – ${b.b} s</span></div>
        <dl>
          <dt>Texto en pantalla</dt><dd><ul class="words">${b.text.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></dd>
          <dt>Qué cambia</dt><dd>${esc(b.moves)}</dd>
          <dt>Cámara</dt><dd>${esc(b.camera)}</dd>
          <dt>Sonido</dt><dd>${esc(b.sound)}</dd>
        </dl>
      </div>
    </article>`;
  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>FERROVA · Storyboard RodaBase</title>
<meta name="claude:search" content="Storyboard visual de una animación 3D de 12 segundos para FERROVA: un sofá conserva su tapizado y cambia su base de madera agrietada por la base modular de acero RodaBase. Cuatro fotogramas renderizados con notas de texto, movimiento, cámara y sonido, y una lista de supuestos. Estilo vista explosionada, fondo marfil y etiquetas en azul tinta.">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
/* VOICE: a production storyboard from a furniture studio, calm and exact
   IDEA: the contact sheet pinned on the edit-room wall, frames in order with notes under each
   PICTURE: the four rendered key frames, large, in a 2 x 2 grid
   COLOUR and TYPE: the film's own ivory, graphite and ink blue; Space Grotesk titles, IBM Plex Mono notes
   LAYOUT: modest title, the grid, then the assumptions */
:root{color-scheme:light dark;--bg:light-dark(#f3eee3,#17181b);--card:light-dark(#fbf8f1,#202226);--ink:light-dark(#1d1f24,#ece7dc);--soft:light-dark(#5b5d63,#a9a59c);--blue:light-dark(#1b2f8c,#9fb0ff);--line:light-dark(#ddd5c5,#33363c)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "IBM Plex Mono",ui-monospace,monospace;overflow-x:clip}
.band{padding:clamp(28px,4vw,56px) max(5vw,16px);max-width:1480px;margin:0 auto}
header h1{font:700 clamp(32px,4.4vw,52px)/1.05 "Space Grotesk",system-ui,sans-serif;margin:6px 0 10px;text-wrap:balance}
header p{margin:0;color:var(--soft);max-width:70ch}
.brand{color:var(--blue);font-weight:600}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(18px,2.4vw,32px)}
.panel{background:var(--card);border:1px solid var(--line);border-radius:6px;overflow:hidden;display:flex;flex-direction:column}
figure{margin:0;position:relative;background:#e8e0d0}
figure img{display:block;width:100%;height:auto}
figcaption{position:absolute;right:10px;bottom:8px;font-size:13px;background:rgba(243,238,227,.9);color:#1d1f24;padding:1px 8px;border-radius:3px}
.meta{padding:16px 18px 20px}
.head{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.num{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--blue);color:light-dark(#fff,#17181b);font-weight:600;flex:none}
.head h2{font:700 24px/1.1 "Space Grotesk",system-ui,sans-serif;margin:0;flex:1}
.time{font-size:15px;color:var(--soft);white-space:nowrap}
dl{margin:0;display:grid;grid-template-columns:9.5em minmax(0,1fr);gap:8px 14px;font-size:14px}
dt{color:var(--soft)}dd{margin:0}
.words{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.words li{border:1px solid var(--line);border-radius:3px;padding:0 7px;color:var(--blue);font-weight:600;font-size:13px}
.assume h2{font:700 28px/1.1 "Space Grotesk",system-ui,sans-serif;margin:0 0 14px}
.assume ol{margin:0;padding-left:1.4em;max-width:100ch;display:grid;gap:8px;font-size:15px}
.note{margin-top:22px;color:var(--soft);font-size:14px;max-width:100ch}
@media(max-width:900px){.grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:520px){dl{grid-template-columns:minmax(0,1fr)}dt{margin-top:6px}}
</style></head>
<body>
<header class="band"><span class="brand">FERROVA · RodaBase</span>
<h1>Storyboard · cambio de base en 12 segundos</h1>
<p>Toma continua en estilo vista explosionada. Fotogramas renderizados con el kit STAGE a ${samples} muestras desde el mismo código de escena que usará la animación. 1920 × 1080, 30 fps, sin voz en off.</p></header>
<main class="band" style="padding-top:0"><div class="grid">${BEATS.map(panel).join('')}</div></main>
<section class="band assume"><h2>Datos supuestos</h2><ol>${ASSUME.map((a) => `<li>${esc(a)}</li>`).join('')}</ol>
<p class="note">Todo lo demás (medidas de la base, número de piezas, posición de tornillos, placa soldada a la pata) sale del PDF de RodaBase.</p></section>
</body></html>`;
  fs.writeFileSync(path.join(__dirname, '..', 'storyboard.html'), html);
  console.log('wrote storyboard.html', (html.length / 1024).toFixed(0), 'KB');
})();
