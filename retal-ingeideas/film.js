// Una lámina, un retal — Isometric People Scene.
// One workshop (Ingeideas Láser, Cali, recreación ilustrativa), one steel sheet followed from the rack to the sorting table.
// World: metres; x → screen down-right, y → screen down-left, z up. The route runs toward −y (up-right, away from the camera).
import { C, W, H, iso, tri, mix, hex, css, TAU, clamp, lerp, seg, ss, eo, eio, onPlane, fillPoly, facet, measure, drawPerson, TOPS, LEGS } from './kit.js';

export const DUR = 30;
const FPS = 30;

// ---------- palette for this place ----------
const P = {
  floor: '#ECE3D2', floorOut: '#E6DED0', joint: '#DDD2BE', wall: '#E9E0CF', wallTop: '#F4EEE2', win: '#C9D8D2',
  machine: '#3F6B5C', machineLt: '#A9C3B6', bed: '#4E524E', slat: '#6B6F69',
  steel: '#B9B6AE', steelTop: '#CFCCC4', steelEdge: '#8C8880', steelDark: '#77736B',
  kerf: '#2A2E29', glass: '#BFD6CF', frame: '#55605B', cart: '#D6CDBD', table: '#CDBFA6', rack: '#7C7468',
  paper: '#FBF7EE', drawing: '#41505A', ginger: C.ginger, accent: C.accent, ink: C.ink,
};
const T3 = c => tri(c);

// ---------- timeline (seconds) ----------
export const T = {
  // beat 1: the sheet goes from the rack to the bed
  READ1: 1.15, WALK_A0: 1.15, WALK_A1: 2.05, LIFT0: 2.05, LIFT1: 2.65, WALK_B0: 2.65, WALK_B1: 4.75,
  RAISE0: 4.75, RAISE1: 5.05, TIP0: 5.05, TIP1: 5.6, SLIDE1: 5.85, STEP0: 5.85, STEP1: 6.8,
  // beat 2: cutting
  HOOD_C0: 6.6, HOOD_C1: 7.3, CUT0: 7.45, CUT1: 11.45, SEP0: 11.55, SEP1: 12.45,
  // beat 3: the piece, the hole, the offcut
  HOOD_O0: 13.0, HOOD_O1: 13.8, PICK0: 14.0, RISE1: 14.7, PLACE: 15.8, HOLD1: 17.8, RET0: 17.8, RET1: 18.6,
  // beat 4: to the sorting table
  WALK_C0: 21.3, WALK_C1: 22.45, HAND0: 22.5, HAND1: 23.1, GAUGE0: 23.2, GAUGE1: 23.8, CHECK1: 24.5, PILE0: 24.6, CLANK: 25.25,
  // beat 5
  END0: 25.6,
};
export const SHOT_LIST = [[0, 5], [5, 13], [13, 21], [21, 26], [26, 30]];

// ---------- narration (provisional times until the voice is recorded) ----------
export const VO = [
  { id: 'L1', t0: 0.30, t1: 5.30, text: 'En Cali, Ingeideas Láser corta láminas de acero para fabricar las piezas que le piden sus clientes.', cues: [[0.30, 2.95, 'En Cali, Ingeideas Láser corta láminas de acero'], [2.95, 5.40, 'para fabricar las piezas que le piden sus clientes.']] },
  { id: 'L2', t0: 7.40, t1: 9.70, text: 'El cabezal sigue el contorno del diseño.', cues: [[7.40, 9.90, 'El cabezal sigue el contorno del diseño.']] },
  { id: 'L3', t0: 13.40, t1: 17.40, text: 'Cuando el operario retira la pieza terminada, se ve lo que quedó en el borde de la lámina.', cues: [[13.40, 15.70, 'Cuando el operario retira la pieza terminada,'], [15.70, 17.70, 'se ve lo que quedó en el borde de la lámina.']] },
  { id: 'L4', t0: 18.30, t1: 20.30, text: 'Ese fragmento de acero es un retal.', cues: [[18.30, 20.60, 'Ese fragmento de acero es un retal.']] },
  { id: 'L5', t0: 21.30, t1: 25.00, text: 'En el taller, los sobrantes se separan según su tamaño y material.', cues: [[21.30, 25.20, 'En el taller, los sobrantes se separan según su tamaño y material.']] },
  { id: 'L6', t0: 26.30, t1: 28.90, text: 'Estos son los retales que elegimos para FERROVA.', cues: [[26.30, 29.20, 'Estos son los retales que elegimos para FERROVA.']] },
];
const CUES = VO.flatMap(v => v.cues.map(([t0, t1, text]) => ({ t0, t1, text })));

// ---------- places (fixed for the whole film) ----------
const WALL_X = -4.4, WALL_Y = -7.4;
const RACK = { x0: -0.6, x1: 0.6, y0: 2.25, y1: 4.25, h: 0.5 };
const LECTERN = { x: 0.05, y: 4.95 };
const M = { x0: -0.8, x1: 0.8, y0: -1.3, y1: 1.3, h: 0.86, bed: 0.875, sheetZ: 0.89 };
const TH = 0.008;                       // sheet thickness, drawn thicker than real (calibre 18 ≈ 1.2 mm) so the edge reads
const SZ = () => M.sheetZ;               // bottom of the sheet on the bed
const HOOD = { x0: -0.9, x1: 0.9, y0: -1.4, y1: 1.4, z0: 0.86, z1: 1.5 };
const CART = { x0: -0.8, x1: -0.2, y0: -2.6, y1: -2.0, h: 0.78 };
const TABLE = { x0: 1.7, x1: 2.9, y0: -3.95, y1: -2.75, h: 0.85 };
const GAUGE = { x: 2.2, y: -3.15, s: 0.30 };
const PILE = { x: 2.6, y: -3.55 };

// sheet coordinates: u along x (0..1), v along y (0..2) → world
const SW = 1.0, SL = 2.0;
const sx = u => -0.5 + u, sy = v => -1.0 + v;
const R = 0.21, HOLE = 0.06, BOLT = 0.016, BOLT_R = 0.14;
const CU = [0.25, 0.73], CV = [0.31, 0.79, 1.27, 1.75];
// cutting order: far discs first, the corner disc (next to the offcut) last
const DISCS = [[0, 3], [1, 3], [0, 2], [1, 2], [0, 1], [1, 1], [0, 0], [1, 0]].map(([i, j]) => ({ u: CU[i], v: CV[j] }));
const KEY = DISCS[7];                   // u .73, v .31: the order piece the operator lifts
// the offcut: the sheet corner u ∈ [.78, 1], v ∈ [0, .28], minus the key disc
const RU = 0.78, RV = 0.28;
const vAtU = Math.sqrt(R * R - (RU - KEY.u) ** 2), uAtV = Math.sqrt(R * R - (RV - KEY.v) ** 2);
const RET_A = [RU, KEY.v - vAtU], RET_B = [KEY.u + uAtV, RV];    // where the two separation cuts meet the disc kerf
function arcUV(cu, cv, r, a0, a1, n) { const out = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]); } return out; }
const angA = Math.atan2(RET_A[1] - KEY.v, RET_A[0] - KEY.u), angB = Math.atan2(RET_B[1] - KEY.v, RET_B[0] - KEY.u);
// offcut outline in sheet coords (counter-clockwise): corner, along the edges, up the cut, round the disc, down the other cut
export const RETAL = [[RU, 0], [1, 0], [1, RV], [RET_B[0], RV], ...arcUV(KEY.u, KEY.v, R, angB, angA, 18).slice(1, -1), [RET_A[0], RET_A[1]]];
const retalC = RETAL.reduce((a, p) => [a[0] + p[0] / RETAL.length, a[1] + p[1] / RETAL.length], [0, 0]);

// ---------- cut path: per disc the centre hole, four bolt holes, then the outer contour ----------
function circle(cu, cv, r, n) { return arcUV(cu, cv, r, 0, TAU, n); }
const plen = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
const CONTOURS = [];                     // {pts, disc, kind}
DISCS.forEach((d, di) => {
  CONTOURS.push({ pts: circle(d.u, d.v, HOLE, 24), di, kind: 'hole' });
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; CONTOURS.push({ pts: circle(d.u + Math.cos(a) * BOLT_R, d.v + Math.sin(a) * BOLT_R, BOLT, 10), di, kind: 'bolt' }); }
  CONTOURS.push({ pts: circle(d.u, d.v, R, 64), di, kind: 'outer' });
});
const SEP = [{ pts: [[RU, 0], RET_A], kind: 'sep' }, { pts: [[1, RV], RET_B], kind: 'sep' }];
// disc windows: slow, then fast, then slow again for the last disc
const DISC_W = [0.85, 0.62, 0.34, 0.3, 0.3, 0.3, 0.34, 0.95];
const DISC_T = []; { let t = T.CUT0; const s = (T.CUT1 - T.CUT0) / DISC_W.reduce((a, b) => a + b, 0); for (const w of DISC_W) { DISC_T.push([t, t + w * s]); t += w * s; } }
const SEP_T = [[T.SEP0, T.SEP0 + 0.36], [T.SEP0 + 0.5, T.SEP1]];
// progress of every contour at time t: 0..1, plus where the head is
function cutState(t) {
  const prog = CONTOURS.map(() => 0); let head = null, cutting = false;
  DISCS.forEach((d, di) => {
    const [a, b] = DISC_T[di]; const list = CONTOURS.map((c, i) => [c, i]).filter(([c]) => c.di === di);
    const lens = list.map(([c]) => plen(c.pts)), tot = lens.reduce((x, y) => x + y, 0);
    const travel = 0.12;                                  // first 12 % of the window: rapid move to the disc
    if (t >= b) { list.forEach(([, i]) => prog[i] = 1); return; }
    if (t < a) return;
    const f = (t - a) / (b - a);
    if (f < travel) { const prev = di ? DISCS[di - 1] : { u: 0.5, v: 2.3 }; const q = eio(f / travel); head = [lerp(prev.u + (di ? R : 0), d.u + HOLE, q), lerp(prev.v, d.v, q)]; return; }
    let s = (f - travel) / (1 - travel) * tot;
    for (let k = 0; k < list.length; k++) {
      const [c, i] = list[k];
      if (s >= lens[k]) { prog[i] = 1; s -= lens[k]; continue; }
      prog[i] = s / lens[k]; head = pointAt(c.pts, prog[i]); cutting = true; break;
    }
  });
  const sep = SEP.map((c, i) => { const [a, b] = SEP_T[i]; const p = clamp((t - a) / (b - a)); if (p > 0 && p < 1) { head = pointAt(c.pts, p); cutting = true; } return p; });
  if (t >= SEP_T[0][1] && t < SEP_T[1][0]) head = [lerp(SEP[0].pts[1][0], SEP[1].pts[0][0], eio(seg(t, SEP_T[0][1], SEP_T[1][0]))), lerp(SEP[0].pts[1][1], SEP[1].pts[0][1], eio(seg(t, SEP_T[0][1], SEP_T[1][0])))];
  if (!head) { // parked: before cutting at the near-left home corner, after cutting it returns there
    const park = [0.5, 2.25];
    if (t < T.CUT0) head = park;
    else { const p = eio(seg(t, T.SEP1, T.SEP1 + 0.5)); head = [lerp(SEP[1].pts[1][0], park[0], p), lerp(SEP[1].pts[1][1], park[1], p)]; }
  }
  return { prog, sep, head, cutting };
}
function pointAt(pts, p) {
  const L = plen(pts); let s = p * L;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (s <= l) { const f = l ? s / l : 0; return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; } s -= l; }
  return pts[pts.length - 1];
}

// ---------- people ----------
const OP1 = { h: 1.74, top: TOPS[1], legs: LEGS[0] };
const OP2 = { h: 1.66, top: TOPS[0], legs: LEGS[1], hairLong: true };
// waypoints [t, x, y]; walking between consecutive points with different positions
const OP1_PATH = [[0, 0.85, 5.15], [T.WALK_A0, 0.85, 5.15], [T.WALK_A1, 1.32, 3.25], [T.WALK_B0, 1.32, 3.25], [T.WALK_B1, 1.32, 0.0], [T.STEP0, 1.32, 0.0], [T.STEP0 + .35, 1.15, -0.45], [T.STEP1, 0.62, -1.9],
  [T.WALK_C0, 0.62, -1.9], [T.WALK_C1, 1.3, -2.62], [DUR, 1.3, -2.62]];
const OP2_POS = [2.32, -2.38];
function pathAt(path, t) {
  let i = 0; while (i < path.length - 2 && t >= path[i + 1][0]) i++;
  const [ta, xa, ya] = path[i], [tb, xb, yb] = path[i + 1];
  const f = clamp((t - ta) / ((tb - ta) || 1)), moving = (xa !== xb || ya !== yb) && t > ta && t < tb;
  // distance walked so far (for the leg phase)
  let d = 0; for (let k = 0; k < i; k++) d += Math.hypot(path[k + 1][1] - path[k][1], path[k + 1][2] - path[k][2]);
  const e = ss(f) * .15 + f * .85;     // a soft start and stop
  d += Math.hypot(xb - xa, yb - ya) * e;
  return { x: lerp(xa, xb, e), y: lerp(ya, yb, e), walking: moving, phase: d / 0.62 * Math.PI };
}
// arms: 0 down … 1 overhead; a carry is about .3
function op1Arms(t) {
  let a = 0;
  a = Math.max(a, ss(seg(t, T.LIFT0, T.LIFT0 + .3)) * (1 - ss(seg(t, T.TIP1, T.SLIDE1))) * .13);
  a = Math.max(a, ss(seg(t, T.PICK0 - .2, T.PICK0 + .3)) * (1 - ss(seg(t, T.PLACE, T.PLACE + .4))) * .2);
  a = Math.max(a, ss(seg(t, T.RET0 - .2, T.RET0 + .3)) * (1 - ss(seg(t, T.HAND1, T.HAND1 + .3))) * .07);
  return a;
}
function op2Arms(t) { return Math.max(ss(seg(t, T.HAND0, T.HAND0 + .3)) * (1 - ss(seg(t, T.CLANK, T.CLANK + .3))) * .16, 0); }

// ---------- the sheet in motion (beat 1) ----------
// pose: bottom edge along y at (xb, zb), centred on yc; θ = 0 standing, 90° lying flat toward −x
function sheetPose(t) {
  const op = pathAt(OP1_PATH, t);
  const flat = { xb: 0.5, zb: RACK.h + 0.06, yc: (RACK.y0 + RACK.y1) / 2, th: Math.PI / 2 };
  const carry = yc => ({ xb: 1.02, zb: 0.32, yc, th: 0.08 });
  if (t < T.LIFT0) return { ...flat, mode: 'rack' };
  if (t < T.LIFT1) { const p = eio(seg(t, T.LIFT0, T.LIFT1)), c = carry(op.y); return { xb: lerp(flat.xb, c.xb, p), zb: lerp(flat.zb, c.zb, p) + Math.sin(p * Math.PI) * .12, yc: lerp(flat.yc, c.yc, p), th: lerp(flat.th, c.th, p), mode: 'air' }; }
  if (t < T.RAISE0) return { ...carry(op.y), mode: 'air' };
  if (t < T.TIP0) { const p = eio(seg(t, T.RAISE0, T.TIP0)); return { xb: lerp(1.02, 0.6, p), zb: lerp(0.32, SZ(), p), yc: 0, th: 0.08 * (1 - p), mode: 'air' }; }
  if (t < T.TIP1) { const p = seg(t, T.TIP0, T.TIP1); return { xb: 0.6, zb: SZ(), yc: 0, th: Math.PI / 2 * (p * p * (3 - 2 * p)), mode: 'air' }; }
  if (t < T.SLIDE1) { const p = eio(seg(t, T.TIP1, T.SLIDE1)); return { xb: lerp(0.6, 0.5, p), zb: SZ(), yc: 0, th: Math.PI / 2, mode: 'air' }; }
  return { mode: 'bed' };
}
function sheetCorners(s) {
  const ys = [s.yc + SL / 2, s.yc - SL / 2];
  const top = (y) => [s.xb - Math.sin(s.th) * SW, y, s.zb + Math.cos(s.th) * SW];
  return [[s.xb, ys[0], s.zb], [s.xb, ys[1], s.zb], top(ys[1]), top(ys[0])];
}

// ---------- pieces that leave the bed ----------
const KEY_W = [sx(KEY.u), sy(KEY.v)];
const CART_C = [(CART.x0 + CART.x1) / 2, (CART.y0 + CART.y1) / 2, CART.h + 0.03];
const RET_W = [sx(retalC[0]), sy(retalC[1])];
function keyDisc(t) { // position of the order piece (centre, bottom z)
  if (t < T.PICK0) return { x: KEY_W[0], y: KEY_W[1], z: SZ(), on: 'bed' };
  if (t < T.RISE1) { const p = eio(seg(t, T.PICK0, T.RISE1)); return { x: KEY_W[0] + p * .05, y: KEY_W[1] - p * .1, z: SZ() + p * 0.36, on: 'air' }; }
  if (t < T.PLACE) { const p = eio(seg(t, T.RISE1, T.PLACE)); return { x: lerp(KEY_W[0] + .05, CART_C[0], p), y: lerp(KEY_W[1] - .1, CART_C[1], p), z: lerp(SZ() + .36, CART_C[2], p) + Math.sin(p * Math.PI) * .2, on: 'air' }; }
  return { x: CART_C[0], y: CART_C[1], z: CART_C[2], on: 'tray' };
}
// the offcut: on the bed → lifted → carried at the operator's side → handed over → gauge → pile
const GAUGE_Z = TABLE.h + 0.012, PILE_Z = TABLE.h + 0.012 + 4 * 0.011;
function retal(t) {
  const op = pathAt(OP1_PATH, t);
  const side = (o) => ({ x: o.x - 0.05, y: o.y + 0.36, z: 0.98 });
  if (t < T.RET0) return { x: RET_W[0], y: RET_W[1], z: SZ(), on: 'bed', rot: 0 };
  if (t < T.RET1) { const p = eio(seg(t, T.RET0, T.RET1)), s = side(op); return { x: lerp(RET_W[0], s.x, p), y: lerp(RET_W[1], s.y, p), z: lerp(SZ(), s.z, p) + Math.sin(p * Math.PI) * .2, on: 'air', rot: 0 }; }
  if (t < T.HAND0) { const s = side(op); return { ...s, on: 'carry', rot: 0 }; }
  const o2 = { x: OP2_POS[0] - .05, y: OP2_POS[1] + .36, z: 1.0 };
  if (t < T.HAND1) { const p = eio(seg(t, T.HAND0, T.HAND1)), s = side(op); return { x: lerp(s.x, o2.x, p), y: lerp(s.y, o2.y, p), z: lerp(s.z, o2.z, p) + Math.sin(p * Math.PI) * .06, on: 'air', rot: 0 }; }
  if (t < T.GAUGE0) return { ...o2, on: 'air', rot: 0 };
  if (t < T.GAUGE1) { const p = eio(seg(t, T.GAUGE0, T.GAUGE1)); return { x: lerp(o2.x, GAUGE.x, p), y: lerp(o2.y, GAUGE.y, p), z: lerp(o2.z, GAUGE_Z, p) + Math.sin(p * Math.PI) * .1, on: 'air', rot: 0 }; }
  if (t < T.PILE0) return { x: GAUGE.x, y: GAUGE.y, z: GAUGE_Z, on: 'gauge', rot: 0 };
  if (t < T.CLANK) { const p = seg(t, T.PILE0, T.CLANK), q = eio(p); return { x: lerp(GAUGE.x, PILE.x, q), y: lerp(GAUGE.y, PILE.y, q), z: lerp(GAUGE_Z, PILE_Z, p * p) + Math.sin(q * Math.PI) * .16, on: 'air', rot: lerp(0, .35, q) }; }
  return { x: PILE.x, y: PILE.y, z: PILE_Z, on: 'pile', rot: .35 };
}
const retalW = (ret) => RETAL.map(([u, v]) => { const du = sx(u) - RET_W[0], dv = sy(v) - RET_W[1], c = Math.cos(ret.rot), s = Math.sin(ret.rot); return [ret.x + du * c - dv * s, ret.y + du * s + dv * c]; });

// ---------- camera ----------
const CAM = [
  [0.0, { x: 0.2, y: 0.9, z: 1.55, k: 124 }],
  [5.0, { x: 0.2, y: 0.8, z: 1.5, k: 131 }],
  [7.4, { x: 0.45, y: -0.55, z: 0.95, k: 318 }],
  [12.8, { x: 0.45, y: -0.6, z: 0.95, k: 330 }],
  [13.7, { x: 0.0, y: -1.5, z: 0.9, k: 380 }],
  [20.9, { x: 0.0, y: -1.53, z: 0.9, k: 388 }],
  [23.4, { x: 2.3, y: -2.95, z: 0.35, k: 268 }],
  [25.6, { x: 2.32, y: -2.97, z: 0.34, k: 272 }],
  [26.6, { x: 2.4, y: -3.0, z: 0.3, k: 258 }],
  [30.0, { x: 2.4, y: -3.02, z: 0.3, k: 270 }],
];
function camAt(t) {
  let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
  const [ta, a] = CAM[i], [tb, b] = CAM[i + 1], p = eio(seg(t, ta, tb));
  // the hold sections (5→7.4 push, 13.7→19.3 hold, …) ease; within long holds the motion is near-linear drift
  return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p), k: lerp(a.k, b.k, p) };
}

// ---------- floor type (Spanish, serif; one accent word at most) ----------
const FT = {
  lamina: { x: -2.2, y: 4.75, t0: 0.55, t1: 5.6, step: .085, lines: [{ segs: [['lámina', C.ink]], size: .62, w: 700 }, { segs: [['de acero · calibre 18', C.ink]], size: .28, w: 500, gap: .26 }] },
  contorno: { x: 1.5, y: -1.05, t0: 7.55, t1: 12.75, step: .09, lines: [{ segs: [['contorno', C.ink]], size: .3, w: 700 }, { segs: [['del diseño', C.ink]], size: .17, w: 500, gap: .2 }] },
  retal: { x: -0.12, y: -3.18, t0: 18.35, t1: 21.5, step: .055, lines: [{ segs: [['retal', C.accent]], size: .4, w: 700 }, { segs: [['de lámina de acero', C.ink]], size: .135, w: 500, gap: .2 }] },
  tamano: { x: 3.35, y: -2.75, t0: 22.0, t1: 25.4, step: .085, lines: [{ segs: [['tamaño', C.ink]], size: .36, w: 700 }, { segs: [['menos de 30 × 30 cm', C.ink]], size: .19, w: 500, gap: .24 }] },
  ferrova: { x: 3.3, y: -2.75, t0: 25.85, t1: 99, step: .14, word: true, lines: [{ segs: [['FERROVA', C.ink], [' seleccionó', C.ink]], size: .25, w: 600 }, { segs: [['estos ', C.ink], ['retales', C.accent]], size: .25, w: 600, gap: .2 }, { segs: [['como materia prima', C.ink]], size: .25, w: 600, gap: .2 }] },
};
const LAY = {};
for (const [id, F] of Object.entries(FT)) {
  const out = []; let tc = F.t0, vx = 0;
  F.lines.forEach((ln, li) => {
    if (li) vx += ln.gap + ln.size * .72;
    let u = 0;
    for (const [text, col] of ln.segs) {
      const units = F.word ? text.split(/(\s+)/).filter(s => s) : [...text];
      for (const s of units) {
        if (/^\s+$/.test(s)) { u += measure(ln.w, ' ', 'Newsreader') * ln.size / 100 * s.length; continue; }
        const cw = measure(ln.w, s, 'Newsreader') * ln.size / 100;
        out.push({ ch: s, u, v: vx, w: ln.w, size: ln.size, col, cw, tc, li }); u += cw; tc += F.step;
      }
    }
    tc += .15;
  });
  LAY[id] = out;
}
function floorText(g, t, id, z = 0.002) {
  const F = FT[id], L = LAY[id];
  const fade = 1 - ss(seg(t, F.t1, F.t1 + .35)); if (fade <= 0) return;
  for (const c of L) {
    const a = eo(seg(t, c.tc, c.tc + .3)); if (a <= 0) continue;
    const dk = ss(seg(t, c.tc + .08, c.tc + .45)), sc = lerp(1.22, 1, eo(seg(t, c.tc, c.tc + .34)));
    onPlane(g, F.x + c.v, F.y - c.u, z, 'xy', g2 => {
      g2.globalAlpha = a * fade; g2.font = `${c.w} 100px Newsreader`; g2.textBaseline = 'alphabetic';
      g2.fillStyle = css(mix(c.col === C.accent ? C.accentLt : C.ghost, c.col, dk));
      const s = c.size / 100, mw = measure(c.w, c.ch, 'Newsreader');
      g2.translate(c.cw / 2, -c.size * .36); g2.scale(s * sc, s * sc); g2.translate(-mw / 2, c.size * .36 / s);
      g2.fillText(c.ch, 0, 0);
    });
  }
}
function phraseBox(id, li) {
  const F = FT[id]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of LAY[id]) if (c.li === li) for (const [du, dv] of [[0, 0], [c.cw, 0], [0, -c.size * .75], [c.cw, -c.size * .75]]) { const [a, b] = iso.P(F.x + c.v + dv, F.y - c.u - du, 0); x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); }
  return { x0, y0, x1, y1 };
}

// ---------- drawing helpers ----------
const P3 = (x, y, z) => iso.P(x, y, z);
function polyW(g, pts, z, col, a = 1) { fillPoly(g, pts.map(p => P3(p[0], p[1], z)), col, a); }
function pathW(g, pts, z, close = true) { g.beginPath(); pts.forEach((p, i) => { const s = P3(p[0], p[1], z); i ? g.lineTo(...s) : g.moveTo(...s); }); if (close) g.closePath(); }
// a flat steel piece with a visible thickness: the outline dropped by TH in a dark tone, then the top
function plate(g, pts, z, o = {}) {
  const top = o.top || P.steelTop, edge = o.edge || P.steelEdge;
  pathW(g, pts, z); g.fillStyle = edge; g.fill();
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; fillPoly(g, [P3(a[0], a[1], z), P3(b[0], b[1], z), P3(b[0], b[1], z + TH), P3(a[0], a[1], z + TH)], edge); }
  g.beginPath();
  const sub = q => { q.forEach((p, i) => { const s = P3(p[0], p[1], z + TH); i ? g.lineTo(...s) : g.moveTo(...s); }); g.closePath(); };
  sub(pts); for (const h of o.holes || []) sub(h);
  g.fillStyle = top; g.fill('evenodd');
  if (o.stroke) { g.save(); pathW(g, pts, z + TH); g.strokeStyle = o.stroke; g.lineWidth = o.lw || 2; g.lineJoin = 'round'; g.stroke(); g.restore(); }
}
const toW = pts => pts.map(([u, v]) => [sx(u), sy(v)]);
const kerfW = () => Math.max(1.3, iso.cam.k * 0.0042);

// ---------- the place ----------
function ground(g) {
  g.fillStyle = P.floorOut; g.fillRect(0, 0, W, H);
  polyW(g, [[WALL_X, WALL_Y], [40, WALL_Y], [40, 40], [WALL_X, 40]], 0, P.floor);
  g.save(); g.strokeStyle = P.joint; g.lineWidth = 1; g.globalAlpha = .8; g.beginPath();
  for (let x = WALL_X + 2; x < 30; x += 2) { g.moveTo(...P3(x, WALL_Y, 0)); g.lineTo(...P3(x, 40, 0)); }
  for (let y = WALL_Y + 2; y < 40; y += 2) { g.moveTo(...P3(WALL_X, y, 0)); g.lineTo(...P3(30, y, 0)); }
  g.stroke(); g.restore();
  // safety lines in the marking colour: a walkway along the machines and the zone around the cutter
  const stripe = (x0, x1, y0, y1) => polyW(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 0.001, P.ginger, .9);
  const z = { x0: -1.15, x1: 1.05, y0: -1.65, y1: 1.65 }, w = .05;
  stripe(z.x0, z.x1, z.y0, z.y0 + w); stripe(z.x0, z.x1, z.y1 - w, z.y1); stripe(z.x1 - w, z.x1, z.y0, z.y1);
  stripe(1.75 - .025, 1.75 + .025, 5.6, 2.4);
  stripe(3.45 - .025, 3.45 + .025, -1.4, -6.4);
}
function walls(g) {
  // back walls cut low (2.6 m) so the camera looks into the room; windows on the far walls
  const h = 2.6, d = .22;
  iso.boxNow(WALL_X - d, WALL_Y, 0, d, 40, h, T3(P.wall));
  iso.boxNow(WALL_X - d, WALL_Y - d, 0, 30, d, h, T3(P.wall));
  // windows: pale bands with mullions, on the +x face of the long wall and the +y face of the short one
  g.save();
  for (let y = WALL_Y + 1.0; y < 9; y += 2.2) { if (y > 0.6 && y < 4.6) continue; fillPoly(g, [P3(WALL_X + .002, y, 1.15), P3(WALL_X + .002, y + 1.4, 1.15), P3(WALL_X + .002, y + 1.4, 2.25), P3(WALL_X + .002, y, 2.25)], P.win, .9); }
  for (let x = WALL_X + 1.0; x < 6; x += 2.2) fillPoly(g, [P3(x, WALL_Y + .002, 1.15), P3(x + 1.4, WALL_Y + .002, 1.15), P3(x + 1.4, WALL_Y + .002, 2.25), P3(x, WALL_Y + .002, 2.25)], P.win, .9);
  g.restore();
  // the sign: «Ingeideas Láser · Cali», painted on the long wall above the rack, reads up-right
  onPlane(g, WALL_X + .005, 4.3, 2.05, 'yz', g2 => {
    g2.fillStyle = P.machine; g2.fillRect(-.12, -.52, 3.55, .72);
    g2.fillStyle = '#F3EEE3'; g2.font = '600 .36px Newsreader'; g2.textBaseline = 'alphabetic'; g2.fillText('Ingeideas Láser', .02, 0);
    g2.fillStyle = '#CFE0D7'; g2.beginPath(); g2.arc(2.74, -.1, .03, 0, TAU); g2.fill(); g2.font = '500 .26px Newsreader'; g2.fillText('Cali', 2.86, 0);
  });
}
function rack(g, t) {
  const r = RACK;
  iso.box(r.x0, r.y0, 0, r.x1 - r.x0, r.y1 - r.y0, r.h, T3(P.rack), { bias: -.3, decal: () => {
    for (let k = 0; k < 6; k++) iso.boxNow(r.x0 + .1, r.y0, r.h + k * TH * 1.2, 1.0, 2.0, TH, tri(P.steel, .3, .25));
    if (t < T.LIFT0) iso.boxNow(r.x0 + .1, r.y0, r.h + 6 * TH * 1.2, 1.0, 2.0, TH, tri(P.steel, .3, .25));
  } });
}
function lectern(g) {
  const L = LECTERN;
  iso.add(L.x + L.y + .6, () => {
    iso.boxNow(L.x - .15, L.y - .15, 0, .3, .3, .04, T3('#8F887C'));
    iso.boxNow(L.x - .03, L.y - .03, 0, .06, .06, 1.02, T3('#5E5A52'));
    iso.boxNow(L.x - .25, L.y - .32, 1.02, .5, .64, .03, T3('#E4DBC9'));
    // the order drawing: a flange with its holes (the piece the client asked for)
    onPlane(g, L.x + .2, L.y + .27, 1.051, 'xy', g2 => {
      g2.fillStyle = P.paper; g2.fillRect(0, -.4, .54, .4);
      g2.strokeStyle = P.drawing; g2.lineWidth = .008;
      g2.beginPath(); g2.arc(.2, -.2, .13, 0, TAU); g2.stroke();
      g2.beginPath(); g2.arc(.2, -.2, .04, 0, TAU); g2.stroke();
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; g2.beginPath(); g2.arc(.2 + Math.cos(a) * .088, -.2 + Math.sin(a) * .088, .012, 0, TAU); g2.stroke(); }
      g2.lineWidth = .004; g2.beginPath(); g2.moveTo(.06, -.37); g2.lineTo(.34, -.37); g2.stroke();
      g2.fillStyle = P.drawing; g2.font = '600 .05px Newsreader'; g2.fillText('× 8', .39, -.17);
    });
  });
}
function cart(g, t) {
  const c = CART;
  iso.box(c.x0, c.y0, 0, c.x1 - c.x0, c.y1 - c.y0, c.h - .05, T3(P.cart), { decal: () => {
    // the tray: a shallow rim on top
    const z = c.h - .05;
    iso.boxNow(c.x0, c.y0, z, c.x1 - c.x0, c.y1 - c.y0, .02, T3('#B8AC98'));
    polyW(g, [[c.x0 + .03, c.y0 + .03], [c.x1 - .03, c.y0 + .03], [c.x1 - .03, c.y1 - .03], [c.x0 + .03, c.y1 - .03]], z + .021, '#E7DFD0');
    for (const [x, y] of [[c.x0 + .03, c.y0], [c.x0 + .03, c.y1 - .03]]) iso.boxNow(x, y, z + .02, c.x1 - c.x0 - .06, .03, .05, T3('#B8AC98'));
    iso.boxNow(c.x1 - .03, c.y0, z + .02, .03, c.y1 - c.y0, .05, T3('#B8AC98'));
    iso.boxNow(c.x0, c.y0, z + .02, .03, c.y1 - c.y0, .05, T3('#B8AC98'));
    // the sign on a short post at the tray's far edge, facing +x
    iso.boxNow(c.x0 + .02, c.y0 + .26, z + .05, .03, .06, .42, T3('#6A655C'));
    onPlane(g, c.x0 + .052, c.y1 + .04, z + .82, 'yz', g2 => {
      g2.fillStyle = '#FBF6EC'; g2.fillRect(0, 0, .68, .34);
      g2.fillStyle = C.ink; g2.font = '600 .1px Newsreader'; g2.textBaseline = 'alphabetic';
      g2.fillText('Pedido', .05, .14); g2.fillText('del cliente', .05, .27);
    });
  } });
}
function flange(g, x, y, z, o = {}) {
  const pts = arcUV(x, y, R, 0, TAU, 56).slice(0, -1);
  const holes = [arcUV(x, y, HOLE, 0, TAU, 20)];
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; holes.push(arcUV(x + Math.cos(a) * BOLT_R, y + Math.sin(a) * BOLT_R, BOLT, 10)); }
  plate(g, pts, z, { holes, ...o });
}
function sortTable(g, t) {
  const b = TABLE;
  iso.box(b.x0, b.y0, 0, b.x1 - b.x0, b.y1 - b.y0, b.h, T3(P.table), { bias: -.4, decal: () => {
    // legs read as the box; the gauge: a 30 × 30 cm square painted on the top
    const gx = GAUGE.x, gy = GAUGE.y, s = GAUGE.s / 2;
    const lit = ss(seg(t, T.GAUGE1 - .1, T.GAUGE1 + .2)) * (1 - ss(seg(t, T.CHECK1, T.PILE0 + .3)));
    g.save(); pathW(g, [[gx - s, gy - s], [gx + s, gy - s], [gx + s, gy + s], [gx - s, gy + s]], b.h + .001);
    g.strokeStyle = css(mix(C.ink, C.accent, lit)); g.lineWidth = Math.max(1.5, iso.cam.k * .005); g.setLineDash([iso.cam.k * .02, iso.cam.k * .014]); g.stroke(); g.restore();
    onPlane(g, gx + s + .045, gy + s, b.h + .001, 'xy', g2 => { g2.fillStyle = C.soft; g2.font = '500 .05px Newsreader'; g2.fillText('30 × 30 cm', 0, 0); });
    // the pile of small offcuts: flat fragments with visible edges
    const pieces = [
      [[0, 0], [.2, 0], [.22, .12], [.08, .2], [0, .14]], [[0, 0], [.26, .02], [.24, .1], [.02, .09]], [[0, 0], [.16, 0], [.16, .16], [.06, .1]],
      [[0, 0], [.22, 0], [.22, .2], [.15, .2], [.13, .09], [.06, .05], [0, .06]],
    ];
    pieces.forEach((pc, i) => {
      const a = [.4, -.25, .9, -.6][i], ox = PILE.x + [-.12, -.1, -.08, -.1][i], oy = PILE.y + [-.12, -.08, -.1, -.1][i];
      const pts = pc.map(([u, v]) => [ox + u * Math.cos(a) - v * Math.sin(a), oy + u * Math.sin(a) + v * Math.cos(a)]);
      plate(g, pts, b.h + .002 + i * .011, { top: hex(mix(P.steelTop, '#9E9A92', [.1, .25, .05, .18][i])) });
    });
    // larger offcuts lean in a crate at the table's far end (the other size group)
  } });
}
function crate(g) {
  // the other size group: larger offcuts lying flat on a low pallet behind the table
  const x0 = 1.95, y0 = -5.0, w = .9, d = .8, h = .14;
  iso.box(x0, y0, 0, w, d, h, T3('#A08E70'), { decal: () => {
    const big = [[[0, 0], [.7, 0], [.7, .45], [.35, .62], [0, .6]], [[0, 0], [.62, .05], [.6, .5], [.1, .55]], [[0, 0], [.75, 0], [.72, .3], [0, .38]]];
    big.forEach((pc, i) => { const ox = x0 + .08 + i * .02, oy = y0 + .08 + i * .03; plate(g, pc.map(([u, v]) => [ox + u, oy + v]), h + i * .012, { top: hex(mix(P.steelTop, '#9E9A92', [.15, .05, .22][i])) }); });
  } });
}
// ---------- the laser cutter ----------
function hoodAngle(t) {
  const open = 1.78;  // radians, swung up and back on the far hinge
  if (t < T.HOOD_C0) return open;
  if (t < T.HOOD_C1) return open * (1 - eio(seg(t, T.HOOD_C0, T.HOOD_C1)));
  if (t < T.HOOD_O0) return 0;
  return open * eio(seg(t, T.HOOD_O0, T.HOOD_O1));
}
function machine(g, t) {
  const m = M, cs = cutState(t), hz = hoodAngle(t);
  iso.add(-2.2, () => {
    // base and bed
    iso.boxNow(m.x0, m.y0, 0, m.x1 - m.x0, m.y1 - m.y0, m.h, T3(P.machine));
    polyW(g, [[m.x0 + .1, m.y0 + .12], [m.x1 - .1, m.y0 + .12], [m.x1 - .1, m.y1 - .12], [m.x0 + .1, m.y1 - .12]], m.bed, P.bed);
    g.save(); g.strokeStyle = P.slat; g.lineWidth = Math.max(1, iso.cam.k * .004); g.beginPath();
    for (let y = m.y0 + .17; y < m.y1 - .12; y += .07) { g.moveTo(...P3(m.x0 + .1, y, m.bed + .001)); g.lineTo(...P3(m.x1 - .1, y, m.bed + .001)); }
    g.stroke(); g.restore();
    // side rails
    iso.boxNow(m.x0, m.y0, m.h, .1, m.y1 - m.y0, .07, T3(P.machineLt));
    // the sheet on the bed, with its cut lines and the pieces taken out
    if (sheetPose(t).mode === 'bed') sheetOnBed(g, t, cs);
    iso.boxNow(m.x1 - .1, m.y0, m.h, .1, m.y1 - m.y0, .07, T3(P.machineLt));
    // the gantry at the head's y, the head on it
    const [hu, hv] = cs.head, hx = sx(hu), hy = sy(hv);
    iso.boxNow(m.x0 - .02, hy - .08, m.h + .07, .1, .16, .32, T3('#E2DCCF'));
    iso.boxNow(m.x0, hy - .055, 1.17, m.x1 - m.x0, .11, .09, T3('#ECE6DA'));
    iso.boxNow(hx - .06, hy - .085, 1.02, .12, .17, .3, T3('#D9D2C4'));
    iso.coneNow(hx, hy, SZ() + TH + .018, .025, .07, T3('#6A6D69'), { n: 10 });
    iso.boxNow(hx - .015, hy - .015, SZ() + TH + .07, .03, .03, .2, T3('#6A6D69'));
    iso.boxNow(m.x1 - .08, hy - .08, m.h + .07, .1, .16, .32, T3('#E2DCCF'));
    if (cs.cutting) spark(g, hx, hy, SZ() + TH + .004, t);
    // control panel on the near-right corner
    iso.boxNow(m.x1 + .01, m.y0 + .02, .62, .14, .32, .62, T3('#DCD5C8'));
    onPlane(g, m.x1 + .151, m.y0 + .3, 1.18, 'yz', g2 => { g2.fillStyle = C.screen; g2.fillRect(0, 0, .26, .17); g2.fillStyle = cs.cutting ? '#9FD0B4' : '#6E8A7E'; g2.fillRect(.03, .03, .2, .04); g2.fillStyle = C.accent; g2.beginPath(); g2.arc(.07, .3, .03, 0, TAU); g2.fill(); g2.fillStyle = '#6E8A7E'; g2.beginPath(); g2.arc(.18, .3, .03, 0, TAU); g2.fill(); });
    iso.boxNow(HOOD.x0 - .05, HOOD.y0, m.h - .3, .05, .06, HOOD.z1 - m.h + .3, T3(P.frame));
    iso.boxNow(HOOD.x0 - .05, HOOD.y1 - .06, m.h - .3, .05, .06, HOOD.z1 - m.h + .3, T3(P.frame));
    hood(g, hz);
  });
}
function sheetOnBed(g, t, cs) {
  const z = SZ();
  const outer = [[0, 0], [SW, 0], [SW, SL], [0, SL]].map(([u, v]) => [sx(u), sy(v)]);
  const holes = [];
  const keyGone = t >= T.PICK0, retGone = t >= T.RET0;
  if (keyGone) holes.push(toW(arcUV(KEY.u, KEY.v, R, 0, TAU, 56)));
  // the skeleton with its openings (evenodd), the bed showing through
  const top = P.steelTop;
  // edges (thickness) on the two near sides
  const edge = (a, b) => fillPoly(g, [P3(a[0], a[1], z), P3(b[0], b[1], z), P3(b[0], b[1], z + TH), P3(a[0], a[1], z + TH)], P.steelEdge);
  if (!retGone) { edge([sx(SW), sy(0)], [sx(SW), sy(SL)]); edge([sx(0), sy(SL)], [sx(SW), sy(SL)]); }
  else { edge([sx(SW), sy(RV)], [sx(SW), sy(SL)]); edge([sx(0), sy(SL)], [sx(SW), sy(SL)]); }
  g.beginPath();
  const sub = (pts) => pts.forEach((p, i) => { const s = P3(p[0], p[1], z + TH); i ? g.lineTo(...s) : g.moveTo(...s); });
  if (!retGone) sub(outer); else sub(toW([[0, 0], [RU, 0], [RET_A[0], RET_A[1]], ...arcUV(KEY.u, KEY.v, R, angA, angB, 18).slice(1, -1), [RET_B[0], RV], [SW, RV], [SW, SL], [0, SL]]));
  g.closePath();
  for (const h of holes) { sub(h); g.closePath(); }
  g.fillStyle = top; g.fill('evenodd');
  // the hole: a dark rim where the sheet's thickness shows on the far side of the opening
  if (keyGone) { g.save(); pathW(g, holes[0], z + TH); g.clip(); pathW(g, toW(arcUV(KEY.u, KEY.v, R, 0, TAU, 56)).map(([x, y]) => [x - .006, y - .006]), z); g.strokeStyle = P.steelDark; g.lineWidth = Math.max(1.5, iso.cam.k * .008); g.stroke(); g.restore(); }
  // kerf: every contour drawn as far as the head has gone
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = P.kerf; g.lineWidth = kerfW();
  CONTOURS.forEach((c, i) => {
    const p = cs.prog[i]; if (p <= 0) return; if (keyGone && c.di === 7) return;
    const pts = toW(c.pts); const scr = pts.map(q => P3(q[0], q[1], z + TH));
    strokePart(g, scr, p);
  });
  // holes inside cut pieces show the bed once the slug drops (after the contour closes)
  CONTOURS.forEach((c, i) => { if (c.kind === 'outer' || cs.prog[i] < 1) return; if (keyGone && c.di === 7) return; pathW(g, toW(c.pts), z + TH); g.fillStyle = P.bed; g.fill(); });
  g.restore();
  // separation cuts in the accent (the only accent strokes of the cut), then the offcut keeps an accent rim
  g.save(); g.lineCap = 'round'; g.strokeStyle = C.accent; g.lineWidth = kerfW() * 1.5;
  SEP.forEach((c, i) => { if (cs.sep[i] <= 0) return; const scr = toW(c.pts).map(q => P3(q[0], q[1], z + TH)); strokePart(g, scr, cs.sep[i]); });
  g.restore();
  if (!retGone && t >= T.SEP1) { const a = ss(seg(t, T.SEP1, T.SEP1 + .4)); g.save(); g.globalAlpha = a; pathW(g, toW(RETAL), z + TH); g.fillStyle = hex(mix(P.steelTop, C.accentLt, .45)); g.fill(); g.strokeStyle = C.accent; g.lineWidth = kerfW() * 1.3; g.lineJoin = 'round'; g.stroke(); g.restore(); }
  // the disc still on the bed before the lift: its top already drawn as part of the sheet
}
function strokePart(g, scr, p) {
  let L = 0; const d = []; for (let i = 1; i < scr.length; i++) { const l = Math.hypot(scr[i][0] - scr[i - 1][0], scr[i][1] - scr[i - 1][1]); d.push(l); L += l; }
  let rem = L * p; g.beginPath(); g.moveTo(...scr[0]);
  for (let i = 1; i < scr.length && rem > 0; i++) { const f = Math.min(1, rem / d[i - 1]); g.lineTo(lerp(scr[i - 1][0], scr[i][0], f), lerp(scr[i - 1][1], scr[i][1], f)); rem -= d[i - 1]; }
  g.stroke();
}
function spark(g, x, y, z, t) {
  const [a, b] = P3(x, y, z), k = iso.cam.k, f = Math.floor(t * FPS);
  g.save(); g.fillStyle = C.ginger;
  for (let i = 0; i < 5; i++) { const an = ((f * 7 + i * 13) % 17) / 17 * TAU, r = (.02 + ((f + i * 5) % 7) / 7 * .045) * k; g.beginPath(); g.arc(a + Math.cos(an) * r, b + Math.sin(an) * r * .55 - .01 * k, Math.max(1, .004 * k), 0, TAU); g.fill(); }
  g.beginPath(); g.arc(a, b, Math.max(2, .009 * k), 0, TAU); g.fillStyle = '#FFF3D6'; g.fill();
  g.restore();
}
function hood(g, ang) {
  // a glass hood on a frame: hinged on the far top edge (x0, z1), it swings up and back
  const h = HOOD, c = Math.cos(ang), s = Math.sin(ang);
  const Mf = (x, y, z) => { const dx = x - h.x0, dz = z - h.z1; return [h.x0 + dx * c - dz * s, y, h.z1 + dx * s + dz * c]; };
  const V = (x, y, z) => Mf(x, y, z);
  const faces = [
    { p: [[h.x0, h.y0, h.z1], [h.x1, h.y0, h.z1], [h.x1, h.y1, h.z1], [h.x0, h.y1, h.z1]], n: [0, 0, 1] },
    { p: [[h.x1, h.y0, h.z0], [h.x1, h.y1, h.z0], [h.x1, h.y1, h.z1], [h.x1, h.y0, h.z1]], n: [1, 0, 0] },
    { p: [[h.x0, h.y1, h.z0], [h.x1, h.y1, h.z0], [h.x1, h.y1, h.z1], [h.x0, h.y1, h.z1]], n: [0, 1, 0] },
    { p: [[h.x0, h.y0, h.z0], [h.x1, h.y0, h.z0], [h.x1, h.y0, h.z1], [h.x0, h.y0, h.z1]], n: [0, -1, 0] },
    { p: [[h.x0, h.y0, h.z0], [h.x0, h.y1, h.z0], [h.x0, h.y1, h.z1], [h.x0, h.y0, h.z1]], n: [-1, 0, 0] },
  ];
  // far faces first
  const rn = n => [n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c];
  const order = faces.map(f => ({ ...f, rn: rn(f.n), d: f.p.reduce((a, q) => { const w = V(...q); return a + w[0] + w[1] + w[2]; }, 0) })).sort((a, b) => a.d - b.d);
  for (const f of order) {
    const pts = f.p.map(q => P3(...V(...q)));
    const facing = f.rn[0] + f.rn[1] + f.rn[2] > 0;
    fillPoly(g, pts, facing ? P.glass : hex(mix(P.glass, '#F4EFE4', .5)), facing ? .2 : .14);
    g.save(); g.strokeStyle = P.frame; g.lineWidth = Math.max(1.4, iso.cam.k * .007); g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke(); g.restore();
  }
  // a handle bar along the near bottom edge
  const a = P3(...V(h.x1 + .03, h.y0 + .4, h.z0 + .12)), b = P3(...V(h.x1 + .03, h.y1 - .4, h.z0 + .12));
  g.save(); g.strokeStyle = '#3E4643'; g.lineWidth = Math.max(2, iso.cam.k * .014); g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.restore();
}

// ---------- moving pieces ----------
function sheetInAir(g, t) {
  const s = sheetPose(t); if (s.mode !== 'air') return;
  const q = sheetCorners(s), op = pathAt(OP1_PATH, t);
  iso.add(op.x + op.y - .05, () => {
    const off = [Math.cos(s.th) * TH, 0, Math.sin(s.th) * TH];
    facet(g, q.map(p => [p[0] + off[0], p[1], p[2] + off[2]]), tri(P.steelEdge, .2, .2), { both: true });
    facet(g, q, tri(P.steel, .32, .22), { both: true, out: [Math.cos(s.th), 0, Math.sin(s.th)] });
  });
}
function piecesInAir(g, t) {
  const d = keyDisc(t);
  if (d.on === 'air') iso.add(d.x + d.y + d.z + 2, () => flange(g, d.x, d.y, d.z, { holeCol: 'rgba(0,0,0,0)' }));
  if (d.on === 'tray') iso.add(CART.x1 + CART.y1 + 1.2, () => flange(g, d.x, d.y, d.z + 2 * TH, { holeCol: '#E7DFD0' }));
  if (t < T.HOLD1 && d.on === 'bed' && t >= T.CUT0) { /* drawn as part of the sheet */ }
  const r = retal(t);
  if (r.on !== 'bed') {
    const dep = r.on === 'carry' || r.on === 'air' ? r.x + r.y + r.z + 1.5 : TABLE.x1 + TABLE.y1 + 3.2;
    iso.add(dep, () => plate(g, retalW(r), r.z, { top: hex(mix(P.steelTop, C.accentLt, .45)), stroke: C.accent, lw: Math.max(1.6, iso.cam.k * .006) }));
  }
}
function people(g, t) {
  const o1 = pathAt(OP1_PATH, t);
  const lift1 = op1Arms(t);
  iso.bill(o1.x, o1.y, 0, gg => drawPerson(gg, OP1, { walking: o1.walking, phase: o1.phase, lift: lift1, caseUp: false }), { r: 2 });
  globalThis.__POS?.push({ i: 1, k: 'w', x: o1.x, y: o1.y, a: 1 });
  // the second operator waits at the sorting table from the start
  const reading = t < T.HAND0 ? 0 : 1;
  iso.bill(OP2_POS[0], OP2_POS[1], 0, gg => drawPerson(gg, OP2, { walking: false, phase: 0, lift: op2Arms(t), caseUp: false }), { r: 2 });
  globalThis.__POS?.push({ i: 2, k: 'w', x: OP2_POS[0], y: OP2_POS[1], a: 1 });
}

// ---------- subtitles (one Spanish line on a pale bar, hard switch) ----------
const SUBY = 1016;
function subtitles(g, t) {
  for (const s of CUES) {
    if (t < s.t0 || t >= s.t1) continue;
    g.save(); g.font = '500 34px Newsreader'; const w = g.measureText(s.text).width + 40;
    g.fillStyle = 'rgba(250,245,236,.88)'; g.beginPath(); g.roundRect(W / 2 - w / 2, SUBY - 40, w, 56, 6); g.fill();
    g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s.text, W / 2, SUBY);
    g.restore();
  }
}

// ---------- storyboard annotations (only with ?annot=1) ----------
function annotate(g, t) {
  const d = keyDisc(t), lab = (txt, ax, ay, tx, ty) => {
    g.save(); g.strokeStyle = '#1D2B36'; g.lineWidth = 3; g.beginPath(); g.moveTo(tx, ty); g.lineTo(ax, ay); g.stroke();
    g.beginPath(); g.arc(ax, ay, 7, 0, TAU); g.fillStyle = '#1D2B36'; g.fill();
    g.font = '600 30px Newsreader'; const w = g.measureText(txt).width + 28; g.fillStyle = '#1D2B36'; g.beginPath(); g.roundRect(tx - w / 2, ty - 26, w, 44, 8); g.fill(); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(txt, tx, ty + 6); g.restore();
  };
  const [px, py] = P3(d.x, d.y, d.z + .01);
  const [hx, hy] = P3(KEY_W[0], KEY_W[1], SZ());
  const r = retal(t), [rx, ry] = P3(r.x, r.y, r.z);
  lab('A · pieza del cliente', px + 10, py - 10, px + 230, py - 190);
  lab('B · hueco', hx - 10, hy, hx - 260, hy - 160);
  lab('C · retal', rx, ry + 8, rx - 120, ry + 210);
}

// ---------- render ----------
export function render(g, t, Q) {
  iso.g = g; iso.cam = camAt(t); iso.items = [];
  ground(g);
  // floor phrases lie under everything
  for (const id of Object.keys(FT)) floorText(g, t, id);
  walls(g);
  rack(g, t); lectern(g); crate(g); sortTable(g, t); cart(g, t);
  machine(g, t);
  sheetInAir(g, t); piecesInAir(g, t);
  people(g, t);
  iso.flush();
  if (!Q.has('nosub')) subtitles(g, t);
  if (Q.has('annot')) annotate(g, t);
}

// ---------- readcheck: every world text on screen ----------
export function texts(t) {
  iso.cam = camAt(t); const out = [];
  for (const [id, F] of Object.entries(FT)) {
    const L = LAY[id]; if (t < L[0].tc || t >= F.t1) continue;
    for (const li of [...new Set(L.map(c => c.li))]) out.push({ id: `${id}.${li}`, text: F.lines[li].segs.map(s => s[0]).join(''), ...phraseBox(id, li) });
  }
  return out;
}

// ---------- sound events ----------
export function events() {
  const ev = [], E = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  E(0, 'timeline', { T, VO: VO.map(v => ({ id: v.id, t0: v.t0 })), DUR });
  for (const id of Object.keys(FT)) for (const c of LAY[id]) E(c.tc, 'land', { id, accent: c.col === C.accent, big: c.size >= .35 });
  // footsteps from the walk phase
  for (const [a, b] of [[T.WALK_A0, T.WALK_A1], [T.WALK_B0, T.WALK_B1], [T.STEP0, T.STEP1], [T.WALK_C0, T.WALK_C1]]) {
    let last = null; for (let t = a; t <= b; t += 1 / FPS) { const p = pathAt(OP1_PATH, t), n = Math.floor(p.phase / Math.PI); if (last !== null && n !== last) E(t, 'step'); last = n; }
  }
  E(T.LIFT0 + .1, 'sheet_lift'); E(T.TIP1 - .05, 'sheet_land'); E(T.SLIDE1 - .1, 'sheet_slide');
  E(T.HOOD_C0, 'hood_close'); E(T.HOOD_C1, 'hood_shut');
  DISC_T.forEach(([a, b], i) => E(a, 'cut', { dur: +(b - a).toFixed(3), i }));
  SEP_T.forEach(([a, b], i) => E(a, 'sep_cut', { dur: +(b - a).toFixed(3), i }));
  E(T.SEP1 + .1, 'head_park');
  E(T.HOOD_O0, 'hood_open'); E(T.PICK0, 'piece_lift'); E(T.PLACE, 'piece_tray');
  E(T.RET0 + .1, 'retal_lift'); E(T.HAND0 + .3, 'handover'); E(T.GAUGE1, 'retal_gauge'); E(T.CLANK, 'clank');
  return ev.sort((a, b) => a.t - b.t);
}
