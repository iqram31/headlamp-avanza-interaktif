/**
 * Bodi Avanza 1.5 G facelift 2019 (skala nyata, meter).
 * Titik asal: tanah di bawah as roda depan. Ukuran luar mengikuti spesifikasi publik
 * (P 4190 · L 1660 · T 1695 · jarak sumbu roda 2655 mm); lekuk bodi dimodelkan sendiri dari pengamatan foto.
 */
import { Part, clamp, join, lerp, smoothstep, table, v3 } from './kit.ts';
import type { V2, V3 } from './kit.ts';
import { components, compact, curve2, cut, dLine, ekey, evalAt, fitCage, lips, offset, pt, refine, sculpt, sdPoly, simplify, split, toDense, toGeo } from './surface.ts';
import type { Cage, Dense } from './surface.ts';

export const WHEEL = { r: 0.311, w: 0.185, x: 0.715, zf: 0, zr: -2.655, y: 0.311 };

/* ---------------- Garis denah (tampak atas), dari tengah depan ke tengah belakang ---------------- */
const ST: V2[] = [
  [0, 0.735], [0.22, 0.728], [0.42, 0.7], [0.57, 0.645], [0.685, 0.555], [0.765, 0.43], [0.805, 0.27], [0.822, 0.06], [0.828, -0.18],
  [0.83, -0.42], [0.83, -0.8], [0.83, -1.25], [0.83, -1.7], [0.828, -2.1], [0.824, -2.42], [0.818, -2.7], [0.8, -2.98], [0.755, -3.21],
  [0.66, -3.37], [0.48, -3.45], [0.24, -3.47], [0, -3.475],
];
const PLAN = curve2([[-0.22, 0.728], ...ST, [-0.24, -3.47]], 24).slice(24, 24 + 24 * 21 + 1);
const ARC = PLAN.reduce<number[]>((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - PLAN[i - 1][0], p[1] - PLAN[i - 1][1]) : 0); return a; }, []);
export const stationS = ST.map((_, k) => ARC[k * 24]);

/** Posisi sepanjang garis denah terdekat (meter dari tengah depan). */
export function sOf(xIn: number, z: number): number {
  const x = Math.abs(xIn);
  let best = 0, bd = Infinity;
  for (let i = 0; i < PLAN.length; i += 12) { const d = (PLAN[i][0] - x) ** 2 + (PLAN[i][1] - z) ** 2; if (d < bd) { bd = d; best = i; } }
  let s = 0; bd = Infinity;
  for (let i = Math.max(1, best - 13); i <= Math.min(PLAN.length - 1, best + 13); i++) {
    const [ax, az] = PLAN[i - 1], dx = PLAN[i][0] - ax, dz = PLAN[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
    if (d < bd) { bd = d; s = lerp(ARC[i - 1], ARC[i], t); }
  }
  return s;
}
/** Titik dan arah luar pada garis denah di posisi s. */
export function planAt(sIn: number): { x: number; z: number; nx: number; nz: number } {
  const s = Math.abs(sIn), sg = sIn < 0 ? -1 : 1;
  let i = 1;
  while (i < ARC.length - 1 && ARC[i] < s) i++;
  const t = clamp((s - ARC[i - 1]) / (ARC[i] - ARC[i - 1]), 0, 1);
  const a = PLAN[Math.max(0, i - 2)], b = PLAN[Math.min(PLAN.length - 1, i + 1)];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
  return { x: sg * lerp(PLAN[i - 1][0], PLAN[i][0], t), z: lerp(PLAN[i - 1][1], PLAN[i][1], t), nx: (sg * -dz) / l, nz: dx / l };
}

/* ---------------- Penampang ---------------- */
const TJ = [0, 0.12, 0.3, 0.48, 0.66, 0.82, 0.93, 1];
const FRONT = [0.065, 0.012, 0, 0, 0.008, 0.022, 0.042, 0.072];
const CORNER = [0.06, 0.01, 0, 0.002, 0.012, 0.034, 0.06, 0.092];
const SIDE = [0.05, 0.022, 0.01, 0.004, 0, 0.003, 0.016, 0.045];
const REAR = [0.05, 0.01, 0, 0.004, 0.02, 0.034, 0.045, 0.055];
const mixr = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t));
const SECT = [FRONT, FRONT, FRONT, mixr(FRONT, CORNER, 0.5), CORNER, CORNER, mixr(CORNER, SIDE, 0.5), mixr(CORNER, SIDE, 0.85), SIDE, SIDE, SIDE, SIDE, SIDE, SIDE, SIDE, SIDE, mixr(SIDE, REAR, 0.35), mixr(SIDE, REAR, 0.7), REAR, REAR, REAR, REAR];
const YB = [0.215, 0.213, 0.208, 0.205, 0.208, 0.222, 0.245, 0.258, 0.262, 0.262, 0.262, 0.262, 0.262, 0.264, 0.268, 0.275, 0.29, 0.305, 0.315, 0.32, 0.32, 0.32];
const YT = [0.862, 0.863, 0.868, 0.88, 0.902, 0.925, 0.945, 0.965, 0.983, 1.0, 1.01, 1.018, 1.028, 1.04, 1.052, 1.062, 1.072, 1.075, 1.07, 1.06, 1.055, 1.055];
/** Tinggi tepi atas (batas kap mesin / garis bahu) pada posisi s. */
export const topY = (s: number) => table(stationS.map((q, k) => [q, YT[k]] as V2), Math.abs(s));

function buildCage(): Cage {
  const c: Cage = { v: [], f: [], sharp: new Map() };
  type P2 = { r: number; l: number; p: V3 };
  const V = (p: V3): P2 => {
    const r = c.v.length;
    c.v.push(p);
    if (Math.abs(p[0]) < 1e-6) return { r, l: r, p };
    c.v.push([-p[0], p[1], p[2]]);
    return { r, l: r + 1, p };
  };
  const F = (a: P2, b: P2, d: P2, e: P2) => { c.f.push([a.r, b.r, d.r, e.r]); c.f.push([a.l, e.l, d.l, b.l]); };
  const S = (a: P2, b: P2, s: number) => { c.sharp.set(ekey(a.r, b.r), s); c.sharp.set(ekey(a.l, b.l), s); };

  // Sabuk bodi bawah
  const B: P2[][] = ST.map((_, k) => TJ.map((t, j) => {
    const q = planAt(stationS[k]), d = SECT[k][j];
    const x = k === 0 || k === 21 ? 0 : q.x - q.nx * d;
    return V([x, lerp(YB[k], YT[k], t), q.z - q.nz * d]);
  }));
  for (let k = 0; k < 21; k++) for (let j = 0; j < 7; j++) F(B[k][j], B[k + 1][j], B[k + 1][j + 1], B[k][j + 1]);

  // Kap mesin
  const hc: V3[] = [B[0][7].p, [0, 0.925, 0.505], [0, 0.975, 0.3], [0, 1.013, 0.08], [0, 1.041, -0.14], [0, 1.058, -0.33]];
  const cowl: V3[] = [hc[5], [0.22, 1.056, -0.345], [0.42, 1.049, -0.385], [0.6, 1.032, -0.442]];
  const H: P2[][] = [];
  for (let a = 0; a <= 4; a++) {
    H.push([]);
    for (let b = 0; b <= 5; b++) {
      if (b === 0) { H[a].push(B[a][7]); continue; }
      if (a === 4) { H[a].push(B[4 + b][7]); continue; }
      if (a === 0) { H[a].push(V(hc[b])); continue; }
      if (b === 5) { H[a].push(V(cowl[a])); continue; }
      const e = B[4 + b][7].p, m = hc[b], u = a / 4;
      const edgeZ = lerp(m[2], e[2], u * u);
      H[a].push(V([e[0] * Math.pow(u, 0.92), m[1] - (m[1] - e[1]) * Math.pow(u, 2.6), edgeZ]));
    }
  }
  for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) F(H[a][b], H[a + 1][b], H[a + 1][b + 1], H[a][b + 1]);
  for (let a = 0; a < 4; a++) S(H[a][5], H[a + 1][5], 2.4);

  // Rumah kaca: cincin kaca depan → samping → belakang
  const wc: V3[] = [hc[5], [0, 1.215, -0.55], [0, 1.405, -0.822], [0, 1.562, -1.06]];
  const ap: V3[] = [B[9][7].p, [0.738, 1.19, -0.72], [0.688, 1.385, -0.965], [0.63, 1.536, -1.195]];
  const base = [H[0][5], H[1][5], H[2][5], H[3][5], ...Array.from({ length: 13 }, (_, i) => B[9 + i][7])];
  const roofY = (z: number) => table([[-3.27, 1.54], [-3.09, 1.556], [-2.93, 1.572], [-2.7, 1.588], [-2.42, 1.597], [-2.1, 1.6], [-1.75, 1.594], [-1.5, 1.58], [-1.32, 1.56], [-1.19, 1.536]], z);
  const sideZ: V3[] = [[-0.93, -1.1, -1.32], [-1.29, -1.36, -1.5], [-1.7, -1.71, -1.76], [-2.1, -2.1, -2.12], [-2.42, -2.42, -2.42], [-2.7, -2.69, -2.68], [-2.985, -2.965, -2.92]];
  const rc: V3[] = [B[21][7].p, [0, 1.22, -3.4], [0, 1.42, -3.35], [0, 1.585, -3.265]];
  const dp: V3[] = [B[17][7].p, [0.702, 1.2, -3.175], [0.666, 1.39, -3.14], [0.615, 1.54, -3.075]];
  const G: P2[][] = base.map((q, g) => {
    const col = [q];
    for (let r = 1; r <= 3; r++) {
      let p: V3;
      if (g < 4) { const u = [0, 0.29, 0.56, 0.8][g]; p = [ap[r][0] * u, lerp(wc[r][1], ap[r][1], Math.pow(u, 2.3)), lerp(wc[r][2], ap[r][2], Math.pow(u, 2.3))]; if (g === 0) p[0] = 0; }
      else if (g === 4) p = ap[r];
      else if (g < 12) { const z = sideZ[g - 5][r - 1]; const y = r === 3 ? roofY(z) : q.p[1] + (roofY(z) - q.p[1]) * [0, 0.315, 0.665][r]; p = [[0, 0.757, 0.712, 0.652][r], y, z]; }
      else if (g === 12) p = dp[r];
      else { const u = [0.84, 0.6, 0.3, 0][g - 13]; p = [dp[r][0] * u, lerp(rc[r][1], dp[r][1], Math.pow(u, 2.4)), lerp(rc[r][2], dp[r][2], Math.pow(u, 3))]; }
      col.push(V(p));
    }
    return col;
  });
  for (let g = 0; g < 16; g++) for (let r = 0; r < 3; r++) F(G[g][r], G[g + 1][r], G[g + 1][r + 1], G[g][r + 1]);

  // Atap
  const tc: V2[] = [[1.562, -1.06], [1.626, -1.31], [1.662, -1.58], [1.682, -1.88], [1.69, -2.16], [1.689, -2.42], [1.676, -2.68], [1.646, -2.97], [1.585, -3.265]];
  const R: P2[][] = [];
  for (let a = 0; a <= 4; a++) {
    R.push([]);
    for (let b = 0; b <= 8; b++) {
      if (b === 0) { R[a].push(G[a][3]); continue; }
      if (b === 8) { R[a].push(G[16 - a][3]); continue; }
      if (a === 4) { R[a].push(G[4 + b][3]); continue; }
      const e = G[4 + b][3].p, u = a / 4;
      R[a].push(V([e[0] * u, tc[b][0] - (tc[b][0] - e[1]) * Math.pow(u, 2.3), lerp(tc[b][1], e[2], u * u)]));
    }
  }
  for (let a = 0; a < 4; a++) for (let b = 0; b < 8; b++) F(R[a][b], R[a + 1][b], R[a + 1][b + 1], R[a][b + 1]);
  return c;
}

/* ---------------- Garis wajah depan, koordinat (s, y) ---------------- */
const sym = (half: V2[]): V2[] => [...half, ...half.slice().reverse().filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y] as V2)];
/** Tepi atas lampu mengikuti celah kap mesin. */
const under = (list: number[], d = 0.012): V2[] => list.map((q) => [q, topY(q) + d]);

export const LAMP_UPPER: V2[] = [
  [0.458, 0.801], [0.584, 0.807], [0.731, 0.818], [0.87, 0.836], [0.98, 0.861], [1.06, 0.893], [1.125, 0.94], ...under([1.13, 1.05, 0.94, 0.88, 0.8, 0.731, 0.65, 0.584, 0.5, 0.443]),
];
export const LAMP_LOWER: V2[] = [[0.474, 0.777], [0.584, 0.784], [0.731, 0.795], [0.87, 0.812], [0.975, 0.835], [1.03, 0.855], [0.94, 0.806], [0.84, 0.775], [0.7, 0.744], [0.56, 0.713], [0.524, 0.708]];
const CHROME_BAND = sym([[0, 0.7], [0.052, 0.712], [0.082, 0.742], [0.112, 0.778], [0.18, 0.792], [0.31, 0.799], [0.444, 0.806], [0.429, topY(0.429) + 0.012], [0.3, topY(0.3) + 0.012], [0.15, topY(0.15) + 0.012], [0, topY(0) + 0.012]]);
const MOUTH = sym([
  [0, 0.688], [0.06, 0.699], [0.096, 0.732], [0.126, 0.762], [0.19, 0.774], [0.32, 0.78], [0.462, 0.786], [0.513, 0.706], [0.474, 0.627], [0.41, 0.505], [0.416, 0.468],
  [0.585, 0.455], [0.602, 0.47], [0.722, 0.612], [0.739, 0.572], [0.747, 0.39], [0.66, 0.372], [0.52, 0.352], [0.36, 0.344], [0, 0.34],
]);
const CHEEK: V2[] = [[0.505, 0.712], [0.6, 0.682], [0.672, 0.648], [0.728, 0.61], [0.602, 0.47], [0.585, 0.45], [0.41, 0.462], [0.4, 0.505], [0.465, 0.63]];
const CHEEK_CREASE = curve2([[0.505, 0.712], [0.6, 0.682], [0.672, 0.648], [0.728, 0.61]], 6);
const CHEEK_TRIM = curve2([[0.511, 0.702], [0.474, 0.627], [0.412, 0.506], [0.419, 0.474], [0.47, 0.4675]], 8);

/* ---------------- Kaca dan pintu, koordinat (z, y) ---------------- */
const DLO: V2[] = [[-0.6, 1.026], [-1.5, 1.036], [-2.36, 1.062], [-2.86, 1.094], [-3.045, 1.17], [-3.058, 1.262], [-2.945, 1.51], [-2.8, 1.532], [-2.36, 1.546], [-1.46, 1.524], [-1.29, 1.514], [-1.15, 1.476], [-0.955, 1.345], [-0.745, 1.168]];
const WINDOWS: V2[][] = [
  [[-0.665, 1.044], [-1.435, 1.053], [-1.435, 1.504], [-1.3, 1.498], [-1.165, 1.462], [-0.975, 1.334], [-0.775, 1.166]],
  [[-1.505, 1.054], [-2.275, 1.078], [-2.275, 1.528], [-1.505, 1.508]],
  [[-2.355, 1.081], [-2.855, 1.113], [-3.022, 1.182], [-3.034, 1.26], [-2.93, 1.492], [-2.8, 1.513], [-2.355, 1.528]],
];
const SHUT: V2[][] = [
  curve2([[-0.4, 0.2], [-0.395, 0.32], [-0.4, 0.7], [-0.42, 0.93], [-0.47, 0.99], [-0.6, 1.026]], 6),
  curve2([[-1.47, 0.312], [-1.47, 0.6], [-1.472, 1.04]], 4),
  curve2([[-2.1, 0.315], [-2.17, 0.42], [-2.255, 0.54], [-2.335, 0.67], [-2.372, 0.85], [-2.368, 1.07]], 8),
  [[-0.395, 0.312], [-1.47, 0.312], [-2.1, 0.315]],
  curve2([[-0.6, 1.026], [-0.715, 1.165], [-0.93, 1.355], [-1.14, 1.5], [-1.29, 1.542], [-1.46, 1.553], [-1.9, 1.566], [-2.36, 1.574]], 6),
  [[-1.465, 1.51], [-1.465, 1.556]],
  [[-2.36, 1.54], [-2.36, 1.574]],
];

const WIND: V2[] = sym([[0, 1.082], [0.3, 1.075], [0.5, 1.06], [0.655, 1.044], [0.69, 1.062], [0.668, 1.2], [0.62, 1.38], [0.588, 1.478], [0.545, 1.512], [0.3, 1.534], [0, 1.542]]);
const REARGLASS: V2[] = sym([[0, 1.12], [0.53, 1.124], [0.575, 1.165], [0.535, 1.45], [0.49, 1.492], [0, 1.515]]);
const TAILLAMP: V2[] = [[4.49, 1.05], [4.56, 1.085], [4.72, 1.092], [4.86, 1.085], [5.06, 1.078], [5.075, 1.0], [4.9, 0.985], [4.83, 0.94], [4.785, 0.83], [4.69, 0.81], [4.6, 0.88], [4.53, 0.985]];

export interface BodyResult { parts: Part[]; lampUpper: Dense[]; lampLower: Dense[]; surface: Surface }

/** Pencari titik pada permukaan bodi (sebelum dipotong), untuk menempelkan aksesori. */
export class Surface {
  readonly d: Dense;
  private readonly cell = new Map<string, number[]>();
  constructor(d: Dense) {
    this.d = d;
    for (let i = 0; i < d.p.length / 3; i++) {
      const k = Surface.key(d.p[i * 3], d.p[i * 3 + 1], d.p[i * 3 + 2]);
      const l = this.cell.get(k); if (l) l.push(i); else this.cell.set(k, [i]);
    }
  }
  private static key(x: number, y: number, z: number) { return `${Math.round(x / 0.08)},${Math.round(y / 0.08)},${Math.round(z / 0.08)}`; }
  /** Titik permukaan terdekat dari q. */
  near(q: V3): { p: V3; n: V3 } {
    let bi = 0, bd = Infinity;
    for (let r = 1; r <= 4 && bd === Infinity; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
      for (const i of this.cell.get(Surface.key(q[0] + a * 0.08, q[1] + b * 0.08, q[2] + c * 0.08)) ?? []) {
        const e = (this.d.p[i * 3] - q[0]) ** 2 + (this.d.p[i * 3 + 1] - q[1]) ** 2 + (this.d.p[i * 3 + 2] - q[2]) ** 2;
        if (e < bd) { bd = e; bi = i; }
      }
    }
    const n = pt(this.d.n, bi), p = pt(this.d.p, bi);
    return { p: v3.mad(q, n, v3.dot(v3.sub(p, q), n)), n };
  }
  /** Titik pada koordinat wajah/samping (s = jarak dari tengah depan, y = tinggi). */
  at(s: number, y: number): { p: V3; n: V3 } {
    const q = planAt(s);
    let r = this.near([q.x, y, q.z]);
    for (let k = 0; k < 4; k++) { const ds = Math.abs(s) - sOf(r.p[0], r.p[2]), sg = s < 0 ? -1 : 1; r = this.near([r.p[0] - q.nz * -ds * sg, y, r.p[2] - q.nx * ds * sg]); }
    return r;
  }
}

export function buildBody(quality: 'draft' | 'final'): BodyResult {
  const final = quality === 'final';
  const fine = final ? 0.004 : 0.008;
  // Satu titik dinilai oleh banyak garis potong; simpan hasil terakhirnya
  let lastP: V3 | null = null, lastS = 0;
  const S = (p: V3) => { if (p !== lastP) { lastP = p; lastS = sOf(p[0], p[2]); } return lastS; };
  const isSide = (p: V3, n: V3) => Math.abs(p[0]) > 0.52 && Math.abs(n[0]) > 0.35;
  /** Ubah selisih tinggi menjadi jarak di sepanjang permukaan miring. */
  const slope = (n: V3) => 1 / Math.max(0.34, Math.sqrt(1 - n[1] * n[1]));

  let m = toDense(fitCage(buildCage()), final ? 4 : 3);

  /* ---- Pahatan ---- */
  const character = curve2([[-0.3, 0.845], [-1.0, 0.872], [-1.8, 0.905], [-2.6, 0.945], [-3.05, 0.975]], 6).slice().reverse();
  const hoodCrease = curve2([[0.3, 0.66], [0.36, 0.4], [0.44, 0.1], [0.53, -0.2], [0.6, -0.42]], 6).slice().reverse().map(([a, b]) => [b, a] as V2);
  const inFront = (p: V3, n: V3) => p[2] > 0.15 && p[1] < 0.8 && n[2] > 0.05;
  const lipLine = curve2([[0, 0.282], [0.3, 0.286], [0.46, 0.3], [0.58, 0.335], [0.7, 0.372], [0.8, 0.362], [0.95, 0.34], [1.1, 0.325]], 6);
  m = refine(m, (p, n) => (inFront(p, n) ? Math.min(dLine(CHEEK_CREASE, S(p), p[1]), dLine(lipLine, S(p), p[1])) : 1), 0.05, 0.012, 2);
  m = sculpt(m, (p, n) => {
    const [x, y, z] = [Math.abs(p[0]), p[1], p[2]];
    let h = 0;
    if (isSide(p, n) && y < 1.0) {
      for (const wz of [WHEEL.zf, WHEEL.zr]) { const d = Math.hypot(z - wz, y - 0.325); if (d < 0.6) h += 0.014 * Math.exp(-(((d - 0.35) / 0.05) ** 2)); }
      const line = table(character, z), fade = smoothstep(-0.2, -0.6, z) * smoothstep(-3.1, -2.7, z), dy = y - line;
      h += fade * (0.0075 * Math.exp(-((dy / 0.024) ** 2)) - 0.006 * Math.exp(-(((dy + 0.066) / 0.048) ** 2)));
      h -= 0.006 * Math.exp(-(((y - 0.43) / 0.05) ** 2)) * smoothstep(-0.45, -0.6, z) * smoothstep(-2.25, -2.05, z);
    }
    if (inFront(p, n)) {
      const s = S(p);
      // Rusuk "taring" di atas pipi bemper: makin menonjol ke arah lampu kabut
      const grow = smoothstep(0.46, 0.7, s) * smoothstep(1.02, 0.78, s);
      h += 0.016 * grow * Math.exp(-((dLine(CHEEK_CREASE, s, y) / 0.055) ** 2)) * smoothstep(0.5, 0.6, y);
      h += 0.008 * Math.exp(-(((s - 0.79) / 0.05) ** 2)) * smoothstep(0.66, 0.54, y) * smoothstep(0.36, 0.44, y);
      // Bibir bemper: lipatan tegas yang naik ke arah sudut
      const ly = table(lipLine, s), e = y - ly;
      h += 0.017 * Math.exp(-((e / (e > 0 ? 0.02 : 0.042)) ** 2)) * smoothstep(1.12, 0.9, s);
    }
    if (n[1] > 0.55 && z > -0.45 && y > 0.86 && y < 1.08) {
      const d = x - table(hoodCrease, z);
      h += 0.007 * smoothstep(0.03, -0.04, d) * smoothstep(0.62, 0.45, z) * smoothstep(-0.44, -0.3, z);
    }
    return h;
  });

  /* ---- Fungsi garis potong ---- */
  const front = (poly: V2[]) => (p: V3, n: V3) => (p[2] > 0.02 && n[2] > -0.25 && p[1] < 0.98 ? sdPoly(poly, S(p), p[1]) : 0.5);
  const side = (poly: V2[]) => (p: V3, n: V3) => (isSide(p, n) ? sdPoly(poly, p[2], p[1]) : 0.5);
  const fArch = (p: V3) => (Math.abs(p[0]) > 0.45 ? Math.min(...[WHEEL.zf, WHEEL.zr].map((z) => Math.hypot(p[2] - z, p[1] - 0.325) - 0.352)) : 0.5);
  /** Batasi bentuk supaya tidak melewati celah kap mesin. */
  const below = (f: (p: V3, n: V3) => number) => (p: V3, n: V3) => { const d = f(p, n); return d > 0.1 ? d : Math.max(d, (p[1] - topY(S(p)) + 0.001) * slope(n)); };
  const fUpper = below(front(LAMP_UPPER)), fLower = front(LAMP_LOWER), fBand = below(front(CHROME_BAND)), fMouth = front(MOUTH), fCheek = front(CHEEK);
  const fTrim = (p: V3, n: V3) => (p[2] > 0.3 && n[2] > 0 && p[1] < 0.76 ? dLine(CHEEK_TRIM, S(p), p[1]) - 0.0055 : 0.5);
  const fWind = (p: V3, n: V3) => (n[2] > 0.15 && p[2] < -0.3 && p[2] > -1.35 && p[1] > 1.03 ? sdPoly(WIND, p[0], p[1]) : 0.5);
  const fRearG = (p: V3, n: V3) => (n[2] < -0.4 && p[2] < -3 ? sdPoly(REARGLASS, p[0], p[1]) : 0.5);
  const fDlo = side(DLO);
  const fTail = (p: V3) => (p[2] < -2.95 && p[1] > 0.7 && p[1] < 1.2 ? sdPoly(TAILLAMP, S(p), p[1]) : 0.5);
  const cowlLine: V2[] = curve2([[-0.4, -0.307], [-0.22, -0.272], [0, -0.26], [0.22, -0.272], [0.4, -0.307], [0.56, -0.362], [0.668, -0.418], [0.715, -0.46]], 6);
  const cowlHalf = cowlLine.filter(([a]) => a >= 0);
  const fCowl = (p: V3, n: V3) => (n[1] > 0.45 && p[1] > 0.98 && p[1] < 1.12 && p[2] < -0.1 && Math.abs(p[0]) < 0.69 ? p[2] - table(cowlHalf, Math.abs(p[0])) : 0.5);
  const hoodSide: V2[] = curve2([[0.739, 0.262], [0.738, 0.16], [0.732, 0.05], [0.726, -0.08], [0.717, -0.22], [0.702, -0.36], [0.668, -0.43]], 6);
  const fHoodGap = (p: V3, n: V3) => {
    let d = 0.5;
    if (p[2] > 0.2 && p[1] > 0.8 && p[1] < 0.98 && S(p) < 1.05) d = Math.min(d, Math.abs(p[1] - topY(S(p)) + 0.001) * slope(n));
    if (n[1] > 0.4 && p[2] > -0.5 && p[2] < 0.3 && p[1] > 0.88) d = Math.min(d, dLine(hoodSide, Math.abs(p[0]), p[2]) / Math.max(0.6, n[1]));
    if (n[1] > 0.2 && p[2] < -0.35 && p[2] > -0.6 && p[1] > 0.93 && p[1] < 1.06) d = Math.min(d, dLine([[0.665, -0.43], [0.76, -0.47], [0.86, -0.475]], Math.abs(p[0]), p[2]) / Math.max(0.5, Math.abs(n[1]))); // sambungan spakbor–pilar A
    return d;
  };
  const fDoor = (p: V3, n: V3) => (isSide(p, n) && p[1] < 1.6 ? Math.min(...SHUT.map((l) => dLine(l, p[2], p[1]))) : 0.5);
  const fuel: V2[] = [[-2.77, 0.815], [-2.93, 0.822], [-2.93, 0.985], [-2.77, 0.978]];
  const tailgate = curve2([[0.0, 0.6], [0.45, 0.602], [0.6, 0.62], [0.655, 0.72], [0.668, 0.95], [0.655, 1.15], [0.62, 1.4], [0.585, 1.53]], 8);
  const bumperR: V2[] = [[-2.95, 0.63], [-3.12, 0.655], [-3.35, 0.62]];
  const fRearGap = (p: V3, n: V3) => {
    let d = 0.5;
    if (n[2] < -0.3 && p[2] < -3.0) d = Math.min(d, dLine(tailgate, Math.abs(p[0]), p[1]));
    if (n[1] > 0.4 && p[2] < -3.12 && p[1] > 1.5) d = Math.min(d, Math.abs(p[2] + 3.2)); // tepi atas pintu belakang
    if (isSide(p, n) && p[2] < -2.9) d = Math.min(d, dLine(bumperR, p[2], p[1]));
    if (p[0] < -0.5 && n[0] < -0.4) d = Math.min(d, Math.abs(sdPoly(fuel, p[2], p[1])));
    return d;
  };
  const seam: V2[] = [[1.1, 0.94], [1.02, 0.85], [1.03, 0.78], [1.055, 0.69], [1.08, 0.6], [1.12, 0.45]]; // bemper–spakbor
  const fBumperF = (p: V3, n: V3) => (p[2] > 0.12 && isSide(p, n) && p[1] < 0.95 && p[1] > 0.5 ? dLine(seam, S(p), p[1]) : 0.5);
  const fDitch = (p: V3, n: V3) => (n[1] > 0.5 && p[2] < -1.18 && p[2] > -3.12 && p[1] > 1.45 ? Math.abs(Math.abs(p[0]) - table([[-3.12, 0.55], [-2.6, 0.578], [-1.7, 0.58], [-1.18, 0.553]], p[2])) - 0.006 : 0.5);

  const all = (p: V3, n: V3) => Math.min(
    Math.abs(fArch(p)), Math.abs(fUpper(p, n)), Math.abs(fLower(p, n)), Math.abs(fBand(p, n)), Math.abs(fMouth(p, n)), Math.abs(fCheek(p, n)), Math.abs(fTrim(p, n)), Math.abs(fWind(p, n)), Math.abs(fRearG(p, n)),
    Math.abs(fDlo(p, n)), Math.abs(fTail(p)), Math.abs(fCowl(p, n)), fHoodGap(p, n), fDoor(p, n), fRearGap(p, n), fBumperF(p, n), Math.abs(fDitch(p, n)),
  );
  m = refine(m, all, 0.006, fine, final ? 4 : 3);
  const surface = new Surface({ p: m.p.slice(), n: m.n.slice(), t: [] });

  /* ---- Pemotongan ---- */
  const parts: Part[] = [];
  const err = final ? 0.0004 : 0.0008;
  const R = 0.0032, GAP = 0.0016;
  const sub = (t: number[]): Dense => compact({ p: m.p, n: m.n, t });
  let rest = cut(m, m.t, evalAt(m, m.t, fArch))[1];
  const take = (f: (p: V3, n: V3) => number, cin: number, cout: number): Dense => {
    const val = evalAt(m, rest, f);
    const inside = cut(m, rest, val, -cin)[0];
    rest = cut(m, rest, val, cout)[1];
    return sub(inside);
  };
  const lines = (p: V3, n: V3) => Math.min(fHoodGap(p, n), fRearGap(p, n));
  take(lines, 0, GAP + R);
  const upper = take(fUpper, GAP + R * 0.6, GAP + R);
  const lower = take(fLower, GAP + R * 0.6, GAP + R);
  const band = take(fBand, GAP + R, GAP + R);
  const trim = take(fTrim, R * 0.5, GAP);
  take(fMouth, 0, R);
  const cheek = take(fCheek, 0.001, 0.002);
  const wind = take(fWind, GAP, GAP + R);
  const rearG = take(fRearG, GAP, GAP + R);
  const dlo = take(fDlo, GAP, GAP + R);
  const tail = take(fTail, GAP + R, GAP + R);
  const ditch = take(fDitch, 0, 0.0005);
  const cowl = take(fCowl, GAP, GAP + R);
  take((p, n) => Math.min(fDoor(p, n), fBumperF(p, n)), 0, GAP + R);

  // Panel cat: beri nama menurut letak
  const area = (d: Dense) => { let a = 0; for (let k = 0; k < d.t.length; k += 3) { const A = pt(d.p, d.t[k]); a += v3.len(v3.cross(v3.sub(pt(d.p, d.t[k + 1]), A), v3.sub(pt(d.p, d.t[k + 2]), A))) / 2; } return a; };
  const middle = (c: Dense): V3 => {
    const o: V3 = [0, 0, 0]; let w = 0;
    for (let k = 0; k < c.t.length; k += 3) { const A = pt(c.p, c.t[k]), B = pt(c.p, c.t[k + 1]), C = pt(c.p, c.t[k + 2]), q = v3.len(v3.cross(v3.sub(B, A), v3.sub(C, A))); w += q; for (let j = 0; j < 3; j++) o[j] += (q * (A[j] + B[j] + C[j])) / 3; }
    return v3.mul(o, 1 / w);
  };
  const groups = new Map<string, Dense[]>();
  for (const c of components(sub(rest))) {
    if (area(c) < 0.0006) continue;
    const [x, y, z] = middle(c);
    let name = 'panelRear';
    if (y > 0.88 && z > -0.3 && Math.abs(x) < 0.2) name = 'hood';
    else if (z > 0.3) name = 'bumperFront';
    else if (z > -0.42) name = 'fender';
    else if (z > -1.47 && y < 1.2) name = 'doorFront';
    else if (z > -2.3 && y < 1.1 && y > 0.4) name = 'doorRear';
    else if (z < -3.2 && Math.abs(x) < 0.2) name = y > 0.62 ? 'tailgate' : 'bumperRear';
    (groups.get(name) ?? groups.set(name, []).get(name)!).push(c);
  }
  const creaseLip = (p: V3) => (p[2] > 0.3 && p[1] < 0.74 && p[1] > 0.58 && dLine(CHEEK_CREASE, S(p), p[1]) < 0.012 ? 1 : 0);
  for (const [name, list] of groups) {
    const part = new Part(name, name === 'hood' ? { pivot: [0, 1.045, -0.4] } : {});
    const front = name === 'bumperFront' || name === 'hood' || name === 'fender';
    for (const c of list) {
      const s = simplify(c, front ? err : err * 1.6);
      part.add('paint', toGeo(s));
      part.add('edge', lips(s, name === 'bumperFront' ? (p) => R + 0.0035 * creaseLip(p) : R, name === 'hood' ? 0.02 : name === 'bumperFront' ? (p) => 0.014 + 0.03 * creaseLip(p) : 0.013, front ? 3 : 2, (p) => p[1] > 0.2));
      if (name === 'hood') { const inner = simplify(offset(c, -0.017), err * 4); part.add('hoodInner', { p: inner.p, n: inner.n.map((q) => -q), i: inner.t.flatMap((_, k, t) => (k % 3 === 0 ? [t[k], t[k + 2], t[k + 1]] : [])) }); }
    }
    parts.push(part);
  }

  // Pipi bemper: panel cekung di antara gril dan lampu kabut
  const cheeks = new Part('bumperCheek');
  for (const c of components(cheek)) {
    if (area(c) < 0.004) continue;
    const s = simplify(sculpt(c, (p) => -0.004 - 0.024 * smoothstep(0.5, 0.72, S(p)) * smoothstep(0.44, 0.6, p[1])), err);
    cheeks.add('paint', toGeo(s)).add('edge', lips(s, R, 0.016, 3));
  }
  parts.push(cheeks);

  const lampU = components(upper).filter((c) => area(c) > 0.004), lampL = components(lower).filter((c) => area(c) > 0.004);
  const trims = new Part('frontTrim');
  for (const c of [...components(band), ...components(trim)]) { if (area(c) < 0.0004) continue; const s = simplify(offset(c, 0.0015), err); trims.add('chrome', toGeo(s)); trims.add('chrome', lips(s, R, 0.014, 3)); }
  parts.push(trims);

  const glassF = new Part('glassFront', { occlude: false, ao: false }), glassR = new Part('glassRear', { occlude: false, ao: false }), black = new Part('blackTrim'), blackR = new Part('blackTrimRear');
  // Kaca depan & belakang: kaca menutup seluruh bukaan, bingkai hitam (frit) tepat di bawahnya
  const pane = (whole: Dense, f: (p: V3, n: V3) => number, border: number, g: Part, b: Part) => {
    const w = refine(whole, (p, n) => f(p, n) + border, 0.004, fine * 1.5, 2);
    g.add('glass', toGeo(simplify(offset(w, -0.003), err * 1.5)));
    b.add('frit', toGeo(simplify(offset(split(w, (p, n) => f(p, n) + border)[1], -0.006), err * 1.5)));
  };
  pane(wind, fWind, 0.03, glassF, black);
  pane(rearG, fRearG, 0.03, glassR, blackR);
  const fWinAll = (p: V3) => Math.min(...WINDOWS.map((w) => sdPoly(w, p[2], p[1])));
  const [sideGlass, sash] = split(refine(dlo, fWinAll, 0.004, fine * 1.2, 2), fWinAll);
  for (const c of components(sideGlass)) (middle(c)[2] > -1.46 ? glassF : glassR).add('glass', toGeo(simplify(offset(c, -0.0045), err * 1.5)));
  for (const half of split(sash, (p) => -1.47 - p[2])) { if (!half.t.length) continue; const s = simplify(offset(half, -0.0015), err * 1.5); const target = middle(half)[2] > -1.47 ? black : blackR; target.add('sash', toGeo(s)); target.add('sash', lips(s, 0.001, 0.006, 1)); }
  for (const c of components(cowl)) black.add('plastic', toGeo(simplify(offset(c, -0.006), err * 2)));
  for (const c of components(ditch)) if (area(c) > 0.0005) blackR.add('plastic', toGeo(simplify(offset(c, -0.002), err * 2)));
  parts.push(glassF, glassR, black, blackR);

  const tl = new Part('tailLamp');
  for (const c of components(tail)) { if (area(c) < 0.0006) continue; const s = simplify(offset(c, 0.004), err); tl.add('tailLamp', toGeo(s)); tl.add('tailLamp', lips(s, R * 1.5, 0.016, 2)); }
  parts.push(tl);
  return { parts, lampUpper: lampU, lampLower: lampL, surface };
}

export { join };
