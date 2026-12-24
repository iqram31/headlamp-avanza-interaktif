/**
 * Rakitan headlamp LED kiri. Bentuk luar diambil dari potongan permukaan bodi, isinya dimodelkan sendiri:
 * reflektor LO dan HI, papan LED, light guide lampu senja, sein, heatsink, driver, dan konektor 5 pin.
 * Tiap bagian menjadi node terpisah supaya bisa diurai (exploded view) dan dinyalakan sendiri-sendiri.
 */
import { Part, box, clamp, cyl, extrude, finish, lerp, loft, rrect, shape, smoothstep, tube, v3, xf } from './kit.ts';
import type { Geo, V2, V3 } from './kit.ts';
import { LAMP_UPPER, sOf, topY } from './car-body.ts';
import type { BodyResult, Surface } from './car-body.ts';
import { components, lips, loops, offset, pt, refine, simplify, split, toGeo } from './surface.ts';
import type { Dense } from './surface.ts';

/** Titik acuan rakitan pada mobil (dipakai juga oleh scene untuk kabel dan kamera). */
export const LAMP_PIVOT: V3 = [0.68, 0.86, 0.4];

const S = (p: V3) => sOf(p[0], p[2]);

/** Tepi patch sebagai cincin N titik berjarak sama. */
function rim(m: Dense, n: number): { p: V3; n: V3 }[] {
  const l = loops(m).sort((a, b) => b.ids.length - a.ids.length)[0];
  const P = l.ids.map((i) => pt(m.p, i)), N = l.ids.map((i) => pt(m.n, i));
  const acc = [0];
  for (let k = 1; k <= P.length; k++) acc.push(acc[k - 1] + v3.len(v3.sub(P[k % P.length], P[k - 1])));
  const total = acc[P.length];
  return Array.from({ length: n }, (_, j) => {
    const t = (j / n) * total;
    let k = 1; while (acc[k] < t) k++;
    const u = (t - acc[k - 1]) / (acc[k] - acc[k - 1] || 1);
    return { p: v3.mix(P[k - 1], P[k % P.length], u), n: v3.norm(v3.mix(N[k - 1], N[k % N.length], u)) };
  });
}

/** Dinding dalam yang mengikuti tepi lensa. */
function inner(r: { p: V3; n: V3 }[], levels: [number, number][], center: V3): Geo {
  const rows = levels.map(([deep, shrink]) => r.map((q) => { const c = v3.norm(v3.sub(center, q.p)); return v3.add(v3.mad(q.p, q.n, -deep * 0.5), [c[0] * shrink, c[1] * shrink, c[2] * shrink * 0.4 - deep * 0.5]); }));
  return loft(rows, { angle: 40, face: [0, 0, 1] });
}

interface Bowl { s: number; y: number; w: number; h: number; lean: number; rise: number }
const LO: Bowl = { s: 0.812, y: 0.8735, w: 0.112, h: 0.029, lean: 0.35, rise: 0.1 };
const HI: Bowl = { s: 0.588, y: 0.8455, w: 0.084, h: 0.0265, lean: 0.35, rise: 0.05 };

/** Bentuk jajaran genjang bersudut bulat pada koordinat (s, y). */
const bowlSdf = (b: Bowl, s: number, y: number): number => {
  const dy = y - b.y - (s - b.s) * b.rise, ds = s - b.s - dy * b.lean, r = 0.011;
  const qx = Math.abs(ds) - b.w + r, qy = Math.abs(dy) - b.h + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

/** Reflektor beraneka-segi: setiap petak sedikit melengkung sendiri. */
function reflector(sf: Surface, b: Bowl, cols: number, rows: number, face: number, deep: number, sub: number): Geo {
  const g: Geo = { p: [], n: [], i: [] };
  const at = (a: number, c: number): V3 => {
    const ds = a * (b.w + 0.004), dy = c * (b.h + 0.004);
    const q = sf.at(b.s + ds + dy * b.lean, b.y + dy + ds * b.rise);
    const base = v3.add(v3.mad(q.p, q.n, -face * 0.5), [0, 0, -face * 0.5]);
    const bowl = Math.pow(clamp(1 - Math.pow(Math.abs(a), 2.4), 0, 1), 0.75) * Math.pow(clamp(1 - Math.pow(Math.abs(c), 3), 0, 1), 0.7);
    return v3.add(base, [-(1 - Math.abs(a)) * 0.002, 0, -deep * bowl]);
  };
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const o = g.p.length / 3;
    const a0 = -1 + (2 * i) / cols, a1 = -1 + (2 * (i + 1)) / cols, c0 = -1 + (2 * j) / rows, c1 = -1 + (2 * (j + 1)) / rows;
    // sudut petak dari mangkuk; bagian tengah diangkat sedikit sehingga pantulannya pecah
    const P = [at(a0, c0), at(a1, c0), at(a1, c1), at(a0, c1)];
    for (let u = 0; u <= sub; u++) for (let v = 0; v <= sub; v++) {
      const x = u / sub, y = v / sub;
      const flat = v3.mix(v3.mix(P[0], P[1], x), v3.mix(P[3], P[2], x), y);
      const bulge = 0.0042 * (1 - (2 * x - 1) ** 2) * (1 - (2 * y - 1) ** 2);
      g.p.push(flat[0], flat[1], flat[2] + bulge); g.n.push(0, 0, 0);
    }
    for (let u = 0; u < sub; u++) for (let v = 0; v < sub; v++) { const k = o + u * (sub + 1) + v; g.i.push(k, k + sub + 1, k + sub + 2, k, k + sub + 2, k + 1); }
  }
  // tiap petak halus sendiri, batas antarpetak tajam
  return smoothPatches(g);
}
function smoothPatches(g: Geo): Geo {
  const n = new Array<number>(g.p.length).fill(0);
  for (let k = 0; k < g.i.length; k += 3) {
    const [a, b, c] = [pt(g.p, g.i[k]), pt(g.p, g.i[k + 1]), pt(g.p, g.i[k + 2])];
    const cr = v3.cross(v3.sub(b, a), v3.sub(c, a));
    for (const i of [g.i[k], g.i[k + 1], g.i[k + 2]]) for (let j = 0; j < 3; j++) n[i * 3 + j] += cr[j];
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; for (let j = 0; j < 3; j++) n[i + j] /= l; }
  let z = 0; for (let i = 2; i < n.length; i += 3) z += n[i];
  if (z < 0) { for (let i = 0; i < n.length; i++) n[i] = -n[i]; for (let k = 0; k < g.i.length; k += 3) { const a = g.i[k + 1]; g.i[k + 1] = g.i[k + 2]; g.i[k + 2] = a; } }
  return { p: g.p, n, i: g.i };
}

/** Titik-titik penting untuk kabel dan sorot lampu; disimpan ke src/three/kit/anchors.json. */
export interface LampAnchors { pivot: V3; connector: V3; lo: V3; hi: V3; back: V3 }

export function buildHeadlamp(body: BodyResult, final: boolean): { parts: Part[]; anchors: LampAnchors } {
  const sf = body.surface;
  const left = (l: Dense[]) => l.find((d) => d.p[0] > 0)!;
  const up = left(body.lampUpper), low = left(body.lampLower);
  const err = final ? 0.00035 : 0.0008;
  const pivot = LAMP_PIVOT;
  const P = (name: string, o: ConstructorParameters<typeof Part>[1] = {}) => new Part(name, { pivot, ...o });
  const parts: Part[] = [];

  /* Lensa polikarbonat bening */
  const lens = P('lampLens', { occlude: false, ao: false });
  for (const d of [up, low]) { const s = simplify(offset(d, 0.0012), err); lens.add('lens', toGeo(s)).add('lensEdge', lips(s, 0.0035, 0.02, 3)); }
  parts.push(lens);

  /* Bezel: pelat depan berlubang untuk dua ruang reflektor */
  const bezel = P('lampBezel');
  const N = final ? 120 : 72;
  const ru = rim(up, N), rl = rim(low, final ? 90 : 56);
  const mid = (r: { p: V3 }[]): V3 => v3.mul(r.reduce<V3>((a, q) => v3.add(a, q.p), [0, 0, 0]), 1 / r.length);
  const cu = mid(ru), cl = mid(rl);
  const DEEP = 0.036;
  bezel.add('lampBlack', inner(ru, [[0.004, 0.002], [0.016, 0.0045], [DEEP, 0.0055]], cu));
  const holes = (p: V3) => Math.min(bowlSdf(LO, S(p), p[1]), bowlSdf(HI, S(p), p[1]));
  // pelat = permukaan lensa yang digeser ke dalam (nilai s,y dihitung sebelum digeser)
  const fineUp = refine(up, holes, 0.003, final ? 0.003 : 0.006, 3);
  const plate = split(fineUp, holes)[1];
  const push = (d: Dense, deep: number): Dense => ({ p: d.p.map((x, k) => x - d.n[k] * deep * 0.5 - (k % 3 === 2 ? deep * 0.5 : 0)), n: d.n, t: d.t });
  bezel.add('lampBlack', toGeo(simplify(push(plate, DEEP), err)));
  // bibir krom di sekeliling tiap ruang
  for (const b of [LO, HI]) {
    const ringD = split(split(fineUp, (p) => bowlSdf(b, S(p), p[1]) - 0.0055)[0], (p) => bowlSdf(b, S(p), p[1]) + 0.0005)[1];
    const c = components(ringD)[0];
    const s = simplify(push(c, DEEP - 0.0035), err);
    bezel.add('chrome', toGeo(s)).add('chrome', lips(s, 0.0012, 0.012, 2));
  }
  // sirip hias di sudut luar
  for (let k = 0; k < 6; k++) { const s = 0.965 + k * 0.021, q = sf.at(s, lerp(0.887, 0.93, k / 5)); bezel.add('chromeDark', box(0.002, 0.03 - k * 0.0036, 0.02, 0.0006), { at: v3.add(v3.mad(q.p, q.n, -0.019), [0, 0, -0.012]), rot: [0, 0.5, -0.25] }); }
  parts.push(bezel);

  /* Reflektor */
  const sub = final ? 4 : 2;
  parts.push(P('lampReflLo').add('reflLo', reflector(sf, LO, 7, 3, DEEP - 0.001, 0.062, sub)));
  parts.push(P('lampReflHi').add('reflHi', reflector(sf, HI, 5, 3, DEEP - 0.001, 0.07, sub)));

  /* Papan LED: jembatan di tengah ruang, chip menyinari reflektor */
  const led = (name: string, mat: string, b: Bowl, chips: number, w: number) => {
    const part = P(name);
    const q = sf.at(b.s, b.y), o = v3.add(v3.mad(q.p, q.n, -DEEP * 0.5), [0, 0, -DEEP * 0.5 - 0.014]);
    const yaw = Math.atan2(q.n[0], q.n[2]) * 0.55, tilt: V3 = [0, yaw, b.rise * 0.8];
    const loc = (g: Geo, at: V3) => part.add.bind(part, mat, xf(xf(g, { at }), { at: o, rot: tilt }));
    part.add('lampBlack', xf(xf(box(w * 2 + 0.02, 0.0075, 0.034, 0.002), { at: [0, 0.0085, -0.012] }), { at: o, rot: tilt }));
    part.add('chromeDark', xf(xf(box(w * 2 + 0.021, 0.0018, 0.0015, 0.0004), { at: [0, 0.0085, 0.0052] }), { at: o, rot: tilt }));
    part.add('pcbWhite', xf(xf(box(w * 2 + 0.008, 0.0016, 0.022, 0.0003), { at: [0, 0.0042, -0.012] }), { at: o, rot: tilt }));
    for (let k = 0; k < chips; k++) loc(box(0.0065, 0.0022, 0.0065, 0.0005), [lerp(-w, w, chips > 1 ? k / (chips - 1) : 0.5), 0.0026, -0.008])();
    return part;
  };
  parts.push(led('lampLedLo', 'ledLo', LO, 4, 0.045), led('lampLedHi', 'ledHi', HI, 3, 0.03));

  /* Light guide lampu senja: batang akrilik sepanjang tepi bawah */
  const guide = P('lampGuide', { occlude: false });
  const low1 = LAMP_UPPER.slice(0, 6);
  const gp: V3[] = [];
  for (let k = 0; k <= 26; k++) {
    const u = k / 26, s = lerp(0.478, 1.07, u);
    let y = 0.82; for (let j = 1; j < low1.length; j++) if (s <= low1[j][0] || j === low1.length - 1) { y = lerp(low1[j - 1][1], low1[j][1], clamp((s - low1[j - 1][0]) / (low1[j][0] - low1[j - 1][0]), 0, 1)); break; }
    const q = sf.at(s, Math.min(y + 0.011, topY(s) - 0.012));
    gp.push(v3.add(v3.mad(q.p, q.n, -0.012), [0, 0, -0.008]));
  }
  guide.add('guide', tube(gp, 0.0042, final ? 60 : 30, 10));
  parts.push(guide);

  /* Lampu bawah: sein (bukan bagian dari rangkaian headlamp) */
  const turn = P('lampTurn');
  turn.add('lampBlack', inner(rl, [[0.004, 0.0015], [0.018, 0.003]], cl));
  const lowIn = push(low, 0.018);
  const flute: Geo = toGeo(refine(lowIn, () => 0, 1, final ? 0.0055 : 0.008, 3));
  for (let k = 0; k < flute.p.length; k += 3) { const s = sOf(flute.p[k], flute.p[k + 2]); flute.p[k + 2] -= 0.007 * Math.abs(Math.sin(s * 95)); }
  turn.add('reflTurn', finish(flute, 24));
  parts.push(turn);

  /* Rumah belakang */
  const house = P('lampHousing');
  const shell = (r: { p: V3; n: V3 }[], c: V3, lv: [number, number, number][]): V3[][] => lv.map(([deep, k, drop]) => r.map((q) => { const e = v3.mad(q.p, q.n, -Math.min(deep, 0.02) * 0.5); return [lerp(c[0] - 0.02, e[0], k) - deep * 0.12, lerp(c[1], e[1], k) + drop, Math.min(lerp(lerp(c[2], e[2], k), c[2], smoothstep(0.05, 0.13, deep)) - deep, q.p[2] - Math.min(deep, 0.045) * 0.9)] as V3; }));
  house.add('housing', loft(shell(ru, cu, [[0.0045, 1.0, 0], [0.03, 1.0, 0], [0.075, 0.95, 0], [0.105, 0.84, 0], [0.122, 0.62, 0], [0.124, 0.2, 0]]), { capEnd: true, angle: 34 }));
  house.add('housing', loft(shell(rl, cl, [[0.0045, 1.0, 0], [0.03, 0.98, 0], [0.06, 0.85, 0], [0.066, 0.3, 0]]), { capEnd: true, angle: 34 }));
  const back: V3 = [cu[0] - 0.036, cu[1] - 0.004, cu[2] - 0.124];
  for (let k = -3; k <= 3; k++) house.add('housing', box(0.0035, 0.05, 0.012, 0.001), { at: [back[0] + k * 0.034, back[1], back[2] + 0.0] });
  // telinga baut dudukan
  for (const s of [0.53, 0.98]) { const q = sf.at(s, topY(s) - 0.004), a: V3 = [q.p[0] - 0.03, q.p[1] - 0.034, q.p[2] - 0.075]; house.add('housing', box(0.045, 0.012, 0.06, 0.004), { at: a }).add('steel', cyl(0.008, 0.008, 6, 0.0012), { at: [a[0], a[1] + 0.009, a[2] - 0.012] }); }
  // penyetel arah sorot
  for (const dx of [-0.1, 0.085]) house.add('nylon', cyl(0.008, 0.03, 12), { at: [back[0] + dx, back[1] + 0.026, back[2] - 0.006], rot: [Math.PI / 2, 0, 0] });
  parts.push(house);

  /* Heatsink aluminium */
  const hs = P('lampHeatsink');
  const H: V3 = [back[0] - 0.034, back[1] + 0.004, back[2] - 0.012];
  hs.add('alu', box(0.082, 0.058, 0.007, 0.0015), { at: H });
  for (let k = -5; k <= 5; k++) hs.add('alu', box(0.0024, 0.056, 0.027, 0.0006), { at: [H[0] + k * 0.0076, H[1], H[2] - 0.016] });
  for (const [a, b] of [[-0.036, 0.024], [0.036, 0.024], [-0.036, -0.024], [0.036, -0.024]] as V2[]) hs.add('steel', cyl(0.0035, 0.004, 10), { at: [H[0] + a, H[1] + b, H[2] - 0.004], rot: [Math.PI / 2, 0, 0] });
  parts.push(hs);

  /* Driver LED */
  const dr = P('lampDriver');
  const D: V3 = [back[0] + 0.062, back[1] - 0.004, back[2] - 0.018];
  dr.add('aluDark', box(0.078, 0.052, 0.022, 0.003), { at: D });
  dr.add('aluDark', extrude(shape(rrect(0.07, 0.044, 0.004)), 0.003, 0.001), { at: [D[0], D[1], D[2] - 0.0125] });
  dr.add('label', xf(box(0.046, 0.026, 0.0008, 0.0002), { at: [D[0] - 0.006, D[1] + 0.002, D[2] - 0.0143] }));
  for (const [a, b] of [[-0.033, 0.02], [0.033, 0.02], [-0.033, -0.02], [0.033, -0.02]] as V2[]) dr.add('steel', cyl(0.003, 0.003, 10), { at: [D[0] + a, D[1] + b, D[2] - 0.0142], rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) dr.add('rubber', tube([[D[0] - 0.036, D[1] + s * 0.01, D[2]], [D[0] - 0.05, D[1] + s * 0.013, D[2] - 0.008], [H[0] + 0.044, H[1] + s * 0.012, H[2] + 0.002]], 0.0022, 14, 6));
  parts.push(dr);

  /* Konektor 5 pin */
  const con = P('lampConnector');
  const C: V3 = [D[0] + 0.006, D[1] - 0.042, D[2] - 0.004];
  con.add('conn', extrude(shape(rrect(0.046, 0.021, 0.0035), [rrect(0.041, 0.016, 0.0025)]), 0.024, 0.0012), { at: [C[0], C[1], C[2] - 0.006] });
  con.add('conn', box(0.046, 0.021, 0.006, 0.0015), { at: [C[0], C[1], C[2] + 0.007] });
  con.add('conn', box(0.012, 0.004, 0.014, 0.001), { at: [C[0], C[1] + 0.0122, C[2] - 0.008] });
  for (let k = 0; k < 5; k++) con.add('brass', box(0.0022, 0.0042, 0.02, 0.0004), { at: [C[0] + (k - 2) * 0.0076, C[1], C[2] - 0.004] });
  con.add('conn', box(0.022, 0.026, 0.012, 0.002), { at: [C[0], C[1] + 0.02, C[2] + 0.006] });
  parts.push(con);
  return { parts, anchors: { pivot, connector: [C[0], C[1], C[2] - 0.018], lo: sf.at(LO.s, LO.y).p, hi: sf.at(HI.s, HI.y).p, back } };
}
