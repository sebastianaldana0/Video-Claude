{
  // ---------------------------------------------------------------- content (FERROVA · RodaBase)
  // One unit = 100 mm. Origin on the floor at the centre of the sofa; +X to the right, +Z towards the front.
  // RodaBase H60 from the CAD sheets: 1800 x 688 mm, three 600 mm modules, profiles 40 x 60 x 4 mm, 8 fixed legs
  // 40 x 40 x 120 mm (4 outer, 4 shared), outer plate 100 x 40 x 4, shared plate 200 x 40 x 4, M6 bolts from below at
  // 50 and 80 mm from each beam end, 9 cross pieces (tablas) of 600 mm, 18 lower seats (L brackets, 46 mm up, 90 mm run).
  const T = {
    title: 0.0, crack: 1.0, lift: 1.3, liftEnd: 1.95, oldOut: 1.85, oldGone: 2.65,
    steelIn: 2.45, steelSeat: 3.3, explode: 3.6, labels2: 4.2,
    gather: 5.55, gatherEnd: 6.45, legIn: 6.35, legSeat: 7.05, beamsDown: 7.15, beamsSeat: 7.55,
    bolt0: 7.7, boltEvery: 0.2, boltRun: 0.32,
    bodyDown: 9.1, bodySeat: 10.35, result: 10.55, still: 11.0,
  };
  const boltSeat = (j) => T.bolt0 + j * T.boltEvery + T.boltRun;   // 8.02, 8.22, 8.42, 8.62
  const INK = '#1b2f8c', INK_DARK = '#131a3d', PAPER = '#f3eee3', HALO = 'rgba(243,238,227,0.92)';
  const FABRIC = '#8a4630', GRAPHITE = '#3a3c41';

  // RodaBase geometry in units
  const W = 18, D = 6.88, LEG_H = 1.2, PL = 0.04, BH = 0.6, BW = 0.4, Y0 = LEG_H + PL, YTOP = Y0 + BH;   // beams 1.24 .. 1.84
  const ZB = D / 2 - BW / 2;                     // beam centre line, 3.24
  const MOD = [-6, 0, 6];                        // module centres; joints at x = -3 and +3
  const TAB = [0.2, 3.0, 5.8];                   // cross pieces from each module's left end
  const SPREAD = 2.7, MOD_LIFT = 2.0;            // module spread and lift in the exploded view

  // ---------------------------------------------------------------- geometry helpers
  // UVs in world units (box projection by the dominant normal), so a fabric or wood texture keeps one scale everywhere
  function worldUV(g, tile = 1) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      let u, v;
      if (ax >= ay && ax >= az) { u = p.getZ(i) * Math.sign(n.getX(i)); v = p.getY(i); }
      else if (ay >= az) { u = p.getX(i); v = p.getZ(i) * Math.sign(n.getY(i)); }
      else { u = p.getX(i) * Math.sign(n.getZ(i)); v = p.getY(i); }
      uv.setXY(i, u / tile, v / tile);
    }
    return g;
  }
  // a cushion: a rounded box whose faces swell a little in the middle
  function pillow(w, h, d, r, b = [0.06, 0.12, 0.08]) {
    const g = K.roundedBox(w, h, d, r, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const fx = Math.max(0, 1 - (2 * x / w) ** 2), fy = Math.max(0, 1 - (2 * y / h) ** 2), fz = Math.max(0, 1 - (2 * z / d) ** 2);
      p.setXYZ(i, x + Math.sign(x) * b[0] * fy * fz * Math.abs(2 * x / w), y + Math.sign(y) * b[1] * fx * fz * Math.abs(2 * y / h), z + Math.sign(z) * b[2] * fx * fy * Math.abs(2 * z / d));
    }
    g.computeVertexNormals();
    return worldUV(g);
  }
  const box = (w, h, d, r = 0.02, seg = 3) => K.roundedBox(w, h, d, r, seg);

  // ---------------------------------------------------------------- the studio: ivory seamless, one big warm soft light
  function studio(S) {
    K.env(S, { top: '#f6f1e8', horizon: '#e2dccf', bottom: '#bdb5a6', intensity: 0.5, panels: [
      { pos: [-4, 18, 6], size: [30, 14], color: '#fff6ea', power: 5 },
      { pos: [-22, 6, 12], size: [4, 14], color: '#ffeccf', power: 5 },
      { pos: [0, 14, 15], size: [36, 1.2], color: '#ffffff', power: 12 },
      { pos: [22, 3, 12], size: [10, 12], color: '#070707', power: 1 },
      { pos: [14, -9, -14], size: [34, 16], color: '#080808', power: 1 },
      { pos: [-15, -2.5, 17], size: [40, 3.2], color: '#0c0c0c', power: 1 },
    ] });
    K.sun(S, { pos: [-10, 28, 16], target: [0, 1.5, 0], color: '#fff0dc', power: 2.7, size: 15, soft: 3.2, mapSize: 4096 });
    K.skyLight(S, { color: '#f2f0ff', power: 0.8, size: 15, mapSize: 2048, center: [0, 1, 0] });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#e8e0d0', roughness: 0.95, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.scene.add(floor);
    S.scene.fog = new THREE.Fog(PAPER, 55, 170);
  }

  // ---------------------------------------------------------------- finishes
  function finishes() {
    const P = THREE.MeshPhysicalMaterial, M = THREE.MeshStandardMaterial;
    const rng = K.rng('ferrova');
    // fabric: a plain weave in the bump (about 2.5 mm threads), a heathered colour with soft mottling
    const weave = K.canvasTex(256, 256, (ctx, w, h) => {
      const img = ctx.createImageData(w, h), r = K.rng(7), cell = 16, slub = [];
      for (let i = 0; i < 32; i++) slub.push(0.75 + r() * 0.5);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = Math.floor(x / cell), j = Math.floor(y / cell), fx = (x % cell) / cell, fy = (y % cell) / cell;
        const up = (i + j) % 2 === 0, v = up ? Math.sin(Math.PI * fx) * slub[i % 32] : Math.sin(Math.PI * fy) * slub[(j + 9) % 32];
        const g = Math.max(0, Math.min(255, 60 + v * 170 + (r() - 0.5) * 50)), o = (y * w + x) * 4;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = g; img.data[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, { data: true, repeat: [1.3, 1.3] });
    const heather = K.canvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = FABRIC; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const x = rng() * w, y = rng() * h, s = 20 + rng() * 90, g = ctx.createRadialGradient(x, y, 0, x, y, s); const c = rng() < 0.5 ? '255,226,200' : '60,22,10'; g.addColorStop(0, `rgba(${c},0.035)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); }
      for (let i = 0; i < 26000; i++) { const x = rng() * w, y = rng() * h, l = rng(); ctx.fillStyle = l < 0.5 ? 'rgba(70,26,12,0.22)' : 'rgba(236,180,140,0.16)'; ctx.fillRect(x, y, 1 + rng() * 2, 1); }
    }, { repeat: [1, 1] });
    // old wood: weathered stained oak, grain along U, grey wear, scratches
    const woodDraw = (ctx, w, h, data) => {
      const r = K.rng(data ? 31 : 11);
      ctx.fillStyle = data ? '#808080' : '#6b4c34'; ctx.fillRect(0, 0, w, h);
      for (let k = 0; k < 170; k++) {
        const y0 = r() * h, a = 0.08 + r() * 0.22, dark = r() < 0.6, amp = 2 + r() * 10, fr = 0.002 + r() * 0.01, ph = r() * 6;
        ctx.strokeStyle = data ? (dark ? `rgba(0,0,0,${a * 1.5})` : `rgba(255,255,255,${a})`) : dark ? `rgba(38,22,12,${a})` : `rgba(160,120,84,${a})`;
        ctx.lineWidth = 0.6 + r() * 2.6; ctx.beginPath();
        for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y0 + amp * Math.sin(x * fr + ph)); ctx.stroke();
      }
      if (!data) {
        for (let k = 0; k < 26; k++) { const x = r() * w, y = r() * h, s = 30 + r() * 140, g = ctx.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgba(150,140,124,0.28)'); g.addColorStop(1, 'rgba(150,140,124,0)'); ctx.fillStyle = g; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); }
        for (let k = 0; k < 10; k++) { const x = r() * w, y = h * (0.6 + r() * 0.4), s = 40 + r() * 120, g = ctx.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgba(30,18,10,0.3)'); g.addColorStop(1, 'rgba(30,18,10,0)'); ctx.fillStyle = g; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); }
      }
      for (let k = 0; k < 60; k++) { const x = r() * w, y = r() * h, l = 10 + r() * 60, a = r() * 0.6 - 0.3; ctx.strokeStyle = data ? 'rgba(0,0,0,0.5)' : 'rgba(205,180,150,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); ctx.stroke(); }
    };
    const woodMap = K.canvasTex(1024, 256, (c, w, h) => woodDraw(c, w, h, false), { repeat: [0.25, 1] });
    const woodBump = K.canvasTex(1024, 256, (c, w, h) => woodDraw(c, w, h, true), { data: true, repeat: [0.25, 1] });
    // powder coat: a very fine orange-peel in the bump
    const peel = K.canvasTex(256, 256, (ctx, w, h) => {
      const r = K.rng(5); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const x = r() * w, y = r() * h, s = 2 + r() * 5, g = ctx.createRadialGradient(x, y, 0, x, y, s); const c = r() < 0.5 ? '0,0,0' : '255,255,255'; g.addColorStop(0, `rgba(${c},0.18)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - s, y - s, 2 * s, 2 * s); }
    }, { data: true, repeat: [3, 3] });
    const bead = K.canvasTex(64, 256, (ctx, w, h) => { ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(w / 2, y, w * 0.45, 3, 0, 0, 7); ctx.fill(); } }, { data: true, repeat: [1, 6] });
    return {
      fabric: new P({ color: '#ffffff', map: heather, roughness: 0.92, metalness: 0, sheen: 1, sheenColor: new THREE.Color('#d9967a'), sheenRoughness: 0.5, bumpMap: weave, bumpScale: 3 }),
      wood: new M({ color: '#ffffff', map: woodMap, roughness: 0.78, metalness: 0, bumpMap: woodBump, bumpScale: 1.2 }),
      crack: null,
      steel: new P({ color: GRAPHITE, roughness: 0.5, metalness: 0.25, clearcoat: 0.35, clearcoatRoughness: 0.45, bumpMap: peel, bumpScale: 0.25 }),
      weld: new M({ color: '#2b2c30', roughness: 0.55, metalness: 0.5, bumpMap: bead, bumpScale: 2 }),
      zinc: new M({ color: '#cfd2d6', roughness: 0.24, metalness: 1 }),
      zincDark: new M({ color: '#8e9298', roughness: 0.35, metalness: 1 }),
      socket: new M({ color: '#1c1d20', roughness: 0.5, metalness: 0.6 }),
    };
  }

  // ---------------------------------------------------------------- the upholstered body (kept as it is)
  function sofaBody(fin) {
    const g = new THREE.Group(), add = (geo, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, fin.fabric); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const AW = 1.5, AH = 4.16, BACK = 1.5, PH = 1.6;                  // arm width, arm height (600 mm from the floor), back depth, platform
    add(pillow(W - 2 * AW + 0.1, PH, D - 0.02, 0.18, [0, 0.02, 0.05]), 0, PH / 2, 0);                         // upholstered platform
    for (const s of [-1, 1]) add(pillow(AW, AH, D, 0.45, [0.1, 0.1, 0.06]), s * (W / 2 - AW / 2), AH / 2, 0);  // arms
    add(pillow(W - 2 * AW + 0.1, 6.16, BACK, 0.45, [0, 0.08, 0.1]), 0, 3.08, -D / 2 + BACK / 2);            // back (800 mm)
    const cw = (W - 2 * AW) / 3 - 0.05, seatD = D - BACK - 0.05;
    for (let i = 0; i < 3; i++) {
      const x = -((W - 2 * AW) / 3) + i * ((W - 2 * AW) / 3);
      add(pillow(cw, 0.96, seatD, 0.38, [0.05, 0.16, 0.08]), x, PH + 0.48, D / 2 - seatD / 2);                // seat cushions (440 mm)
      add(pillow(cw, 3.1, 1.15, 0.5, [0.05, 0.08, 0.22]), x, PH + 0.96 + 1.5, -D / 2 + BACK + 0.5, -0.17);  // back cushions
    }
    return g;
  }

  // ---------------------------------------------------------------- the damaged wooden base
  function woodBase(fin) {
    const g = new THREE.Group(), m = (geo, x, y, z) => { const o = new THREE.Mesh(worldUV(geo, 4), fin.wood); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const RH = 0.9, RD = 0.35, yR = YTOP - RH / 2, legH = YTOP - RH;
    for (const s of [-1, 1]) m(box(W, RH, RD, 0.04, 3), 0, yR, s * (D / 2 - RD / 2));                          // front and back rails
    for (const s of [-1, 1]) m(box(RD, RH, D - 2 * RD, 0.04, 3), s * (W / 2 - RD / 2), yR, 0);               // side rails
    for (const x of [-3, 3]) m(box(0.3, 0.6, D - 2 * RD, 0.03, 2), x, YTOP - 0.3, 0);                          // stretchers
    const legGeo = new THREE.CylinderGeometry(0.21, 0.15, legH, 28);
    for (const x of [-8.45, 0, 8.45]) for (const s of [-1, 1]) m(legGeo.clone(), x, legH / 2, s * 2.95);
    // the crack: along the grain of the front rail, near the left module, with a split running down to the edge
    const crackTex = K.canvasTex(1024, 256, (ctx, w, h) => {
      const r = K.rng(77), pts = [];
      for (let x = 30; x <= w - 30; x += 14) pts.push([x, h * 0.42 + Math.sin(x * 0.011) * 18 + (r() - 0.5) * 12]);
      const width = (i) => { const u = i / (pts.length - 1); return 1 + 16 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 1.4); };
      const poly = (k, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((p, i) => ctx.lineTo(p[0], p[1] - width(i) * k)); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + 2, pts[i][1] + width(i) * k * 0.8); ctx.closePath(); ctx.fill(); };
      poly(1.6, 'rgba(196,168,128,0.55)');     // raised splinters, lighter raw wood
      poly(1.0, '#1a110a');                    // the open split
      ctx.strokeStyle = '#1a110a'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath();          // a branch down to the lower edge
      let x = pts[Math.floor(pts.length * 0.58)][0], y = pts[Math.floor(pts.length * 0.58)][1]; ctx.moveTo(x, y);
      while (y < h) { x += (r() - 0.35) * 18; y += 16; ctx.lineWidth = Math.max(2, ctx.lineWidth - 0.35); ctx.lineTo(x, y); }
      ctx.stroke();
    });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshStandardMaterial({ map: crackTex, transparent: true, roughness: 0.9, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    crack.position.set(-5.0, yR - 0.02, D / 2 + 0.004); g.add(crack);
    return { group: g, crack, crackAt: [-5.0, yR - 0.04, D / 2] };
  }

  // ---------------------------------------------------------------- RodaBase (steel, graphite powder coat)
  function rodaBase(fin) {
    const root = new THREE.Group(), parts = [];
    const modules = MOD.map((mx, m) => { const g = new THREE.Group(); g.position.set(mx, 0, 0); root.add(g); return g; });
    const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
    const pivot = (x, y, z, kind, info) => {     // module parts live in their module's group (local x), legs in the root
      const p = new THREE.Group(), lx = info.m == null ? x : x - MOD[info.m]; p.position.set(lx, y, z); (info.m == null ? root : modules[info.m]).add(p);
      const part = Object.assign({ node: p, home: [lx, y, z], kind }, info); parts.push(part); return part;
    };
    // 6 beams (vigas), 40 x 60 x 4, 600 mm, closed ends; flush M6 heads on the outer face where each cross piece is bolted
    const flushGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 20).rotateX(Math.PI / 2);
    MOD.forEach((mx, m) => [-1, 1].forEach((s) => {
      const p = pivot(mx, Y0 + BH / 2, s * ZB, 'viga', { m, s });
      p.node.add(mesh(box(5.99, BH, BW, 0.025, 3), fin.steel));
      for (const tx of TAB) for (const d of [-0.08, 0.08]) p.node.add(mesh(flushGeo, fin.zincDark, tx - 3 + d, 0, s * (BW / 2 + 0.004)));
    }));
    // 9 cross pieces (tablas), same profile, 600 mm between the beams
    MOD.forEach((mx, m) => TAB.forEach((tx, k) => { const p = pivot(mx - 3 + tx, Y0 + BH / 2, 0, 'tabla', { m, k }); p.node.add(mesh(box(BW, BH, 6.0, 0.025, 3), fin.steel)); }));
    // 18 lower seats (asientos): 4 mm L brackets, 46 mm up between beam and cross piece, 90 mm run under the cross piece
    MOD.forEach((mx, m) => TAB.forEach((tx) => [-1, 1].forEach((s) => {
      const p = pivot(mx - 3 + tx, 1.2, s * 3.02, 'asiento', { m, s });
      p.node.add(mesh(box(BW, 0.46, 0.04, 0.006, 2), fin.steel, 0, 0.23, 0), mesh(box(BW, 0.04, 0.9, 0.006, 2), fin.steel, 0, 0.02, -s * 0.43));
    })));
    // 8 fixed legs 40 x 40 x 120 with their plate welded on top: outer plate 100 mm (offset), shared plate 200 mm (centred)
    const legs = [];
    const boltGeo = { head: new THREE.CylinderGeometry(0.0577, 0.0577, 0.04, 6), shank: new THREE.CylinderGeometry(0.03, 0.03, 0.12, 16), washer: new THREE.CylinderGeometry(0.06, 0.06, 0.008, 24) };
    const bolt = () => { const b = new THREE.Group(); b.add(mesh(boltGeo.head, fin.zinc, 0, -0.028, 0), mesh(boltGeo.washer, fin.zinc, 0, -0.004, 0), mesh(boltGeo.shank, fin.zincDark, 0, 0.06, 0)); return b; };
    const legAt = (x, s, shared, side) => {
      const p = pivot(x, 0, s * ZB, 'leg', { s, shared, side, bolts: [] });
      const plateLen = shared ? 2.0 : 1.0, plateX = shared ? 0 : -side * 0.3;      // outer leg sits at the end, its plate runs inwards
      p.node.add(mesh(box(0.4, LEG_H, 0.4, 0.02, 2), fin.steel, 0, LEG_H / 2, 0));
      p.node.add(mesh(box(plateLen, PL, 0.4, 0.008, 2), fin.steel, plateX, LEG_H + PL / 2, 0));
      for (const [w, d, dx, dz] of [[0.47, 0.035, 0, 0.215], [0.47, 0.035, 0, -0.215], [0.035, 0.47, 0.215, 0], [0.035, 0.47, -0.215, 0]]) {
        const bd = mesh(box(w, 0.035, d, 0.016, 2), fin.weld, dx, LEG_H - 0.016, dz); p.node.add(bd);        // weld bead under the plate
      }
      const bx = shared ? [-0.8, -0.5, 0.5, 0.8] : [x0(side, 0.5), x0(side, 0.8)];   // 50 / 80 mm from the beam end(s)
      bx.forEach((bxv) => { const b = bolt(); b.position.set(bxv, LEG_H, 0); p.node.add(b); p.bolts.push(b); });
      legs.push(p); return p;
    };
    // bolt x (leg-local) for an outer leg: its centre is 200 mm in from the end of the base, bolts at 50 and 80 mm from that end
    function x0(side, fromEnd) { return -side * (fromEnd - 0.2); }
    for (const s of [-1, 1]) { legAt(-W / 2 + 0.2, s, false, -1); legAt(-3, s, true, 0); legAt(3, s, true, 0); legAt(W / 2 - 0.2, s, false, 1); }
    return { root, parts, legs, modules };
  }

  // ---------------------------------------------------------------- choreography helpers
  const open = (t, d = 0) => K.spring(t - T.explode - d, 1.5, 0.55);                // 0 -> 1 with a little overshoot
  const gathered = (t) => K.seg(t, T.gather, T.gatherEnd, K.ease.inOut);
  const bodyLift = K.track([[0, 0], [T.lift, 0], [T.liftEnd, 1.6, K.ease.inOut], [T.explode, 1.6], [T.explode + 1.0, 9.5, K.ease.inOut], [T.bodyDown, 9.5], [T.bodySeat, 0, K.ease.inOut]]);

  // ---------------------------------------------------------------- callouts (drawn in the overlay so they stay sharp)
  function calloutLayer(S) {
    const { camera, W: SW, H: SH } = S, v = new THREE.Vector3(), R = 30;
    const proj = (p) => { v.set(p[0], p[1], p[2]).project(camera); return [(v.x * 0.5 + 0.5) * SW, (0.5 - v.y * 0.5) * SH]; };
    const halo = (ctx, fn) => { ctx.save(); ctx.strokeStyle = HALO; ctx.lineJoin = 'round'; fn(true); ctx.restore(); fn(false); };
    // c: { t0, t1, num, name, anchor: () => [x,y,z], at: [x, y] or (t) => [x, y], side, size }
    const draw = (ctx, t, c) => {
      const u = t - c.t0; if (u <= 0 || t > c.t1 + 0.3) return;
      const fade = 1 - K.seg(t, c.t1, c.t1 + 0.3);
      ctx.save(); ctx.globalAlpha = fade; ctx.textBaseline = 'middle'; ctx.lineCap = 'round';
      const [ax, ay] = proj(c.anchor(t)), [bx, by] = typeof c.at === 'function' ? c.at(t) : c.at, side = c.side || 1;
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, k = K.seg(u, 0.04, 0.3, K.ease.out), l = Math.max(0, d - R) * k;
      halo(ctx, (h) => { ctx.lineWidth = h ? 9 : 3; if (!h) ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + dx / d * l, ay + dy / d * l); ctx.stroke(); });
      const dot = K.ease.outBack(K.seg(u, 0, 0.16));
      ctx.fillStyle = '#f3eee3'; ctx.beginPath(); ctx.arc(ax, ay, 10 * dot, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ax, ay, 6.5 * dot, 0, 7); ctx.fill();
      const b = K.ease.outBack(K.seg(u, 0.22, 0.42));
      if (b > 0) {
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(bx, by, R * b, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = `600 ${Math.round(36 * b)}px "IBM Plex Mono"`; ctx.textAlign = 'center'; ctx.fillText(String(c.num), bx, by + 2);
      }
      const w = K.seg(u, 0.3, 0.6, K.ease.out);
      if (w > 0) {
        const size = c.size || 54; ctx.font = `600 ${size}px "IBM Plex Mono"`; ctx.letterSpacing = '1px'; ctx.textAlign = side > 0 ? 'left' : 'right';
        const tw = ctx.measureText(c.name).width, tx = bx + side * (R + 16);
        ctx.save(); ctx.beginPath(); if (side > 0) ctx.rect(tx - 8, by - 60, (tw + 24) * w, 120); else ctx.rect(tx + 8 - (tw + 24) * w, by - 60, (tw + 24) * w, 120); ctx.clip();
        halo(ctx, (h) => { if (h) { ctx.lineWidth = 12; ctx.strokeText(c.name, tx, by + 3); } else { ctx.fillStyle = INK_DARK; ctx.fillText(c.name, tx, by + 3); } });
        ctx.restore(); ctx.letterSpacing = '0px';
      }
      ctx.restore();
    };
    // a dimension line between two world points, drawn on with a wipe
    const dim = (ctx, t, t0, a, b, text, off = [0, 0]) => {
      const u = K.seg(t, t0, t0 + 0.5, K.ease.out); if (u <= 0) return;
      const A = proj(a), B = proj(b), M = [K.lerp(A[0], B[0], u), K.lerp(A[1], B[1], u)], ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const tick = (P) => { ctx.beginPath(); ctx.moveTo(P[0] - 12 * Math.sin(ang), P[1] + 12 * Math.cos(ang)); ctx.lineTo(P[0] + 12 * Math.sin(ang), P[1] - 12 * Math.cos(ang)); ctx.stroke(); };
      ctx.save(); ctx.lineCap = 'round';
      halo(ctx, (h) => { ctx.lineWidth = h ? 8 : 2.5; if (!h) ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(M[0], M[1]); ctx.stroke(); tick(A); if (u > 0.98) tick(B); });
      const tw = K.seg(t, t0 + 0.35, t0 + 0.6);
      if (tw > 0) {
        ctx.globalAlpha = tw; ctx.font = '600 44px "IBM Plex Mono"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const cx = (A[0] + B[0]) / 2 + off[0], cy = (A[1] + B[1]) / 2 + off[1];
        halo(ctx, (h) => { if (h) { ctx.lineWidth = 12; ctx.strokeText(text, cx, cy); } else { ctx.fillStyle = INK_DARK; ctx.fillText(text, cx, cy); } });
      }
      ctx.restore();
    };
    return { draw, dim, proj };
  }

  registerStyle({
    id: 'ferrova-rodabase',
    name: 'Exploded View · FERROVA RodaBase',
    family: 'Diagrams with depth',
    look: 'An editorial furniture shot: a sofa over an ivory seamless floor; its body lifts, the old wooden base is taken away and a graphite steel base comes apart and back together with numbered ink-blue callouts.',
    motion: 'The upholstered body floats up, the damaged base slides out, the steel base slides in and explodes into modules and parts that overshoot and settle with a slight tilt; then it assembles at one shared leg and the body comes back down.',
    light: 'One very large warm soft top light and sky light for contact shading; dark cards for the edges of the metal.',
    materials: 'Rust woven fabric with sheen and a visible weave, weathered stained oak, graphite powder-coated steel, zinc-plated M6 bolts.',
    camera: 'A long lens on a slow crane: three-quarter view, down to the crack, back as the base opens, in to the shared leg, back to the opening frame. One continuous move.',
    post: 'Depth of field and motion blur from the lens, neutral colour, almost no bloom, a light vignette; labels drawn on top.',
    explains: 'How FERROVA keeps a good upholstered sofa and replaces its broken wooden base with the RodaBase steel base.',
    topic: 'FERROVA · RodaBase base replacement',
    duration: 12,
    fonts: ['600 54px "IBM Plex Mono"', '500 34px "IBM Plex Mono"', '700 84px "Space Grotesk"'],
    render: { samples: 32, shutter: 0.5, tone: 'neutral', exposure: 1.02, bloom: 0.1, bloomThreshold: 1.25, vignette: 0.18, grain: 0.012, fov: 30, near: 0.2, far: 260, background: PAPER },

    build(S) {
      const { THREE, K, scene, camera } = S;
      studio(S);
      const fin = finishes();
      const body = sofaBody(fin); scene.add(body);
      const old = woodBase(fin); scene.add(old.group);
      const rb = rodaBase(fin); scene.add(rb.root);
      const L = calloutLayer(S);
      const focusLeg = rb.legs.find((p) => p.shared && p.home[0] < 0 && p.s > 0);      // front, left joint (x = -3)
      const beamL = rb.parts.find((p) => p.kind === 'viga' && p.m === 0 && p.s > 0), beamR = rb.parts.find((p) => p.kind === 'viga' && p.m === 1 && p.s > 0);
      const wp = (node, x, y, z) => { node.updateWorldMatrix(true, false); return new THREE.Vector3(x, y, z).applyMatrix4(node.matrixWorld).toArray(); };

      // ---- pose everything for time t
      function pose(t) {
        // body: lift a little, rise out of the way while the base is open, come back down and settle into the cushions
        let by = bodyLift(t);
        by -= 0.035 * Math.exp(-14 * Math.max(0, t - T.crack)) * (t > T.crack ? 1 : 0);                       // the jolt when the wood gives
        const land = t - T.bodySeat; if (land > 0) by += -0.045 * Math.exp(-5 * land) * Math.sin(land * 16);   // cushions settle
        body.position.y = YTOP + by; body.rotation.z = 0.006 * Math.sin(Math.PI * K.seg(t, T.lift, T.liftEnd + 0.4));

        // old base: cracks, then is drawn out to the left
        const go = K.seg(t, T.oldOut, T.oldGone, K.ease.in);
        old.group.position.x = -27 * go; old.group.position.y = (t > T.crack ? -0.02 * Math.exp(-10 * (t - T.crack)) * Math.cos((t - T.crack) * 40) : 0);
        old.group.rotation.z = 0.012 * Math.sin(Math.PI * go); old.group.visible = go < 1;
        const c = K.seg(t, T.crack - 0.3, T.crack - 0.02, K.ease.in) * 0.45 + K.seg(t, T.crack, T.crack + 0.12, K.ease.outBack) * 0.55;
        old.crack.scale.set(0.55 + 0.45 * c, 0.25 + 0.75 * c, 1); old.crack.material.opacity = K.clamp(0.25 + c);

        // steel base: slides in from the right, then opens up and comes back together
        const inK = K.seg(t, T.steelIn, T.steelSeat, (u) => K.ease.outBack(u, 0.8));
        rb.root.position.x = 27 * (1 - inK); rb.root.visible = t > T.steelIn - 0.05;
        const g = gathered(t);
        for (const p of rb.parts) {
          const [hx, hy, hz] = p.home;
          let x = hx, y = hy, z = hz, rx = 0, ry = 0, rz = 0;
          const tiltR = K.rng(p.kind + hx.toFixed(2) + hz.toFixed(2));
          const tilt = [tiltR.range(-1, 1), tiltR.range(-1, 1), tiltR.range(-1, 1)], ph = tiltR() * 6;
          if (p.kind === 'leg') {
            const o = open(t, 0), back = K.ease.outBack(K.seg(t, T.legIn, T.legSeat), 1.4);
            const out = o * (1 - back);                                                    // 1 = fully out, 0 = home
            const dx = p.shared ? Math.sign(hx) * SPREAD / 2 : p.side * SPREAD, dz = p.s * (p.shared ? 1.3 : 0.7);
            x += dx * out; z += dz * out;
            // the leg and its welded plate travel as one: they lean together into the move and straighten as they seat
            const lean = Math.sin(Math.PI * K.seg(t, T.legIn, T.legSeat)) * 0.09 + Math.sin(Math.PI * K.seg(t, T.explode, T.explode + 0.8)) * 0.06;
            rx = -p.s * lean * (p.shared ? 1 : 0.7); rz = p.shared ? 0 : -p.side * lean * 0.4;
            ry = 0.05 * tilt[1] * out;
            // the bolts hang under the plate while apart; each rises and screws home in turn
            p.bolts.forEach((b, j) => {
              const hang = -0.55 * K.clamp(open(t, 0.05)), r0 = T.bolt0 + j * T.boltEvery, u = K.seg(t, r0, r0 + T.boltRun);
              const e = u < 0.6 ? K.ease.out(u / 0.6) * 0.9 : 0.9 + 0.1 * K.ease.inOut((u - 0.6) / 0.4);
              b.position.y = LEG_H + hang * (1 - e); b.rotation.y = -(1 - e) * Math.PI * 8;
            });
          } else {
            // inside its module the frame opens a little in layers: cross pieces above the beams, seats between
            const o2 = open(t, 0.35) * (1 - g), layer = { viga: 0, asiento: 0.3, tabla: 0.62 }[p.kind];
            y += layer * o2;
          }
          p.node.position.set(x, y, z); p.node.rotation.set(rx, ry, rz);
        }
        // the three modules lift and spread as frames, hover over their legs, then land together on the plates
        rb.modules.forEach((mg, m) => {
          const o = open(t, 0.1 + 0.06 * m), tr = K.rng('module' + m), tilt = [tr.range(-1, 1), tr.range(-1, 1), tr.range(-1, 1)];
          let dy = K.lerp(MOD_LIFT * o, 0.42, g) * (1 - K.seg(t, T.beamsDown, T.beamsSeat, K.ease.in));
          const f = K.clamp(o) * (1 - g);
          dy += 0.035 * f * Math.sin(t * 1.3 + m * 1.7);
          mg.position.set(MOD[m] + (m - 1) * SPREAD * K.clamp(open(t, 0.2)) * (1 - g), dy, 0);
          mg.rotation.set(0.03 * tilt[0] * o * (1 - g), 0.02 * tilt[1] * o * (1 - g), 0.025 * tilt[2] * o * (1 - g));
        });
      }

      // ---- the camera: one continuous move
      const cam = {
        pos: K.path([
          [0, [-15.5, 8.2, 22.0]], [0.35, [-15.2, 7.6, 21.2]], [1.15, [-9.2, 2.6, 10.6]], [1.7, [-12.0, 4.6, 15.6]], [2.5, [-13.4, 5.6, 18.0]],
          [3.4, [-15.6, 8.6, 22.5]], [4.6, [-16.6, 10.6, 24.6]], [5.5, [-16.0, 10.2, 23.8]],
          [6.5, [-5.6, 1.2, 9.8]], [7.5, [-4.35, 0.62, 8.0]], [8.9, [-4.05, 0.66, 7.25]],
          [9.6, [-6.6, 2.4, 10.4]], [10.9, [-15.5, 8.2, 22.0]], [12, [-15.5, 8.2, 22.0]],
        ]),
        aim: K.path([
          [0, [0.4, 3.1, 0]], [0.35, [0.2, 3.0, 0]], [1.15, [-5.0, 1.75, 3.2]], [1.7, [-3.2, 2.8, 1.8]], [2.5, [-1.2, 3.2, 0.8]],
          [3.4, [0.6, 3.6, 0]], [4.6, [-1.6, 1.7, 0.8]], [5.5, [-1.8, 1.6, 0.8]],
          [6.5, [-3.0, 1.55, 3.0]], [7.5, [-3.0, 1.66, 3.24]], [8.9, [-3.0, 1.6, 3.24]],
          [9.6, [-2.4, 2.0, 2.0]], [10.9, [0.4, 3.1, 0]], [12, [0.4, 3.1, 0]],
        ]),
        focus: K.path([
          [0, [-4.5, 2.8, 3.4]], [1.15, [-5.0, 1.5, 3.44]], [2.5, [-3.0, 2.6, 2.0]], [3.4, [-1.0, 2.0, 2.0]], [4.6, [-1.0, 2.2, 2.5]], [5.5, [-2.0, 2.0, 3.0]],
          [6.5, [-3.0, 1.3, 3.4]], [8.9, [-3.0, 1.22, 3.4]], [9.6, [-3.0, 1.6, 3.4]], [10.9, [-3.0, 2.6, 3.0]], [12, [-3.0, 2.6, 3.0]],
        ]),
        lens: K.track([[0, 0.1], [0.35, 0.1], [1.15, 0.05], [2.5, 0.09], [4.6, 0.14], [5.5, 0.12], [6.5, 0.028], [8.9, 0.02], [9.6, 0.05], [10.9, 0.1]]),
      };

      // ---- the words (all Spanish, short)
      const anchors = {
        body: () => wp(body, -1.2, 1.0, D / 2 + 0.02),
        crack: () => wp(old.group, -4.6, 1.33, D / 2),
        steel: () => wp(rb.root, 5.2, YTOP, D / 2),
        sharedLeg: () => wp(focusLeg.node, 0, 0.6, 0.2),
        outerLeg: () => wp(rb.legs.find((p) => !p.shared && p.side < 0 && p.s > 0).node, 0, 0.6, 0.2),
        beamL: () => wp(beamL.node, 1.7, 0.12, 0.2), beamR: () => wp(beamR.node, -1.7, 0.12, 0.2),
        plate: () => wp(focusLeg.node, -0.62, LEG_H + 0.02, 0.2),
        bolts: () => wp(focusLeg.node, 0.65, LEG_H - 0.05, 0),
      };
      const calls = [
        { t0: 0.4, t1: 2.2, num: 1, name: 'TAPIZADO EN BUEN ESTADO', anchor: anchors.body, at: [1130, 300], side: 1, size: 50 },
        { t0: 1.02, t1: 2.2, num: 2, name: 'BASE DE MADERA AGRIETADA', anchor: anchors.crack, at: [1060, 930], side: 1, size: 50 },
        { t0: 3.05, t1: 4.45, num: 3, name: 'RODABASE · ACERO GRAFITO', anchor: anchors.steel, at: [1010, 950], side: 1, size: 50 },
        { t0: T.labels2, t1: 5.35, num: 4, name: 'PATA COMPARTIDA', anchor: anchors.sharedLeg, at: [1190, 870], side: 1, size: 48 },
        { t0: T.labels2 + 0.22, t1: 5.35, num: 5, name: 'PATA EXTERIOR', anchor: anchors.outerLeg, at: [130, 990], side: 1, size: 48 },
        { t0: 7.35, t1: 9.0, num: 1, name: 'VIGA · MÓDULO 1', anchor: anchors.beamL, at: [150, 300], side: 1, size: 50 },
        { t0: 7.5, t1: 9.0, num: 2, name: 'VIGA · MÓDULO 2', anchor: anchors.beamR, at: [1230, 300], side: 1, size: 50 },
        { t0: 7.0, t1: 9.0, num: 3, name: 'PLACA SOLDADA A LA PATA', anchor: anchors.plate, at: [180, 960], side: 1, size: 50 },
        { t0: 8.05, t1: 9.0, num: 4, name: '4 × M6', anchor: anchors.bolts, at: [1500, 960], side: 1, size: 56 },
      ];
      const heading = (ctx, t) => {
        const blocks = [
          { t0: 0, t1: 1.05, eyebrow: 'FERROVA · RENOVACIÓN DE MOBILIARIO', title: 'CAMBIO DE BASE' },
          { t0: 4.15, t1: 5.4, eyebrow: 'RODABASE · 1800 × 688 MM', title: '3 MÓDULOS · 8 PATAS' },
          { t0: 6.7, t1: 9.0, eyebrow: 'DETALLE · PATA COMPARTIDA', title: 'UNA PLACA, DOS VIGAS' },
        ];
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
        for (const b of blocks) {
          const a = (b.t0 === 0 ? 1 : K.seg(t, b.t0, b.t0 + 0.3, K.ease.out)) * (1 - K.seg(t, b.t1, b.t1 + 0.3));
          if (a <= 0) continue;
          ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.font = '500 34px "IBM Plex Mono"'; ctx.letterSpacing = '5px'; ctx.fillText(b.eyebrow, 96, 112);
          ctx.fillStyle = INK_DARK; ctx.font = '700 84px "Space Grotesk"'; ctx.letterSpacing = '0px'; ctx.fillText(b.title, 92, 200);
        }
        const r = K.seg(t, T.result, T.result + 0.4, K.ease.out);
        if (r > 0) {
          ctx.globalAlpha = r; ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = '500 34px "IBM Plex Mono"'; ctx.letterSpacing = '5px'; ctx.fillText('MISMO TAPIZADO', 1920 - 96, 112);
          ctx.fillStyle = INK_DARK; ctx.font = '700 84px "Space Grotesk"'; ctx.letterSpacing = '0px'; ctx.fillText('NUEVA BASE GRAFITO', 1920 - 92, 200);
        }
        ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
      };

      S.debug = { anchors, proj: L.proj };    // for the render tools: where each callout's anchor lands in the frame
      return {
        update(t) {
          pose(t);
          K.look(camera, cam.pos(t), cam.aim(t)); K.focus(camera, cam.focus(t), cam.lens(t));
        },
        overlay(ctx, t) {
          camera.updateMatrixWorld();
          for (const c of calls) L.draw(ctx, t, c);
          if (t > T.result) {
            L.dim(ctx, t, T.result + 0.1, [-W / 2, 0.02, D / 2 + 0.9], [W / 2, 0.02, D / 2 + 0.9], '1800 MM', [0, 44]);
            L.dim(ctx, t, T.result + 0.3, [-W / 2 - 0.9, 0.02, D / 2], [-W / 2 - 0.9, 0.02, -D / 2], '688 MM', [-90, 10]);
          }
          heading(ctx, t);
        },
      };
    },

    sound(k) {
      // wood: a creak is a train of tiny stick-slip pulses through a woody resonance, then the split
      const creak = (t0, d, f0, f1, g) => { const r = K.rng('creak' + t0); let x = 0; while (x < d) { const u = x / d, rate = K.lerp(f0, f1, u); k.noise(t0 + x, { dur: 0.014, filter: 'bandpass', f: 520 + r() * 380, q: 7, gain: g * (0.5 + 0.5 * Math.sin(Math.PI * u)) * (0.7 + r() * 0.5), pan: -0.35 }); k.tone(t0 + x, { f: 150 + r() * 60, dur: 0.02, gain: g * 0.25, pan: -0.35 }); x += 1 / rate * (0.8 + r() * 0.4); } };
      const snap = (t, g) => { k.noise(t, { dur: 0.06, filter: 'highpass', f: 1400, gain: 0.55 * g, a: 0.001, pan: -0.35 }); k.play('thud', t, { gain: 0.45 * g, f: 95, pan: -0.3 }); const r = K.rng('splinter'); for (let i = 0; i < 7; i++) k.play('tick', t + 0.02 + r() * 0.2, { gain: 0.25 * g * (1 - i / 8), f: 1800 + r() * 2200, pan: -0.4 + r() * 0.2 }); };
      // steel: a clank is a thump plus a few inharmonic partials that ring briefly
      const ring = (t, f, g, d = 0.45, pan = 0) => [1, 1.47, 2.24, 3.1].forEach((m, i) => k.tone(t, { f: f * m, dur: d * (1 - i * 0.18), gain: g * [0.06, 0.04, 0.03, 0.018][i], pan, verb: 0.18 }));
      const clank = (t, g, f = 1150, pan = 0) => { k.play('thud', t, { gain: 0.5 * g, f: 120, pan }); k.play('tock', t, { gain: 0.7 * g, f: f * 0.55, pan }); ring(t, f, g, 0.55, pan); };
      const thread = (t0, d, g, pan) => k.withMinor(() => { for (let i = 0; i < 10; i++) k.play('tick', t0 + d * i / 10, { gain: 0.22 * g, f: 2400 + i * 140, pan }); });
      const label = (t, i) => { k.play('tick', t, { gain: 0.28, f: 5200 }); k.play('pop', t + 0.22, { gain: 0.4, f: 560 + i * 40 }); };

      k.bed('room', 0, 12, { gain: 0.8 });
      // 1. the old base gives way
      label(0.4, 0);
      creak(T.crack - 0.3, 0.3, 34, 70, 0.32);
      snap(T.crack, 1);
      creak(T.crack + 0.12, 0.22, 60, 30, 0.16);
      label(1.02, 1);
      k.play('whoosh', T.lift, { gain: 0.22, dur: 0.6, top: 900 });                                     // the body lifts
      k.noise(T.oldOut, { dur: T.oldGone - T.oldOut, color: 'brown', filter: 'bandpass', f: 260, q: 0.9, gain: 0.32, a: 0.12, hold: 0.4, pan: -0.5 });   // dragged away
      creak(T.oldOut + 0.1, 0.25, 30, 45, 0.12);
      // 2. RodaBase arrives and opens
      k.noise(T.steelIn, { dur: T.steelSeat - T.steelIn, filter: 'bandpass', f: [[0, 2200], [0.8, 3400]], q: 3, gain: 0.07, a: 0.2, hold: 0.4, pan: 0.5 });
      k.play('swish', T.steelIn + 0.1, { gain: 0.4, dur: 0.6, pan: 0.5 });
      clank(T.steelSeat, 0.55, 1300, 0.2);
      label(3.05, 2);
      k.play('whoosh', T.explode, { gain: 0.28, dur: 0.7, top: 1800 });
      [0, 0.1, 0.2, 0.3].forEach((d, i) => { k.withMinor(() => k.play('swish', T.explode + d, { gain: 0.18, dur: 0.25, pan: -0.4 + i * 0.27 })); k.play('tock', T.explode + d + 0.42, { gain: 0.28, f: [900, 1500, 2100, 1250][i], pan: -0.4 + i * 0.27 }); ring(T.explode + d + 0.42, [1900, 2500, 3100, 2200][i], 0.35, 0.3, -0.4 + i * 0.27); });
      label(T.labels2, 3); label(T.labels2 + 0.22, 4);
      // 3. the shared leg: legs slide home, two beams land on one plate, four M6 bolts go in
      k.play('whoosh', T.gather, { gain: 0.22, dur: 0.8, top: 1400 });
      k.play('swish', T.legIn, { gain: 0.35, dur: 0.55, pan: -0.2 });
      k.play('tock', T.legSeat, { gain: 0.45, f: 700, pan: -0.2 }); ring(T.legSeat, 1700, 0.4, 0.3, -0.2);
      label(7.0, 2);
      clank(T.beamsSeat, 1.1, 1150, -0.15); clank(T.beamsSeat + 0.012, 0.7, 1230, 0.15);
      label(7.35, 0); label(7.5, 1);
      for (let j = 0; j < 4; j++) {
        const t0 = T.bolt0 + j * T.boltEvery, pan = [-0.45, -0.2, 0.2, 0.45][j];
        thread(t0 + 0.04, T.boltRun - 0.06, 1, pan);
        k.play('click', boltSeat(j), { gain: 0.9, f: 2300, pan }); k.play('tock', boltSeat(j) + 0.008, { gain: 0.55, f: 1700, pan }); ring(boltSeat(j), 3300, 0.35, 0.22, pan);
      }
      label(8.05, 3);
      // 4. the same body comes back down
      k.play('whoosh', T.bodyDown + 0.1, { gain: 0.3, dur: T.bodySeat - T.bodyDown, top: 700 });
      k.play('press', T.bodySeat, { gain: 0.75 });
      k.noise(T.bodySeat, { dur: 0.35, filter: 'bandpass', f: 1300, q: 0.7, gain: 0.08, a: 0.02 });   // fabric
      k.play('tock', T.bodySeat + 0.01, { gain: 0.18, f: 640 });
      k.play('ding', T.result, { gain: 0.32, f: 'E6' });
    },
  });
}
