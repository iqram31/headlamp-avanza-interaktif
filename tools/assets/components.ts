/**
 * Komponen rangkaian headlamp, lengkap dengan isinya, dalam koordinat lokal (pusat di dasar komponen).
 * Ukuran sengaja diperbesar dari aslinya supaya terbaca di layar: sekring ±3×, relay ±2,3×, aki ±1,2×.
 * Nama node "komponen_bagian" dipakai browser untuk mengurai, memotong, dan menganimasikan.
 */
import { DEG, Part, box, cyl, disc, extrude, finish, helix, join, lathe, lerp, loft, pipe, plane, roundPoly, rrect, shape, sphere, sweepTube, torus, tube, xf } from './kit.ts';
import type { Geo, V2, V3 } from './kit.ts';
import { ring, soft } from './surface.ts';

const X = Math.PI / 2;
/** Ekstrusi yang berdiri: bentuk (x, z) ditarik ke atas sepanjang Y. */
const slab = (s: Parameters<typeof extrude>[0], h: number, bevel = 0, seg = 1): Geo => xf(extrude(s, h, bevel, seg), { rot: [-X, 0, 0] });

/* ------------------------------------------------------------------ Aki */
export function battery(final: boolean): Part[] {
  const L = 0.236, W = 0.156, H = 0.196;
  const P = (n: string, o = {}) => new Part(`battery_${n}`, o);
  const seg = final ? 5 : 3;
  // Bak: dinding berongga supaya bisa dipotong/diterawang
  const tub = P('case', { occlude: false });
  tub.add('batCase', slab(shape(rrect(L, W, 0.008, seg), [rrect(L - 0.008, W - 0.008, 0.006, seg)]), H - 0.006, 0.0012), { at: [0, H / 2 + 0.003, 0] });
  tub.add('batCase', slab(rrect(L - 0.002, W - 0.002, 0.007, seg), 0.006, 0.0015), { at: [0, 0.003, 0] });
  for (const z of [-1, 1]) {
    tub.add('batCase', box(L + 0.004, 0.012, 0.005, 0.0015), { at: [0, 0.012, z * (W / 2 + 0.001)] });
    for (let k = 0; k < 5; k++) tub.add('batCase', box(0.003, H - 0.05, 0.003, 0.001), { at: [lerp(-0.08, 0.08, k / 4) * 1.18, H / 2, z * (W / 2 + 0.0006)] });
  }
  // Tutup dengan tangga, enam sumbat, pegangan
  const lid = P('lid');
  lid.add('batLid', slab(rrect(L + 0.006, W + 0.006, 0.01, seg), 0.016, 0.0025, 2), { at: [0, H + 0.006, 0] });
  lid.add('batLid', slab(roundPoly([[-L / 2 + 0.006, -W / 2 + 0.006], [L / 2 - 0.006, -W / 2 + 0.006], [L / 2 - 0.006, 0.026], [L / 2 - 0.058, 0.026], [L / 2 - 0.064, 0.034], [-L / 2 + 0.064, 0.034], [-L / 2 + 0.058, 0.026], [-L / 2 + 0.006, 0.026]], 0.006, 4), 0.014, 0.0025, 2), { at: [0, H + 0.02, 0] });
  for (let k = 0; k < 6; k++) {
    const x = lerp(-0.09, 0.09, k / 5);
    lid.add('batCap', cyl(0.0135, 0.008, 28, 0.0014), { at: [x, H + 0.03, -0.028] }).add('batCap', box(0.021, 0.004, 0.004, 0.001), { at: [x, H + 0.0355, -0.028] });
  }
  lid.add('batEye', cyl(0.006, 0.003, 20, 0.0006), { at: [0.0, H + 0.0275, 0.01] }).add('batLid', pipe(0.0085, 0.006, 0.004, 24), { at: [0.0, H + 0.028, 0.01] });
  for (const s of [-1, 1]) lid.add('batLid', box(0.006, 0.02, 0.09, 0.002), { at: [s * (L / 2 + 0.004), H - 0.004, 0] });
  // Terminal: + di sisi mesin (−x), − di sisi spakbor (+x), keduanya di tepi belakang (−z → dibalik di scene)
  const post = (x: number, r: number): Geo => xf(lathe([[0, 0], [r + 0.004, 0], [r + 0.0035, 0.005], [r, 0.006], [r - 0.0012, 0.023], [r - 0.003, 0.0245], [0, 0.0245]], 32, 40), { at: [x, H + 0.013, 0.052] });
  const clamp = (x: number, dir: number, mat: string, p: Part) => {
    const y = H + 0.027;
    p.add(mat, slab(shape([...Array.from({ length: 25 }, (_, k) => { const a = (30 + (300 * k) / 24) * DEG; return [Math.cos(a) * 0.0185, Math.sin(a) * 0.0185] as V2; }), [0.034, -0.0085], [0.034, 0.0085]], [disc(0.0108, 24)]), 0.014, 0.0018), { at: [x, y, 0.052], rot: [0, dir > 0 ? 0 : Math.PI, 0] });
    p.add('steel', cyl(0.0032, 0.03, 12), { at: [x + dir * 0.027, y, 0.052], rot: [X, 0, 0] }).add('steel', cyl(0.0062, 0.006, 6, 0.0008), { at: [x + dir * 0.027, y, 0.067], rot: [X, 0, 0] });
    p.add(mat, box(0.022, 0.011, 0.016, 0.002), { at: [x + dir * 0.0, y + 0.001, 0.031] });
  };
  const tp = P('termP'), tn = P('termN');
  tp.add('lead', post(-0.082, 0.0095)); clamp(-0.082, 1, 'brass', tp);
  tp.add('redPlastic', soft([ring([-0.082, H + 0.03, 0.082], [0.02, 0, 0], [0, 0.012, 0], 0.88), ring([-0.082, H + 0.04, 0.06], [0.024, 0, 0], [0, 0.017, 0], 0.88), ring([-0.082, H + 0.04, 0.04], [0.024, 0, 0], [0, 0.017, 0], 0.88), ring([-0.082, H + 0.03, 0.02], [0.015, 0, 0], [0, 0.011, 0], 0.88)], 2));
  tn.add('lead', post(0.082, 0.0085)); clamp(0.082, -1, 'brass', tn);
  tn.add('blackPlastic', box(0.022, 0.016, 0.02, 0.004), { at: [0.082, H + 0.03, 0.024] });
  // Enam sel: pelat positif (cokelat) dan negatif (abu-abu) berselang-seling, dipisah separator
  const pos = P('platesP'), neg = P('platesN'), sep = P('separators'), wall = P('walls'), strap = P('straps');
  const cw = (L - 0.012) / 6;
  for (let c = 0; c < 6; c++) {
    const x0 = -L / 2 + 0.006 + cw * (c + 0.5);
    for (let k = 0; k < 9; k++) {
      const x = x0 + (k - 4) * 0.0036, plus = k % 2 === 1, plate = box(0.0019, 0.135, W - 0.026, 0.0004);
      (plus ? pos : neg).add(plus ? 'plateP' : 'plateN', plate, { at: [x, 0.09, 0] });
      (plus ? pos : neg).add('lead', box(0.0019, 0.012, 0.012, 0.0004), { at: [x, 0.162, plus ? 0.045 : -0.045] });
      if (k < 8) sep.add('separator', box(0.0007, 0.142, W - 0.02, 0.0002), { at: [x + 0.0018, 0.0905, 0] });
    }
    strap.add('lead', box(0.031, 0.006, 0.014, 0.0015), { at: [x0, 0.169, 0.045] }).add('lead', box(0.031, 0.006, 0.014, 0.0015), { at: [x0, 0.169, -0.045] });
    if (c < 5) { const f = c % 2 ? 0.045 : -0.045; strap.add('lead', box(0.022, 0.0075, 0.009, 0.002), { at: [x0 + cw / 2, 0.1745, f] }); wall.add('batWall', box(0.0022, H - 0.012, W - 0.01, 0.0005), { at: [x0 + cw / 2, H / 2, 0] }); }
  }
  strap.add('lead', cyl(0.0065, 0.034, 20), { at: [-0.082, 0.186, 0.05] }).add('lead', cyl(0.0065, 0.034, 20), { at: [0.082, 0.186, 0.05] });
  const acid = P('acid', { occlude: false, ao: false });
  acid.add('acid', box(L - 0.011, 0.172, W - 0.011, 0.002), { at: [0, 0.091, 0] });
  const lab = P('label', { ao: false });
  lab.add('labelBattery', plane(0.19, 0.1), { at: [0, 0.108, W / 2 + 0.0028] });
  return [tub, lid, tp, tn, pos, neg, sep, wall, strap, acid, lab];
}

/* ------------------------------------------------------------------ Sekring blade mini 10 A */
export function fuse(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`fuse_${n}`, o);
  const T = 0.0105;
  const body = P('body', { occlude: false });
  const out: V2[] = [[-0.017, 0.022], [0.017, 0.022], [0.017, 0.031], [0.0155, 0.033], [0.0155, 0.049], [0.0125, 0.0515], [-0.0125, 0.0515], [-0.0155, 0.049], [-0.0155, 0.033], [-0.017, 0.031]];
  body.add('fuseRed', extrude(shape(roundPoly(out, 0.0012, 3), [rrect(0.0045, 0.0032, 0.0006, 2, -0.0098, 0.0472), rrect(0.0045, 0.0032, 0.0006, 2, 0.0098, 0.0472)]), T, 0.0012, final ? 2 : 1));
  const legs = P('blades');
  for (const s of [-1, 1]) {
    legs.add('tin', extrude(roundPoly([[s * 0.0058, 0.0015], [s * 0.0068, 0], [s * 0.0128, 0], [s * 0.0138, 0.0015], [s * 0.0138, 0.0225], [s * 0.0058, 0.0225]], 0.0005, 2), 0.0026, 0.0004));
    legs.add('tin', extrude([[s * 0.0065, 0.022], [s * 0.0131, 0.022], [s * 0.0131, 0.0465], [s * 0.0065, 0.0465]], 0.0018, 0.0002));
  }
  const ok = P('elementOk'), bad = P('elementBlown');
  const path: V3[] = [[-0.0078, 0.0385, 0], [-0.0045, 0.0385, 0], [-0.0025, 0.0415, 0], [0, 0.0432, 0], [0.0025, 0.0415, 0], [0.0045, 0.0385, 0], [0.0078, 0.0385, 0]];
  ok.add('fuseWire', xf(tube(path, 0.0011, final ? 40 : 20, 10), { scale: [1, 1, 1.5] }));
  bad.add('fuseWire', tube(path.slice(0, 3), 0.0011, 14, 10)).add('fuseWire', tube(path.slice(4), 0.0011, 14, 10));
  bad.add('fuseWire', sphere(0.0018, 12, 8), { at: [-0.0021, 0.0422, 0] }).add('fuseWire', sphere(0.0015, 12, 8), { at: [0.0024, 0.0418, 0] });
  bad.add('soot', plane(0.022, 0.017), { at: [0, 0.0415, T / 2 - 0.0002] }).add('soot', plane(0.022, 0.017), { at: [0, 0.0415, -T / 2 + 0.0002], rot: [0, Math.PI, 0] });
  const lab = P('label', { ao: false });
  lab.add('labelTen', plane(0.017, 0.011), { at: [0, 0.0283, T / 2 + 0.0004] }).add('labelTen', plane(0.017, 0.0085), { at: [0, 0.0519, 0], rot: [-X, 0, 0] });
  return [body, legs, ok, bad, lab];
}

/* ------------------------------------------------------------------ Fusible link */
export function fusibleLink(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`fusibleLink_${n}`, o);
  const seg = final ? 4 : 2;
  const body = P('body', { occlude: false });
  body.add('flBody', slab(shape(rrect(0.036, 0.05, 0.004, seg), [rrect(0.031, 0.045, 0.003, seg)]), 0.04, 0.0014), { at: [0, 0.03, 0] });
  body.add('flBody', slab(rrect(0.036, 0.05, 0.004, seg), 0.005, 0.001), { at: [0, 0.0115, 0] });
  for (const z of [-1, 1]) body.add('flBody', box(0.01, 0.022, 0.004, 0.001), { at: [0, 0.036, z * 0.0265] });
  const win = P('window', { occlude: false, ao: false });
  win.add('clearPlastic', slab(rrect(0.0325, 0.0465, 0.003, seg), 0.003, 0.0008), { at: [0, 0.0508, 0] });
  const t = P('terminals');
  for (const s of [-1, 1]) t.add('copper', box(0.02, 0.028, 0.0032, 0.0006), { at: [0, 0.004, s * 0.0145] }).add('copper', box(0.02, 0.026, 0.0036, 0.0008), { at: [0, 0.027, s * 0.0165] });
  const strip = (z0: number, z1: number): Geo => { // pita tembaga berbentuk S
    const n = 26, pts: V2[] = Array.from({ length: n }, (_, k) => { const u = k / (n - 1), z = lerp(z0, z1, u), full = (z + 0.015) / 0.03; return [z, 0.036 + 0.0075 * Math.sin(full * Math.PI * 2) ] as V2; });
    return loft(pts.map(([z, y]) => { const w = 0.0062 - 0.0034 * Math.exp(-((z / 0.004) ** 2)); return [[-w, y - 0.0008, z], [w, y - 0.0008, z], [w, y + 0.0008, z], [-w, y + 0.0008, z]] as V3[]; }), { capStart: true, capEnd: true, angle: 50 });
  };
  const ok = P('elementOk'), bad = P('elementBlown');
  ok.add('copper', strip(-0.015, 0.015));
  bad.add('copper', strip(-0.015, -0.0042)).add('copper', strip(0.0048, 0.015)).add('copper', sphere(0.0026, 14, 10), { at: [0, 0.0282, -0.0038] }).add('copper', sphere(0.0021, 14, 10), { at: [0.001, 0.0438, 0.0046] });
  bad.add('soot', plane(0.029, 0.034), { at: [0, 0.0491, 0], rot: [-X, 0, 0] });
  const lab = P('label', { ao: false });
  lab.add('labelMain', plane(0.03, 0.013), { at: [0.0183, 0.026, 0], rot: [0, X, 0] });
  return [body, win, t, ok, bad, lab];
}

/* ------------------------------------------------------------------ Relay 4 kaki */
/** Engsel jangkar relay (koordinat lokal), dipakai juga oleh animasi. */
export const RELAY_HINGE: V3 = [-0.0172, 0.0486, 0];
export function relay(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`relay_${n}`, o);
  const seg = final ? 5 : 3, S = 0.062;
  const cover = P('cover', { occlude: false });
  cover.add('relayCover', slab(shape(rrect(S, S, 0.006, seg), [rrect(S - 0.005, S - 0.005, 0.0045, seg)]), 0.052, 0.0008), { at: [0, 0.036, 0] });
  cover.add('relayCover', slab(rrect(S, S, 0.006, seg), 0.0045, 0.0018, 2), { at: [0, 0.0626, 0] });
  for (const x of [-1, 1]) cover.add('relayCover', box(0.0025, 0.02, 0.012, 0.0008), { at: [x * (S / 2 + 0.0004), 0.02, 0] });
  const base = P('base');
  base.add('blackPlastic', slab(rrect(S - 0.001, S - 0.001, 0.006, seg), 0.0085, 0.0014), { at: [0, 0.0052, 0] });
  base.add('blackPlastic', slab(rrect(S - 0.0065, S - 0.0065, 0.004, seg), 0.004, 0.0008), { at: [0, 0.011, 0] });
  // Kaki: 85/86 (koil), 30/87 (kontak)
  const pins = P('pins');
  const leg = (x: number, z: number, along: boolean, mat: string) => pins.add(mat, extrude(roundPoly([[-0.0045, 0.002], [-0.003, 0], [0.003, 0], [0.0045, 0.002], [0.0045, 0.026], [-0.0045, 0.026]], 0.0006, 2), 0.0018, 0.0003), { at: [x, -0.0245, z], rot: [0, along ? X : 0, 0] });
  leg(-0.0205, 0, true, 'tin'); leg(0.0205, 0, true, 'tin'); leg(0, 0.0205, false, 'tin'); leg(0, -0.0205, false, 'tin');
  // Kumparan: inti besi, bobin, lilitan
  const coil = P('coil');
  coil.add('steel', cyl(0.0058, 0.0345, 28, 0.0006), { at: [0.0035, 0.0302, 0] }).add('steel', cyl(0.0088, 0.0022, 32, 0.0005), { at: [0.0035, 0.0466, 0] });
  for (const y of [0.0146, 0.0438]) coil.add('nylon', slab(rrect(0.0285, 0.0285, 0.005, seg), 0.0022, 0.0006), { at: [0.0035, y, 0] });
  const wind = P('winding');
  for (const [r, off] of [[0.0092, 0], [0.0109, 0.5], [0.0126, 0]] as V2[]) wind.add('copperWire', xf(helix(r, 0.00088, final ? 15 : 12, 0.0262, final ? 26 : 16, final ? 7 : 5), { rot: [0, off * Math.PI, 0] }), { at: [0.0035, 0.0292, 0] });
  wind.add('copperWire', tube([[0.0035, 0.0165, 0.0126], [0.002, 0.015, 0.018], [0, 0.0135, 0.0205]], 0.0009, 12, 6)).add('copperWire', tube([[0.0035, 0.0165, -0.0126], [0.002, 0.015, -0.018], [0, 0.0135, -0.0205]], 0.0009, 12, 6));
  // Rangka (yoke) L
  const yoke = P('yoke');
  yoke.add('steel', box(0.0032, 0.0355, 0.022, 0.0008), { at: [-0.0165, 0.0303, 0] }).add('steel', box(0.031, 0.0026, 0.022, 0.0007), { at: [-0.0025, 0.0133, 0] });
  // Jangkar bergerak + bilah kontak
  const arm = P('armature', { pivot: RELAY_HINGE });
  arm.add('steelBlue', box(0.0315, 0.0024, 0.0205, 0.0007), { at: [-0.0028, 0.0502, 0] }).add('steelBlue', box(0.0024, 0.009, 0.0165, 0.0006), { at: [-0.0196, 0.0462, 0] });
  arm.add('brass', box(0.0185, 0.0011, 0.0105, 0.0003), { at: [0.0205, 0.0519, 0] }).add('contact', cyl(0.0033, 0.0022, 24, 0.0006), { at: [0.0252, 0.0506, 0] });
  const spring = P('spring');
  spring.add('steel', helix(0.0024, 0.00055, 8, 0.0155, 14, 6), { at: [-0.0232, 0.0345, 0] }).add('steel', box(0.0052, 0.0009, 0.004, 0.0002), { at: [-0.0208, 0.0262, 0] });
  // Kontak tetap ke kaki 87, dan kaki 30 ke rangka
  const fixed = P('fixed');
  fixed.add('brass', box(0.0013, 0.0338, 0.0095, 0.0003), { at: [0.0258, 0.0298, 0] }).add('brass', box(0.0085, 0.0012, 0.0095, 0.0003), { at: [0.0242, 0.0466, 0] }).add('contact', cyl(0.0033, 0.0022, 24, 0.0006), { at: [0.0252, 0.0481, 0] });
  fixed.add('brass', box(0.0012, 0.006, 0.0085, 0.0003), { at: [-0.0205, 0.0125, 0] });
  const lab = P('label', { ao: false });
  lab.add('labelRelay', plane(0.046, 0.034), { at: [0, 0.0352, S / 2 + 0.0004] }).add('labelRelayTop', plane(0.044, 0.044), { at: [0, 0.0651, 0], rot: [-X, 0, 0] });
  return [cover, base, pins, coil, wind, yoke, arm, spring, fixed, lab];
}

/* ------------------------------------------------------------------ Kotak sekring & relay */
/** Tata letak soket pada kotak (x, z), relatif pusat kotak. */
export const SOCKETS = {
  fusibleLink: [-0.092, 0.07], fuseHead: [-0.041, 0.074], fuseTail: [0.001, 0.074], fuseHlpLh: [0.043, 0.074], fuseHlpRh: [0.085, 0.074], relayHead: [-0.064, -0.038], relayTail: [0.026, -0.038],
} as const satisfies Record<string, V2>;
export function fuseBox(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`fuseBox_${n}`, o);
  const W = 0.262, D = 0.246, seg = final ? 5 : 3;
  const base = P('base');
  base.add('blackPlastic', slab(shape(rrect(W, D, 0.016, seg), [rrect(W - 0.009, D - 0.009, 0.012, seg)]), 0.085, 0.0018), { at: [0, 0.0425, 0] });
  base.add('blackPlastic', slab(rrect(W - 0.004, D - 0.004, 0.014, seg), 0.006, 0.0015), { at: [0, 0.003, 0] });
  base.add('blackPlastic', slab(shape(rrect(W + 0.008, D + 0.008, 0.019, seg), [rrect(W - 0.003, D - 0.003, 0.014, seg)]), 0.007, 0.0015), { at: [0, 0.066, 0] });
  for (const [x, z, r] of [[-0.08, D / 2 + 0.006, 0], [0.08, D / 2 + 0.006, 0], [W / 2 + 0.006, 0, X], [-W / 2 - 0.006, 0, X]] as V3[]) base.add('blackPlastic', box(0.034, 0.03, 0.008, 0.002), { at: [x, 0.055, z], rot: [0, r, 0] });
  // Panel soket: dek berlubang di bawah tiap komponen
  const holes: V2[][] = [];
  const cut = (x: number, z: number, w: number, d: number) => holes.push(rrect(w, d, 0.0025, 2, x, -z));
  for (const k of ['fuseHead', 'fuseTail', 'fuseHlpLh', 'fuseHlpRh'] as const) cut(SOCKETS[k][0], SOCKETS[k][1], 0.0355, 0.0125);
  cut(SOCKETS.fusibleLink[0], SOCKETS.fusibleLink[1], 0.0375, 0.0515);
  const extra: [number, number, string][] = [];
  for (let k = 0; k < 5; k++) extra.push([0.09 , -0.092 + k * 0.0235, ['fuseBlue', 'fuseYellow', 'fuseBrown', 'fuseBlue', 'fuseGreen'][k]]);
  for (const [x, z] of extra) cut(x, z, 0.0355, 0.0125);
  const deck = P('deck');
  deck.add('deck', slab(shape(rrect(W - 0.01, D - 0.01, 0.0115, seg), holes), 0.005, 0.0006), { at: [0, 0.046, 0] });
  const rim = (x: number, z: number, w: number, d: number, h: number) => deck.add('deck', slab(shape(rrect(w + 0.0045, d + 0.0045, 0.003, 2), [rrect(w, d, 0.002, 2)]), h, 0.0005), { at: [x, 0.0485 + h / 2, z] });
  for (const k of ['fuseHead', 'fuseTail', 'fuseHlpLh', 'fuseHlpRh'] as const) rim(SOCKETS[k][0], SOCKETS[k][1], 0.0355, 0.0125, 0.006);
  rim(SOCKETS.fusibleLink[0], SOCKETS.fusibleLink[1], 0.0375, 0.0515, 0.007);
  for (const k of ['relayHead', 'relayTail'] as const) rim(SOCKETS[k][0], SOCKETS[k][1], 0.065, 0.065, 0.005);
  for (let k = 0; k < 3; k++) deck.add('deck', box(0.0025, 0.009, 0.07, 0.0005), { at: [-0.0195 + k * 0.0895 - (k === 2 ? 0.028 : 0), 0.052, -0.038] });
  // Sekring lain (bukan bagian rangkaian headlamp) dibuat lebih kecil & redup sebagai konteks
  const other = P('others');
  for (const [x, z, m] of extra) other.add(m, extrude(roundPoly([[-0.0155, 0], [0.0155, 0], [0.0155, 0.009], [0.0142, 0.0105], [0.0142, 0.0225], [-0.0142, 0.0225], [-0.0142, 0.0105], [-0.0155, 0.009]], 0.001, 2), 0.0095, 0.001), { at: [x, 0.05, z] });
  other.add('blackPlastic', box(0.036, 0.034, 0.03, 0.002), { at: [-0.095, 0.066, -0.1] }).add('blackPlastic', box(0.036, 0.034, 0.03, 0.002), { at: [-0.05, 0.066, -0.1] }).add('grayPlastic', box(0.036, 0.034, 0.03, 0.002), { at: [-0.005, 0.066, -0.1] }).add('grayPlastic', box(0.036, 0.034, 0.03, 0.002), { at: [0.04, 0.066, -0.1] });
  // Tutup terbuka, engsel di sisi belakang
  const lid = P('lid', { pivot: [0, 0.07, -D / 2 - 0.004] });
  const lz = -D / 2 - 0.004;
  lid.add('blackPlastic', slab(shape(rrect(W + 0.006, D + 0.006, 0.018, seg), [rrect(W - 0.0, D - 0.0, 0.015, seg)]), 0.05, 0.0018), { at: [0, 0.096, 0] });
  lid.add('blackPlastic', slab(rrect(W + 0.006, D + 0.006, 0.018, seg), 0.0045, 0.002, 2), { at: [0, 0.1225, 0] });
  for (let k = -2; k <= 2; k++) lid.add('blackPlastic', box(0.004, 0.0025, D * 0.72, 0.0008), { at: [k * 0.045, 0.1255, 0] });
  for (const x of [-0.07, 0.07]) lid.add('blackPlastic', cyl(0.004, 0.03, 14), { at: [x, 0.071, lz], rot: [0, 0, X] });
  lid.add('labelLid', plane(0.215, 0.17), { at: [0, 0.1198, 0], rot: [X, 0, 0] });
  return [base, deck, other, lid];
}

/* ------------------------------------------------------------------ Sakelar kombinasi */
/** Sumbu tuas (lokal): tuas lampu menunjuk ke −x (kanan pengemudi). Poros naik-turun di dekat kolom. */
export const STALK_PIVOT: V3 = [-0.045, 0, 0];
export function comboSwitch(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`comboSwitch_${n}`, o);
  const lv = final ? 3 : 2;
  const shroud = P('shroud');
  shroud.add('dashPlastic', soft([ring([0, 0.004, -0.052], [0.05, 0, 0], [0, 0.046, 0], 0.86), ring([0, 0.002, -0.03], [0.057, 0, 0], [0, 0.052, 0], 0.86), ring([0, -0.004, 0.03], [0.056, 0, 0], [0, 0.056, 0], 0.86), ring([0, -0.008, 0.09], [0.047, 0, 0], [0, 0.05, 0], 0.86)], lv, 0.8));
  shroud.add('blackPlastic', box(0.108, 0.0016, 0.1, 0.0005), { at: [0, 0.0, 0.012] });
  shroud.add('blackPlastic', cyl(0.0125, 0.012, 28, 0.002), { at: [-0.05, -0.022, 0.012], rot: [0, 0, X] }).add('chromeDark', torus(0.0115, 0.0012, 8, 32), { at: [-0.0565, -0.022, 0.012], rot: [0, X, 0] });
  // Modul sakelar di balik penutup (terlihat saat diurai)
  const body = P('body');
  body.add('grayPlastic', slab(shape(rrect(0.088, 0.078, 0.01, 5), [disc(0.0225, 40)]), 0.026, 0.002), { at: [0, 0, 0], rot: [X, 0, 0] });
  body.add('grayPlastic', box(0.03, 0.036, 0.03, 0.003), { at: [-0.048, 0, 0] }).add('grayPlastic', box(0.03, 0.036, 0.03, 0.003), { at: [0.048, 0, 0] });
  body.add('blackPlastic', extrude(shape(rrect(0.052, 0.02, 0.003), [rrect(0.047, 0.015, 0.002)]), 0.018, 0.001), { at: [-0.012, -0.048, 0.004], rot: [X, 0, 0] });
  for (let k = 0; k < 5; k++) body.add('brass', box(0.0024, 0.014, 0.0044, 0.0004), { at: [-0.012 + (k - 2) * 0.0088, -0.05, 0.004] });
  // Tuas lampu
  const stalk = P('stalk', { pivot: STALK_PIVOT });
  stalk.add('blackPlastic', soft([ring([-0.045, 0, 0], [0, 0.0135, 0], [0, 0, 0.0105], 0.82), ring([-0.075, 0, 0], [0, 0.0115, 0], [0, 0, 0.0085], 0.82), ring([-0.105, 0.001, -0.002], [0, 0.0105, 0], [0, 0, 0.008], 0.82), ring([-0.119, 0.003, -0.004], [0, 0.0135, 0], [0, 0, 0.0122], 0.82), ring([-0.128, 0.003, -0.004], [0, 0.0142, 0], [0, 0, 0.0134], 0.82)], lv, 0.9));
  stalk.add('blackPlastic', soft([ring([-0.04, 0, 0], [0, 0.017, 0], [0, 0, 0.014], 0.8), ring([-0.052, 0, 0], [0, 0.0175, 0], [0, 0, 0.0145], 0.8), ring([-0.06, 0, 0], [0, 0.013, 0], [0, 0, 0.0105], 0.8)], lv));
  stalk.add('blackPlastic', cyl(0.0098, 0.056, 28, 0.0008), { at: [-0.139, 0.003, -0.004], rot: [0, 0, X] });
  stalk.add('blackPlastic', lathe([[0, 0], [0.0122, 0], [0.0136, 0.0012], [0.0137, 0.0075], [0.0125, 0.0115], [0.0085, 0.014], [0, 0.0148]], 36, 34), { at: [-0.1605, 0.003, -0.004], rot: [0, 0, X] });
  stalk.add('labelStalk', plane(0.036, 0.0145), { at: [-0.087, 0.002, -0.0112], rot: [0, Math.PI, 0] });
  // Cincin putar OFF–TAIL–HEAD
  const knob = P('ring', { pivot: [-0.144, 0.003, -0.004] });
  const kn: V2[] = [];
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2, r = 0.0133 + (k % 2 ? 0.0009 : 0); kn.push([Math.cos(a) * r, Math.sin(a) * r]); }
  knob.add('knobPlastic', extrude(kn, 0.03, 0.0016), { at: [-0.144, 0.003, -0.004], rot: [0, X, 0] });
  knob.add('white', box(0.012, 0.0022, 0.0012, 0.0003), { at: [-0.138, 0.003, -0.0183] });
  knob.add('labelKnob', plane(0.017, 0.011), { at: [-0.1505, 0.003, -0.0184], rot: [0, Math.PI, 0] });
  // Tuas wiper di sisi kiri kolom (konteks)
  const wiper = P('wiper');
  wiper.add('blackPlastic', soft([ring([0.045, 0, 0], [0, 0.0135, 0], [0, 0, 0.0105], 0.82), ring([0.08, 0, 0], [0, 0.011, 0], [0, 0, 0.0085], 0.82), ring([0.13, 0.002, -0.003], [0, 0.011, 0], [0, 0, 0.009], 0.82), ring([0.165, 0.004, -0.005], [0, 0.0125, 0], [0, 0, 0.0105], 0.82), ring([0.174, 0.0045, -0.0055], [0, 0.008, 0], [0, 0, 0.007], 0.82)], lv, 0.8));
  // Isi: cakram kontak putar (T, H, E) dan pasangan kontak dimmer (HL, HU)
  const rotor = P('rotor', { pivot: [-0.034, 0, 0] });
  const ringSeg = (a0: number, a1: number, r0: number, r1: number): V2[] => { const n = 18; return [...Array.from({ length: n }, (_, k) => { const a = lerp(a0, a1, k / (n - 1)) * DEG; return [Math.cos(a) * r1, Math.sin(a) * r1] as V2; }), ...Array.from({ length: n }, (_, k) => { const a = lerp(a1, a0, k / (n - 1)) * DEG; return [Math.cos(a) * r0, Math.sin(a) * r0] as V2; })]; };
  rotor.add('nylon', cyl(0.0205, 0.004, 48, 0.0008), { at: [-0.034, 0, 0], rot: [0, 0, X] }).add('nylon', cyl(0.0035, 0.018, 16, 0.0008), { at: [-0.041, 0, 0], rot: [0, 0, X] });
  for (const [a0, a1, r0, r1] of [[-40, 220, 0.006, 0.009], [60, 150, 0.0105, 0.0135], [100, 150, 0.015, 0.018]] as number[][]) rotor.add('copper', extrude(ringSeg(a0, a1, r0, r1), 0.0014, 0.0003), { at: [-0.0312, 0, 0], rot: [0, X, 0] });
  return [shroud, body, stalk, knob, wiper, rotor];
}

/* ------------------------------------------------------------------ Meter kombinasi */
export function meter(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`meter_${n}`, o);
  const N = final ? 64 : 36;
  const eight = (g: number): V2[] => { // dua lingkaran digabung badan tengah
    const o: V2[] = [];
    const r = 0.054 + g, cx = 0.069;
    for (let k = 0; k <= N / 2; k++) { const a = (-90 + (180 * k) / (N / 2)) * DEG; o.push([cx + Math.cos(a) * r, Math.sin(a) * r]); }
    for (let k = 0; k <= N / 2; k++) { const a = (90 + (180 * k) / (N / 2)) * DEG; o.push([-cx + Math.cos(a) * r, Math.sin(a) * r]); }
    return o;
  };
  const house = P('housing');
  house.add('dashPlastic', extrude(shape(eight(0.009), [eight(0.001)]), 0.034, 0.003, 2), { at: [0, 0.062, 0.004] });
  house.add('blackPlastic', extrude(eight(0.007), 0.03, 0.004), { at: [0, 0.062, -0.028] });
  house.add('grayPlastic', box(0.11, 0.05, 0.014, 0.003), { at: [0, 0.062, -0.048] }).add('blackPlastic', box(0.05, 0.02, 0.014, 0.002), { at: [0, 0.062, -0.058] });
  const face = P('face', { ao: false });
  const flat = extrude(eight(0.0012), 0.001); // UV planar untuk tekstur muka
  face.add('meterFace', { ...flat, uv: Array.from({ length: flat.p.length / 3 }, (_, k) => [(flat.p[k * 3] + 0.1255) / 0.251, (flat.p[k * 3 + 1] + 0.0565) / 0.113]).flat() }, { at: [0, 0.062, -0.0115] });
  for (const s of [-1, 1]) face.add('chromeDark', finish(torus(0.05, 0.0014, 8, N), 80), { at: [s * 0.069, 0.062, -0.0098] });
  const needle = (n: string, x: number) => {
    const p = P(n, { pivot: [x, 0.062, -0.0075] });
    p.add('needle', loft([[[-0.0018, -0.009, 0], [0.0018, -0.009, 0], [0.0018, -0.009, 0.0014], [-0.0018, -0.009, 0.0014]], [[-0.0013, 0.02, 0], [0.0013, 0.02, 0], [0.0013, 0.02, 0.0014], [-0.0013, 0.02, 0.0014]], [[-0.0005, 0.043, 0], [0.0005, 0.043, 0], [0.0005, 0.043, 0.001], [-0.0005, 0.043, 0.001]]], { capStart: true, capEnd: true }), { at: [x, 0.062, -0.008] });
    p.add('blackPlastic', cyl(0.0085, 0.005, 32, 0.0016), { at: [x, 0.062, -0.0055], rot: [X, 0, 0] });
    return p;
  };
  const hi = P('hiLamp', { ao: false });
  hi.add('hiIcon', plane(0.0185, 0.0145), { at: [0, 0.0885, -0.0104] });
  const glass = P('glass', { occlude: false, ao: false });
  glass.add('clearPlastic', extrude(eight(0.002), 0.0016, 0.0004), { at: [0, 0.062, 0.0125] });
  return [house, face, needle('needleL', -0.069), needle('needleR', 0.069), hi, glass];
}

/* ------------------------------------------------------------------ Titik massa */
export function ground(final: boolean): Part[] {
  const P = (n: string, o = {}) => new Part(`ground_${n}`, o);
  const seg = final ? 40 : 24;
  const plate = P('plate');
  plate.add('bayPaint', slab(rrect(0.062, 0.05, 0.006, 5), 0.004, 0.0012), { at: [0, 0.002, 0] }).add('bareSteel', cyl(0.0165, 0.0008, seg, 0.0002), { at: [0, 0.0043, 0] });
  const lug = (rot: number, y: number, p: Part) => {
    const t = (g: Geo): Geo => xf(g, { at: [0, y, 0], rot: [0, rot, 0] });
    p.add('tin', t(slab(shape([...Array.from({ length: 27 }, (_, k) => { const a = (22 + (316 * k) / 26) * DEG; return [Math.cos(a) * 0.0135, Math.sin(a) * 0.0135] as V2; }), [0.021, -0.005], [0.021, 0.005]], [disc(0.0066, 24)]), 0.0016, 0.0003)));
    p.add('tin', t(xf(pipe(0.0056, 0.0042, 0.014, 20, 0.0004), { at: [0.0275, 0.0042, 0], rot: [0, 0, X] }))).add('wireBlack', t(xf(cyl(0.0052, 0.02, 18, 0.001), { at: [0.0425, 0.0042, 0], rot: [0, 0, X] })));
  };
  const lugs = P('lugs');
  lug(0, 0.0056, lugs);
  const bolt = P('bolt');
  bolt.add('boltZinc', cyl(0.0098, 0.0064, 6, 0.0011), { at: [0, 0.0122, 0] }).add('boltZinc', cyl(0.0125, 0.0018, seg, 0.0005), { at: [0, 0.0082, 0] }).add('boltZinc', cyl(0.005, 0.02, 20, 0.0008), { at: [0, 0.0, 0] });
  const star: V2[] = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, r = k % 2 ? 0.0122 : 0.0146; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
  bolt.add('boltZinc', slab(shape(star, [disc(0.006, 20)]), 0.0011, 0.0002), { at: [0, 0.0071, 0] });
  // Kerak korosi (ditampilkan saat gangguan massa aktif)
  const crust = P('corrosion', { occlude: false });
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < (final ? 110 : 50); k++) { const a = rnd() * Math.PI * 2, r = 0.009 + rnd() * 0.0115, s = 0.0012 + rnd() * 0.0024; crust.add(k % 3 ? 'corrosion' : 'corrosionWhite', sphere(s, 8, 6), { at: [Math.cos(a) * r, 0.0052 + rnd() * 0.0045, Math.sin(a) * r], scale: [1, 0.62, 1] }); }
  return [plate, lugs, bolt, crust];
}

/* ------------------------------------------------------------------ Soket kabel 5 pin (pasangan konektor lampu) */
export function plug(final: boolean): Part[] {
  const p = new Part('plug_body');
  p.add('connGray', extrude(rrect(0.0395, 0.0145, 0.002), 0.026, 0.0012), { at: [0, 0, 0] }).add('connGray', box(0.046, 0.021, 0.012, 0.002), { at: [0, 0, -0.017] }).add('connGray', box(0.011, 0.0045, 0.03, 0.0012), { at: [0, 0.0118, -0.006] });
  for (let k = 0; k < 5; k++) p.add('sealRubber', cyl(0.0034, 0.008, final ? 16 : 10, 0.0008), { at: [(k - 2) * 0.0076, 0, -0.026], rot: [X, 0, 0] });
  return [p];
}

export const ALL = { battery, fuse, fusibleLink, relay, fuseBox, comboSwitch, meter, ground, plug };
export { join, sweepTube };
