/**
 * Permukaan bodi: subdivisi Catmull–Clark, pemotongan jaring dengan garis nat (SDF),
 * bibir panel membulat, dan penyederhanaan jaring.
 */
import { MeshoptSimplifier } from 'meshoptimizer';
import { clamp, v3 } from './kit.ts';
import type { Geo, V2, V3 } from './kit.ts';

/* ------------------------------------------------------------------ */
/* Catmull–Clark                                                       */
/* ------------------------------------------------------------------ */

export interface Cage {
  v: V3[];
  f: number[][];
  /** Ketajaman tepi (0 = halus). Kunci: indeks kecil × 1e7 + indeks besar. */
  sharp: Map<number, number>;
}

export const ekey = (a: number, b: number) => (a < b ? a * 1e7 + b : b * 1e7 + a);

export function ccStep(c: Cage): Cage {
  const nv = c.v.length;
  interface E { a: number; b: number; f: number[]; id: number; s: number }
  const edges = new Map<number, E>();
  const fp: V3[] = [];
  for (let f = 0; f < c.f.length; f++) {
    const q = c.f[f];
    let x = 0, y = 0, z = 0;
    for (const i of q) { x += c.v[i][0]; y += c.v[i][1]; z += c.v[i][2]; }
    fp.push([x / q.length, y / q.length, z / q.length]);
    for (let k = 0; k < q.length; k++) {
      const a = q[k], b = q[(k + 1) % q.length], key = ekey(a, b);
      let e = edges.get(key);
      if (!e) { e = { a, b, f: [], id: 0, s: c.sharp.get(key) ?? 0 }; edges.set(key, e); }
      e.f.push(f);
    }
  }
  const v: V3[] = new Array(nv);
  const ve: E[][] = Array.from({ length: nv }, () => []);
  const vf: number[][] = Array.from({ length: nv }, () => []);
  for (let f = 0; f < c.f.length; f++) for (const i of c.f[f]) vf[i].push(f);
  const sharp = new Map<number, number>();
  const ep: V3[] = [];
  let id = nv;
  for (const e of edges.values()) {
    e.id = id++;
    ve[e.a].push(e); ve[e.b].push(e);
    const m = v3.mix(c.v[e.a], c.v[e.b], 0.5);
    if (e.f.length < 2 || e.s >= 1) ep.push(m);
    else {
      const s = v3.mix(m, v3.mix(fp[e.f[0]], fp[e.f[1]], 0.5), 0.5);
      ep.push(e.s > 0 ? v3.mix(s, m, e.s) : s);
    }
  }
  for (let i = 0; i < nv; i++) {
    const P = c.v[i], n = ve[i].length;
    if (!n) { v[i] = P; continue; }
    const hard = ve[i].filter((e) => e.f.length < 2 || e.s > 0);
    const q: V3 = [0, 0, 0], r: V3 = [0, 0, 0];
    for (const f of vf[i]) { q[0] += fp[f][0]; q[1] += fp[f][1]; q[2] += fp[f][2]; }
    for (const e of ve[i]) { const o = c.v[e.a === i ? e.b : e.a]; r[0] += (P[0] + o[0]) / 2; r[1] += (P[1] + o[1]) / 2; r[2] += (P[2] + o[2]) / 2; }
    const nf = vf[i].length;
    const smooth: V3 = [0, 1, 2].map((k) => (q[k] / nf + (2 * r[k]) / n + (n - 3) * P[k]) / n) as V3;
    if (hard.length < 2) { v[i] = smooth; continue; }
    if (hard.length > 2) { v[i] = P; continue; }
    const [A, B] = hard.map((e) => c.v[e.a === i ? e.b : e.a]);
    const cr: V3 = [0, 1, 2].map((k) => (6 * P[k] + A[k] + B[k]) / 8) as V3;
    const s = Math.min(1, Math.min(...hard.map((e) => (e.f.length < 2 ? 1 : e.s))));
    v[i] = v3.mix(smooth, cr, s);
  }
  for (const e of edges.values()) if (e.s > 1) { sharp.set(ekey(e.a, e.id), e.s - 1); sharp.set(ekey(e.b, e.id), e.s - 1); }
  const f0 = id;
  const nf: number[][] = [];
  for (let f = 0; f < c.f.length; f++) {
    const q = c.f[f], m = q.length;
    for (let k = 0; k < m; k++) {
      const a = q[k], n1 = edges.get(ekey(a, q[(k + 1) % m]))!.id, p1 = edges.get(ekey(q[(k + m - 1) % m], a))!.id;
      nf.push([a, n1, f0 + f, p1]);
    }
  }
  return { v: v.concat(ep, fp), f: nf, sharp };
}

/** Geser titik kendali sampai permukaan akhir melewati titik-titik yang ditentukan. */
export function fitCage(c: Cage, iterations = 14): Cage {
  const target = c.v.map((p) => [...p] as V3);
  let cur: Cage = { v: c.v.map((p) => [...p] as V3), f: c.f, sharp: c.sharp };
  for (let it = 0; it < iterations; it++) {
    const lim = ccStep(ccStep(cur)).v;
    cur = { ...cur, v: cur.v.map((p, i) => [0, 1, 2].map((k) => p[k] + (target[i][k] - lim[i][k]) * 1.15) as V3) };
  }
  return cur;
}

/* ------------------------------------------------------------------ */
/* Jaring rapat                                                        */
/* ------------------------------------------------------------------ */

export interface Dense { p: number[]; n: number[]; t: number[] }

export function toDense(c: Cage, levels: number): Dense {
  let m = c;
  for (let k = 0; k < levels; k++) m = ccStep(m);
  const d: Dense = { p: m.v.flat(), n: [], t: [] };
  for (const [a, b, e, f] of m.f) d.t.push(a, b, e, a, e, f);
  d.n = normals(d.p, d.t);
  return d;
}

export function normals(p: number[], t: number[]): number[] {
  const n = new Array<number>(p.length).fill(0);
  for (let k = 0; k < t.length; k += 3) {
    const a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; }
  }
  for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
  return n;
}

export const pt = (a: number[], i: number): V3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];

/** Pahat: geser setiap titik sepanjang normal sejauh h(p, n). */
export function sculpt(m: Dense, h: (p: V3, n: V3) => number): Dense {
  const p = m.p.slice();
  for (let i = 0; i < p.length / 3; i++) {
    const n = pt(m.n, i), d = h(pt(m.p, i), n);
    if (d) { p[i * 3] += n[0] * d; p[i * 3 + 1] += n[1] * d; p[i * 3 + 2] += n[2] * d; }
  }
  return { p, n: normals(p, m.t), t: m.t };
}

/** Rapatkan jaring di dekat garis potong (|f| kecil) sampai panjang tepi < maxEdge. */
export function refine(m: Dense, f: (p: V3, n: V3) => number, reach: number, maxEdge: number, iterations = 3): Dense {
  const p = m.p.slice(), n = m.n.slice();
  const val: number[] = [];
  let t = m.t;
  for (let it = 0; it < iterations; it++) {
    for (let i = val.length; i < p.length / 3; i++) val.push(Math.abs(f(pt(p, i), pt(n, i))));
    let longest = 0;
    for (let k = 0; k < t.length; k += 3) for (let j = 0; j < 3; j++) {
      const A = t[k + j] * 3, B = t[k + ((j + 1) % 3)] * 3;
      longest = Math.max(longest, (p[A] - p[B]) ** 2 + (p[A + 1] - p[B + 1]) ** 2 + (p[A + 2] - p[B + 2]) ** 2);
    }
    const far = reach + Math.sqrt(longest);
    const mid = new Map<number, number>();
    const start = p.length, out: number[] = [];
    const get = (a: number, b: number): number => {
      const key = ekey(a, b), old = mid.get(key);
      if (old !== undefined) return old;
      const A = pt(p, a), B = pt(p, b), l = v3.len(v3.sub(A, B));
      let id = -1;
      if (l > maxEdge && Math.min(val[a], val[b]) < reach + l) {
        id = p.length / 3;
        const M = v3.mix(A, B, 0.5), NA = pt(n, a), NB = pt(n, b);
        const pa = v3.mad(M, NA, -v3.dot(v3.sub(M, A), NA)), pb = v3.mad(M, NB, -v3.dot(v3.sub(M, B), NB));
        p.push(...v3.mix(M, v3.mix(pa, pb, 0.5), 0.5));
        n.push(...v3.norm(v3.add(NA, NB)));
      }
      mid.set(key, id);
      return id;
    };
    for (let k = 0; k < t.length; k += 3) {
      let a = t[k], b = t[k + 1], c = t[k + 2];
      if (val[a] > far && val[b] > far && val[c] > far) { out.push(a, b, c); continue; }
      let ab = get(a, b), bc = get(b, c), ca = get(c, a);
      const cnt = (ab >= 0 ? 1 : 0) + (bc >= 0 ? 1 : 0) + (ca >= 0 ? 1 : 0);
      if (cnt === 0) { out.push(a, b, c); continue; }
      if (cnt === 3) { out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); continue; }
      const rot = () => { [a, b, c] = [b, c, a]; [ab, bc, ca] = [bc, ca, ab]; };
      if (cnt === 1) { while (ab < 0) rot(); out.push(a, ab, c, ab, b, c); }
      else { while (ca >= 0) rot(); out.push(b, bc, ab, a, ab, bc, a, bc, c); }
    }
    t = out;
    if (p.length === start) break;
  }
  return { p, n, t };
}

/** Nilai fungsi garis pada tiap titik yang dipakai segitiga `t`. */
export function evalAt(m: Dense, t: number[], f: (p: V3, n: V3) => number): Float64Array {
  const val = new Float64Array(m.p.length / 3).fill(NaN);
  for (const i of t) if (Number.isNaN(val[i])) val[i] = f(pt(m.p, i), pt(m.n, i));
  return val;
}

/** Potong daftar segitiga pada val = level; titik baru ditambahkan ke jaring yang sama. Hasil: [di bawah, di atas]. */
export function cut(m: Dense, t: number[], val: Float64Array, level = 0): [number[], number[]] {
  const lo: number[] = [], hi: number[] = [];
  const made = new Map<number, number>();
  const at = (i: number) => { const v = val[i] - level; return Math.abs(v) < 1e-9 ? 1e-9 : v; };
  const edge = (a: number, b: number) => {
    const key = ekey(a, b);
    let k = made.get(key);
    if (k === undefined) {
      const u = clamp(at(a) / (at(a) - at(b)), 0.0005, 0.9995);
      k = m.p.length / 3;
      m.p.push(...v3.mix(pt(m.p, a), pt(m.p, b), u));
      m.n.push(...v3.norm(v3.mix(pt(m.n, a), pt(m.n, b), u)));
      made.set(key, k);
    }
    return k;
  };
  for (let k = 0; k < t.length; k += 3) {
    let a = t[k], b = t[k + 1], c = t[k + 2];
    const sa = at(a) < 0, sb = at(b) < 0, sc = at(c) < 0;
    if (sa === sb && sb === sc) { (sa ? lo : hi).push(a, b, c); continue; }
    if (sa === sc) [a, b, c] = [b, c, a]; else if (sa === sb) [a, b, c] = [c, a, b]; // a sendirian di satu sisi
    const ab = edge(a, b), ac = edge(a, c);
    const one = at(a) < 0 ? lo : hi, two = one === lo ? hi : lo;
    one.push(a, ab, ac);
    two.push(ab, b, c, ab, c, ac);
  }
  return [lo, hi];
}

/** Potong jaring pada f = 0. Mengembalikan [bagian f < 0, bagian f > 0]. */
export function split(m: Dense, f: (p: V3, n: V3) => number): [Dense, Dense] {
  const w: Dense = { p: m.p.slice(), n: m.n.slice(), t: m.t };
  const [lo, hi] = cut(w, m.t, evalAt(w, m.t, f));
  return [compact({ p: w.p, n: w.n, t: lo }), compact({ p: w.p, n: w.n, t: hi })];
}

/** Pisahkan jaring menjadi komponen yang saling tersambung. */
export function components(m: Dense): Dense[] {
  const nv = m.p.length / 3;
  const par = Int32Array.from({ length: nv }, (_, i) => i);
  const find = (i: number) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (let k = 0; k < m.t.length; k += 3) { const a = find(m.t[k]), b = find(m.t[k + 1]), c = find(m.t[k + 2]); par[b] = a; par[c] = a; }
  const out = new Map<number, { d: Dense; map: Map<number, number> }>();
  for (let k = 0; k < m.t.length; k += 3) {
    const r = find(m.t[k]);
    let o = out.get(r);
    if (!o) { o = { d: { p: [], n: [], t: [] }, map: new Map() }; out.set(r, o); }
    for (let j = 0; j < 3; j++) {
      const i = m.t[k + j];
      let q = o.map.get(i);
      if (q === undefined) { q = o.d.p.length / 3; o.d.p.push(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]); o.d.n.push(m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2]); o.map.set(i, q); }
      o.d.t.push(q);
    }
  }
  return [...out.values()].map((o) => o.d).sort((a, b) => b.t.length - a.t.length);
}

/** Sederhanakan jaring; `err` = penyimpangan maksimum dalam meter. */
export function simplify(m: Dense, err: number, normalWeight = 0.6): Dense {
  if (m.t.length < 60) return m;
  const pos = new Float32Array(m.p), nor = new Float32Array(m.n);
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(m.t), pos, 3, nor, 3, [normalWeight * err * 40, normalWeight * err * 40, normalWeight * err * 40], null, 0, err, ['ErrorAbsolute']);
  return compact({ p: m.p, n: m.n, t: Array.from(idx) });
}

export function compact(m: Dense): Dense {
  const map = new Map<number, number>();
  const d: Dense = { p: [], n: [], t: [] };
  for (const i of m.t) {
    let q = map.get(i);
    if (q === undefined) { q = d.p.length / 3; map.set(i, q); d.p.push(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]); d.n.push(m.n[i * 3], m.n[i * 3 + 1], m.n[i * 3 + 2]); }
    d.t.push(q);
  }
  return d;
}

/** Tepi terbuka jaring sebagai rangkaian titik (indeks), searah segitiga. */
export function loops(m: Dense): { ids: number[]; closed: boolean }[] {
  const seen = new Map<number, number>();
  for (let k = 0; k < m.t.length; k += 3) for (let j = 0; j < 3; j++) { const key = ekey(m.t[k + j], m.t[k + ((j + 1) % 3)]); seen.set(key, (seen.get(key) ?? 0) + 1); }
  const next = new Map<number, number[]>();
  const hasPrev = new Set<number>();
  for (let k = 0; k < m.t.length; k += 3) for (let j = 0; j < 3; j++) {
    const a = m.t[k + j], b = m.t[k + ((j + 1) % 3)];
    if (seen.get(ekey(a, b)) === 1) { const l = next.get(a) ?? []; l.push(b); next.set(a, l); hasPrev.add(b); }
  }
  const out: { ids: number[]; closed: boolean }[] = [];
  const starts = [...next.keys()].sort((a, b) => (hasPrev.has(a) ? 1 : 0) - (hasPrev.has(b) ? 1 : 0));
  for (const s of starts) {
    while ((next.get(s)?.length ?? 0) > 0) {
      const ids = [s];
      let c = s, closed = false;
      for (;;) {
        const l = next.get(c);
        if (!l || !l.length) break;
        c = l.pop()!;
        if (c === s) { closed = true; break; }
        ids.push(c);
      }
      if (ids.length > 2) out.push({ ids, closed });
    }
  }
  return out;
}

/**
 * Bibir panel: tepi membulat radius r lalu turun sedalam `depth`.
 * `accept` menyaring titik tepi (mis. mengabaikan tepi bawah bodi).
 */
export function lips(m: Dense, radius: number | ((p: V3) => number), deep: number | ((p: V3) => number), steps = 3, accept: (p: V3) => boolean = () => true): Geo {
  const g: Geo = { p: [], n: [], i: [] };
  for (const { ids, closed } of loops(m)) {
    const n = ids.length;
    const rows = steps + 2;
    const ring: (number | -1)[] = [];
    for (let k = 0; k < n; k++) {
      const P = pt(m.p, ids[k]);
      if (!accept(P)) { ring.push(-1); continue; }
      const r = typeof radius === 'number' ? radius : radius(P), depth = typeof deep === 'number' ? deep : deep(P);
      const N = pt(m.n, ids[k]);
      const A = pt(m.p, ids[closed ? (k + n - 1) % n : Math.max(0, k - 1)]), B = pt(m.p, ids[closed ? (k + 1) % n : Math.min(n - 1, k + 1)]);
      const t1 = v3.norm(v3.sub(P, A)), t2 = v3.norm(v3.sub(B, P));
      const T = v3.norm(v3.add(v3.len(v3.sub(P, A)) > 1e-9 ? t1 : t2, v3.len(v3.sub(B, P)) > 1e-9 ? t2 : t1));
      const O = v3.norm(v3.cross(T, N));
      const w = clamp(1 / Math.sqrt(Math.max(0.2, (1 + clamp(v3.dot(t1, t2), -1, 1)) / 2)), 1, 1.6);
      ring.push(g.p.length / 3);
      for (let j = 0; j < rows; j++) {
        const th = (Math.min(j, steps) / steps) * (Math.PI / 2);
        const out = r * Math.sin(th) * w, down = j > steps ? depth : r * (1 - Math.cos(th));
        g.p.push(P[0] + O[0] * out - N[0] * down, P[1] + O[1] * out - N[1] * down, P[2] + O[2] * out - N[2] * down);
        g.n.push(...v3.norm(v3.add(v3.mul(N, Math.cos(th)), v3.mul(O, Math.sin(th)))));
      }
    }
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const a = ring[k], b = ring[(k + 1) % n];
      if (a < 0 || b < 0) continue;
      for (let j = 0; j < rows - 1; j++) g.i.push(a + j, a + j + 1, b + j + 1, a + j, b + j + 1, b + j);
    }
  }
  return g;
}

export const toGeo = (m: Dense): Geo => ({ p: m.p.slice(), n: m.n.slice(), i: m.t.slice() });

/** Geser seluruh jaring sepanjang normalnya. */
export function offset(m: Dense, d: number): Dense {
  return { p: m.p.map((x, k) => x + m.n[k] * d), n: m.n.slice(), t: m.t.slice() };
}

/* ------------------------------------------------------------------ */
/* Jarak bertanda 2D                                                   */
/* ------------------------------------------------------------------ */

function seg2(ax: number, ay: number, bx: number, by: number, x: number, y: number): number {
  const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const ex = x - ax - dx * t, ey = y - ay - dy * t;
  return ex * ex + ey * ey;
}

/** Jarak ke poligon tertutup; negatif di dalam. */
export function sdPoly(poly: V2[], x: number, y: number): number {
  let d = Infinity, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i];
    d = Math.min(d, seg2(ax, ay, bx, by, x, y));
    if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) inside = !inside;
  }
  return inside ? -Math.sqrt(d) : Math.sqrt(d);
}

/** Jarak ke garis terbuka. */
export function dLine(line: V2[], x: number, y: number): number {
  let d = Infinity;
  for (let i = 1; i < line.length; i++) d = Math.min(d, seg2(line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], x, y));
  return Math.sqrt(d);
}

/** Haluskan garis kendali menjadi kurva Catmull-Rom. */
export function curve2(pts: V2[], seg = 8, closed = false): V2[] {
  const n = pts.length, out: V2[] = [];
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)) as V2);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** Bentuk lunak: cincin-cincin titik kendali disambung, ditutup, lalu dihaluskan dengan subdivisi. */
export function soft(rings: V3[][], levels = 2, creaseCaps = 0, err = 0.0003): Geo {
  const c: Cage = { v: [], f: [], sharp: new Map() };
  const m = rings[0].length;
  for (const r of rings) for (const q of r) c.v.push(q);
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < m; j++) { const a = k * m + j, b = k * m + ((j + 1) % m); c.f.push([a, b, b + m, a + m]); }
  for (const [k, rev] of [[0, true], [rings.length - 1, false]] as [number, boolean][]) {
    const f = Array.from({ length: m }, (_, j) => k * m + j);
    c.f.push(rev ? f.reverse() : f);
    if (creaseCaps) for (let j = 0; j < m; j++) c.sharp.set(ekey(k * m + j, k * m + ((j + 1) % m)), creaseCaps);
  }
  // arah permukaan ke luar
  const d = toDense(c, levels);
  let vol = 0;
  for (let k = 0; k < d.t.length; k += 3) vol += v3.dot(pt(d.p, d.t[k]), v3.cross(pt(d.p, d.t[k + 1]), pt(d.p, d.t[k + 2])));
  if (vol < 0) { for (let k = 0; k < d.t.length; k += 3) { const a = d.t[k + 1]; d.t[k + 1] = d.t[k + 2]; d.t[k + 2] = a; } d.n = d.n.map((x) => -x); }
  return toGeo(simplify(d, err));
}

/** Cincin persegi bersudut (8 titik) untuk `soft`: pusat, setengah-lebar pada dua sumbu, dan kekotakan 0..1. */
export function ring(c: V3, u: V3, w: V3, k = 0.72): V3[] {
  return ([[1, 0], [k, k], [0, 1], [-k, k], [-1, 0], [-k, -k], [0, -1], [k, -k]] as V2[]).map(([a, b]) => v3.add(c, v3.add(v3.mul(u, a), v3.mul(w, b))));
}
