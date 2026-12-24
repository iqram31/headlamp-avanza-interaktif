/**
 * Kit pemodelan prosedural untuk aset 3D (dijalankan di Node saat membuat aset, bukan di browser).
 * Semua ukuran dalam meter. Sumbu: +X kiri mobil (LH), +Y atas, +Z depan.
 */
import * as THREE from 'three';

export type V2 = [number, number];
export type V3 = [number, number, number];

/** Geometri mentah: posisi, normal, indeks, dan (opsional) UV untuk stiker/label. */
export interface Geo {
  p: number[];
  n: number[];
  i: number[];
  uv?: number[];
}

export interface Xf {
  at?: V3;
  rot?: V3; // radian, urutan XYZ
  scale?: number | V3;
}

export const DEG = Math.PI / 180;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const v3 = {
  add: (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a: V3) => Math.hypot(a[0], a[1], a[2]),
  norm: (a: V3): V3 => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix: (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};

/** Interpolasi linear tabel [x, y] yang terurut menaik di x. */
export function table(rows: V2[], x: number): number {
  if (x <= rows[0][0]) return rows[0][1];
  for (let k = 1; k < rows.length; k++) {
    if (x <= rows[k][0]) return lerp(rows[k - 1][1], rows[k][1], (x - rows[k - 1][0]) / (rows[k][0] - rows[k - 1][0]));
  }
  return rows[rows.length - 1][1];
}

/* ------------------------------------------------------------------ */
/* Operasi dasar                                                       */
/* ------------------------------------------------------------------ */

export function fromThree(bg: THREE.BufferGeometry): Geo {
  const p = Array.from(bg.getAttribute('position').array as ArrayLike<number>);
  const na = bg.getAttribute('normal');
  const n = na ? Array.from(na.array as ArrayLike<number>) : new Array(p.length).fill(0);
  const ix = bg.getIndex();
  const i = ix ? Array.from(ix.array as ArrayLike<number>) : Array.from({ length: p.length / 3 }, (_, k) => k);
  return { p, n, i };
}

export function xf(g: Geo, t: Xf = {}): Geo {
  const s = t.scale === undefined ? [1, 1, 1] : typeof t.scale === 'number' ? [t.scale, t.scale, t.scale] : t.scale;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...(t.at ?? [0, 0, 0])),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...((t.rot ?? [0, 0, 0]) as V3))),
    new THREE.Vector3(s[0], s[1], s[2]),
  );
  return xfm(g, m);
}

export function xfm(g: Geo, m: THREE.Matrix4): Geo {
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const v = new THREE.Vector3();
  const p = new Array<number>(g.p.length);
  const n = new Array<number>(g.n.length);
  for (let k = 0; k < g.p.length; k += 3) {
    v.set(g.p[k], g.p[k + 1], g.p[k + 2]).applyMatrix4(m);
    p[k] = v.x; p[k + 1] = v.y; p[k + 2] = v.z;
    v.set(g.n[k], g.n[k + 1], g.n[k + 2]).applyMatrix3(nm).normalize();
    n[k] = v.x; n[k + 1] = v.y; n[k + 2] = v.z;
  }
  const i = g.i.slice();
  if (m.determinant() < 0) for (let k = 0; k < i.length; k += 3) { const a = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = a; }
  return { p, n, i, uv: g.uv?.slice() };
}

export const mirrorX = (g: Geo) => xf(g, { scale: [-1, 1, 1] });
export const flip = (g: Geo): Geo => {
  const i = g.i.slice();
  for (let k = 0; k < i.length; k += 3) { const a = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = a; }
  return { p: g.p.slice(), n: g.n.map((x) => -x), i, uv: g.uv?.slice() };
};

export function join(...gs: Geo[]): Geo {
  const out: Geo = { p: [], n: [], i: [] };
  const anyUv = gs.some((g) => g.uv);
  if (anyUv) out.uv = [];
  for (const g of gs) {
    const b = out.p.length / 3;
    for (const x of g.p) out.p.push(x);
    for (const x of g.n) out.n.push(x);
    for (const x of g.i) out.i.push(x + b);
    if (anyUv) {
      if (g.uv) for (const x of g.uv) out.uv!.push(x);
      else for (let k = 0; k < (g.p.length / 3) * 2; k++) out.uv!.push(0);
    }
  }
  return out;
}

/**
 * Normal berbobot luas: sisi datar tetap datar dan tepi tumpul (chamfer) terlihat membulat halus.
 * Sudut antar-sisi yang lebih besar dari `angle` dibiarkan tajam.
 */
/** `planar`: bidang datar besar mengalahkan bevel kecil di tepinya, jadi permukaan rata tetap tampak rata. */
export function finish(g: Geo, angle = 42, power = 1.6, planar = false): Geo {
  const tol = 1e5;
  const weld = new Map<string, number>();
  const id = new Array<number>(g.p.length / 3);
  let count = 0;
  for (let k = 0; k < id.length; k++) {
    const key = `${Math.round(g.p[k * 3] * tol)},${Math.round(g.p[k * 3 + 1] * tol)},${Math.round(g.p[k * 3 + 2] * tol)}`;
    let w = weld.get(key);
    if (w === undefined) { w = count++; weld.set(key, w); }
    id[k] = w;
  }
  const fn: V3[] = [];
  const fw: number[] = [];
  const adj: number[][] = Array.from({ length: count }, () => []);
  const tris: number[] = [];
  for (let k = 0; k < g.i.length; k += 3) {
    const [a, b, c] = [g.i[k], g.i[k + 1], g.i[k + 2]];
    if (id[a] === id[b] || id[b] === id[c] || id[a] === id[c]) continue;
    const pa: V3 = [g.p[a * 3], g.p[a * 3 + 1], g.p[a * 3 + 2]];
    const e1 = v3.sub([g.p[b * 3], g.p[b * 3 + 1], g.p[b * 3 + 2]], pa);
    const e2 = v3.sub([g.p[c * 3], g.p[c * 3 + 1], g.p[c * 3 + 2]], pa);
    const cr = v3.cross(e1, e2);
    const l = v3.len(cr);
    if (l < 1e-14) continue;
    const f = fn.length;
    fn.push([cr[0] / l, cr[1] / l, cr[2] / l]);
    fw.push(Math.pow(l, power));
    adj[id[a]].push(f); adj[id[b]].push(f); adj[id[c]].push(f);
    tris.push(a, b, c);
  }
  if (planar) {
    const up = fn.map((_, f) => f), root = (f: number): number => { while (up[f] !== f) { up[f] = up[up[f]]; f = up[f]; } return f; };
    const edge = new Map<string, number>();
    for (let t = 0; t < tris.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = id[tris[t + e]], b = id[tris[t + ((e + 1) % 3)]], key = a < b ? `${a},${b}` : `${b},${a}`, f = t / 3, o = edge.get(key);
      if (o === undefined) edge.set(key, f); else if (v3.dot(fn[f], fn[o]) > 0.99995) up[root(f)] = root(o);
    }
    const area = new Array<number>(fn.length).fill(0);
    fw.forEach((w, f) => { area[root(f)] += Math.pow(w, 1 / power); });
    for (let f = 0; f < fw.length; f++) fw[f] = Math.pow(area[root(f)], power);
  }
  const cos = Math.cos(angle * DEG);
  const out: Geo = { p: [], n: [], i: [] };
  if (g.uv) out.uv = [];
  const made = new Map<string, number>();
  for (let t = 0; t < tris.length; t++) {
    const src = tris[t];
    const f = (t / 3) | 0;
    let nx = 0, ny = 0, nz = 0;
    for (const o of adj[id[src]]) {
      if (v3.dot(fn[f], fn[o]) < cos) continue;
      nx += fn[o][0] * fw[o]; ny += fn[o][1] * fw[o]; nz += fn[o][2] * fw[o];
    }
    const n = v3.norm([nx, ny, nz]);
    const uvk = g.uv ? `${g.uv[src * 2].toFixed(4)},${g.uv[src * 2 + 1].toFixed(4)}` : '';
    const key = `${id[src]}|${Math.round(n[0] * 60)},${Math.round(n[1] * 60)},${Math.round(n[2] * 60)}|${uvk}`;
    let v = made.get(key);
    if (v === undefined) {
      v = out.p.length / 3;
      out.p.push(g.p[src * 3], g.p[src * 3 + 1], g.p[src * 3 + 2]);
      out.n.push(n[0], n[1], n[2]);
      if (g.uv) out.uv!.push(g.uv[src * 2], g.uv[src * 2 + 1]);
      made.set(key, v);
    }
    out.i.push(v);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Primitif                                                            */
/* ------------------------------------------------------------------ */

/** Kotak dengan tepi tumpul; 44 segitiga tetapi terlihat membulat. */
export function box(w: number, h: number, d: number, c = Math.min(w, h, d) * 0.08): Geo {
  const a = w / 2, b = h / 2, e = d / 2;
  const r = Math.min(c, a * 0.98, b * 0.98, e * 0.98);
  const g: Geo = { p: [], n: [], i: [] };
  const at = new Map<string, number>();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const put = (ax: string, p: V3, n: V3) => { at.set(`${ax}${sx}${sy}${sz}`, g.p.length / 3); g.p.push(...p); g.n.push(...n); };
    put('x', [sx * a, sy * (b - r), sz * (e - r)], [sx, 0, 0]);
    put('y', [sx * (a - r), sy * b, sz * (e - r)], [0, sy, 0]);
    put('z', [sx * (a - r), sy * (b - r), sz * e], [0, 0, sz]);
  }
  const V = (ax: string, sx: number, sy: number, sz: number) => at.get(`${ax}${sx}${sy}${sz}`)!;
  const tri = (i: number, j: number, k: number) => {
    const P = (q: number): V3 => [g.p[q * 3], g.p[q * 3 + 1], g.p[q * 3 + 2]];
    const cr = v3.cross(v3.sub(P(j), P(i)), v3.sub(P(k), P(i)));
    const m: V3 = [g.n[i * 3] + g.n[j * 3] + g.n[k * 3], g.n[i * 3 + 1] + g.n[j * 3 + 1] + g.n[k * 3 + 1], g.n[i * 3 + 2] + g.n[j * 3 + 2] + g.n[k * 3 + 2]];
    if (v3.dot(cr, m) >= 0) g.i.push(i, j, k); else g.i.push(i, k, j);
  };
  const quad = (i: number, j: number, k: number, l: number) => { tri(i, j, k); tri(i, k, l); };
  for (const s of [-1, 1]) {
    quad(V('x', s, -1, -1), V('x', s, 1, -1), V('x', s, 1, 1), V('x', s, -1, 1));
    quad(V('y', -1, s, -1), V('y', 1, s, -1), V('y', 1, s, 1), V('y', -1, s, 1));
    quad(V('z', -1, -1, s), V('z', 1, -1, s), V('z', 1, 1, s), V('z', -1, 1, s));
    for (const t of [-1, 1]) {
      quad(V('x', s, t, -1), V('x', s, t, 1), V('y', s, t, 1), V('y', s, t, -1));
      quad(V('x', s, -1, t), V('x', s, 1, t), V('z', s, 1, t), V('z', s, -1, t));
      quad(V('y', -1, s, t), V('y', 1, s, t), V('z', 1, s, t), V('z', -1, s, t));
      for (const u of [-1, 1]) tri(V('x', s, t, u), V('y', s, t, u), V('z', s, t, u));
    }
  }
  return g;
}

/** Benda putar terhadap sumbu Y dari profil [r, y] (bawah → atas). */
export function lathe(profile: V2[], seg = 32, angle = 42): Geo {
  const g: Geo = { p: [], n: [], i: [] };
  const m = profile.length;
  for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2;
    for (const [r, y] of profile) { g.p.push(Math.sin(a) * r, y, Math.cos(a) * r); g.n.push(0, 0, 0); }
  }
  for (let k = 0; k < seg; k++) {
    const A = k * m, B = ((k + 1) % seg) * m;
    for (let j = 0; j < m - 1; j++) {
      if (profile[j][0] > 1e-7) g.i.push(A + j, B + j, B + j + 1);
      if (profile[j + 1][0] > 1e-7) g.i.push(A + j, B + j + 1, A + j + 1);
    }
  }
  return finish(g, angle);
}

/** Silinder sepanjang Y, bertepi tumpul. */
export function cyl(r: number, h: number, seg = 24, c = Math.min(r, h) * 0.12, r2 = r): Geo {
  const y = h / 2;
  return lathe([[0, -y], [r - c, -y], [r, -y + c], [r2, y - c], [r2 - c, y], [0, y]], seg);
}

/** Pipa/ring sepanjang Y. */
export function pipe(ro: number, ri: number, h: number, seg = 28, c = Math.min(ro - ri, h) * 0.12): Geo {
  const y = h / 2;
  return lathe([[ri, -y + c], [ri + c, -y], [ro - c, -y], [ro, -y + c], [ro, y - c], [ro - c, y], [ri + c, y], [ri, y - c], [ri, -y + c]], seg);
}

export function sphere(r: number, w = 20, h = 14): Geo { return fromThree(new THREE.SphereGeometry(r, w, h)); }
export function torus(R: number, r: number, radial = 10, seg = 48, arc = Math.PI * 2): Geo { return fromThree(new THREE.TorusGeometry(R, r, radial, seg, arc)); }

/* ---- Bentuk 2D ---- */

export function shape(points: V2[], holes: V2[][] = []): THREE.Shape {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
}

export function rrect(w: number, h: number, r: number, seg = 5, cx = 0, cy = 0): V2[] {
  const out: V2[] = [];
  const c: [number, number, number][] = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]];
  for (const [x, y, a0] of c) for (let k = 0; k <= seg; k++) {
    const a = (a0 + (90 * k) / seg) * DEG;
    out.push([cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r]);
  }
  return out;
}

export function disc(r: number, seg = 24, cx = 0, cy = 0): V2[] {
  return Array.from({ length: seg }, (_, k) => [cx + Math.cos((k / seg) * Math.PI * 2) * r, cy + Math.sin((k / seg) * Math.PI * 2) * r] as V2);
}

/** Bulatkan sudut poligon. `r` boleh satu angka atau per titik. */
export function roundPoly(pts: V2[], r: number | number[], seg = 6): V2[] {
  const out: V2[] = [];
  const n = pts.length;
  for (let k = 0; k < n; k++) {
    const p = pts[k], a = pts[(k + n - 1) % n], b = pts[(k + 1) % n];
    const rk = Array.isArray(r) ? r[k] : r;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ua: V2 = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub: V2 = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const ang = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1));
    const cut = Math.min(rk / Math.tan(ang / 2), la * 0.48, lb * 0.48);
    if (rk <= 0 || cut < 1e-5) { out.push(p); continue; }
    const s: V2 = [p[0] + ua[0] * cut, p[1] + ua[1] * cut], e: V2 = [p[0] + ub[0] * cut, p[1] + ub[1] * cut];
    for (let j = 0; j <= seg; j++) {
      const t = j / seg;
      out.push([lerp(lerp(s[0], p[0], t), lerp(p[0], e[0], t), t), lerp(lerp(s[1], p[1], t), lerp(p[1], e[1], t), t)]);
    }
  }
  return out;
}

/** Ekstrusi sepanjang Z (terpusat), tepi tumpul `bevel`. */
export function extrude(s: THREE.Shape | V2[], depth: number, bevel = 0, bevelSegments = 1, angle = 42): Geo {
  const sh = Array.isArray(s) ? shape(s) : s;
  const b = Math.min(bevel, depth * 0.49);
  const e = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments, curveSegments: 10, steps: 1 });
  e.translate(0, 0, -(depth - 2 * b) / 2);
  return finish(fromThree(e), angle, 1.6, true);
}

/** Bidang bertekstur (stiker/label) menghadap +Z, dengan UV. */
export function plane(w: number, h: number): Geo {
  return { p: [-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], i: [0, 1, 2, 0, 2, 3], uv: [0, 0, 1, 0, 1, 1, 0, 1] };
}

/* ---- Kabel, pegas, sapuan ---- */

export function curve(pts: V3[], closed = false, tension = 0.5): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), closed, 'catmullrom', tension);
}

export function tube(pts: V3[] | THREE.Curve<THREE.Vector3>, r: number, seg = 40, radial = 8, closed = false, caps = true): Geo {
  const c = Array.isArray(pts) ? curve(pts, closed) : pts;
  const g = fromThree(new THREE.TubeGeometry(c, seg, r, radial, closed));
  if (closed || !caps) return g;
  const out = [g];
  for (const t of [0, 1]) {
    const o = c.getPointAt(t), d = c.getTangentAt(t).multiplyScalar(t ? 1 : -1);
    const m = new THREE.Matrix4().compose(o, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1));
    out.push(xfm(lathe([[r, -r * 0.02], [r * 0.7, r * 0.22], [0, r * 0.3]], radial, 80), m));
  }
  return join(...out);
}

/** Pipa dengan radius berubah sepanjang lintasan (selang bergelombang, soket). */
export function sweepTube(pts: V3[], radius: (t: number) => number, seg = 80, radial = 14, angle = 60): Geo {
  const c = curve(pts);
  const fr = c.computeFrenetFrames(seg, false);
  const g: Geo = { p: [], n: [], i: [] };
  for (let k = 0; k <= seg; k++) {
    const o = c.getPointAt(k / seg), r = radius(k / seg), N = fr.normals[k], B = fr.binormals[k];
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
      g.p.push(o.x + N.x * x + B.x * y, o.y + N.y * x + B.y * y, o.z + N.z * x + B.z * y);
      g.n.push(0, 0, 0);
    }
  }
  for (let k = 0; k < seg; k++) for (let j = 0; j < radial; j++) {
    const a = k * radial + j, b = k * radial + ((j + 1) % radial), c2 = a + radial, d = b + radial;
    g.i.push(a, b, d, a, d, c2);
  }
  return finish(g, angle);
}

/** Lilitan (koil relay, pegas) sepanjang Y. */
export function helix(r: number, wire: number, turns: number, height: number, seg = 14, radial = 6): Geo {
  const pts: V3[] = [];
  const n = Math.round(turns * seg);
  for (let k = 0; k <= n; k++) {
    const a = (k / seg) * Math.PI * 2;
    pts.push([Math.cos(a) * r, (k / n - 0.5) * height, Math.sin(a) * r]);
  }
  return tube(pts, wire, n * 1, radial);
}

/** Hubungkan irisan-irisan (jumlah titik sama) menjadi permukaan. */
/** Arah permukaan diatur otomatis: benda tertutup menghadap ke luar, lembaran terbuka menghadap `face`. */
export function loft(sections: V3[][], o: { closed?: boolean; capStart?: boolean; capEnd?: boolean; angle?: number; face?: V3 } = {}): Geo {
  const closed = o.closed ?? true;
  const m = sections[0].length;
  const g: Geo = { p: [], n: [], i: [] };
  for (const s of sections) for (const q of s) { g.p.push(...q); g.n.push(0, 0, 0); }
  const last = closed ? m : m - 1;
  for (let k = 0; k < sections.length - 1; k++) for (let j = 0; j < last; j++) {
    const a = k * m + j, b = k * m + ((j + 1) % m), c = a + m, d = b + m;
    g.i.push(a, b, d, a, d, c);
  }
  const cap = (k: number, rev: boolean) => {
    const c = g.p.length / 3;
    const mid = sections[k].reduce<V3>((s, q) => v3.add(s, q), [0, 0, 0]);
    g.p.push(mid[0] / m, mid[1] / m, mid[2] / m); g.n.push(0, 0, 0);
    for (let j = 0; j < m; j++) { const a = k * m + j, b = k * m + ((j + 1) % m); if (rev) g.i.push(c, b, a); else g.i.push(c, a, b); }
  };
  if (o.capStart) cap(0, true);
  if (o.capEnd) cap(sections.length - 1, false);
  const at = (q: number): V3 => [g.p[q * 3], g.p[q * 3 + 1], g.p[q * 3 + 2]];
  let sign = 0;
  if (o.face) { for (let k = 0; k < g.i.length; k += 3) { const a = at(g.i[k]); sign += v3.dot(o.face, v3.cross(v3.sub(at(g.i[k + 1]), a), v3.sub(at(g.i[k + 2]), a))); } }
  else {
    // volume bertanda; ujung yang terbuka dianggap tertutup
    const all = g.i.slice();
    const lid = (k: number, rev: boolean) => { for (let j = 1; j < m - 1; j++) { const [a, b, c] = [k * m, k * m + j, k * m + j + 1]; if (rev) all.push(a, c, b); else all.push(a, b, c); } };
    if (!o.capStart) lid(0, true);
    if (!o.capEnd) lid(sections.length - 1, false);
    const c0 = at(0);
    for (let k = 0; k < all.length; k += 3) sign += v3.dot(v3.sub(at(all[k]), c0), v3.cross(v3.sub(at(all[k + 1]), c0), v3.sub(at(all[k + 2]), c0)));
  }
  if (sign < 0) for (let k = 0; k < g.i.length; k += 3) { const a = g.i[k + 1]; g.i[k + 1] = g.i[k + 2]; g.i[k + 2] = a; }
  return finish(g, o.angle ?? 42);
}

/* ------------------------------------------------------------------ */
/* Bagian & aset                                                       */
/* ------------------------------------------------------------------ */

export interface PartOpts {
  /** Titik putar/letak node (koordinat aset). */
  pivot?: V3;
  /** Ikut menghalangi cahaya saat menghitung bayangan celah (AO). Matikan untuk kaca/penutup. */
  occlude?: boolean;
  /** Hitung AO untuk bagian ini. */
  ao?: boolean;
  /** Batas kesalahan penyederhanaan jaring (meter). 0 = jangan disederhanakan. */
  simplify?: number;
}

export class Part {
  readonly prims = new Map<string, Geo[]>();
  readonly name: string;
  readonly opts: PartOpts;
  constructor(name: string, opts: PartOpts = {}) {
    this.name = name;
    this.opts = opts;
  }
  add(mat: string, g: Geo, t?: Xf): this {
    const list = this.prims.get(mat) ?? [];
    list.push(t ? xf(g, t) : g);
    this.prims.set(mat, list);
    return this;
  }
  /** Tambahkan pasangan kiri-kanan. */
  pair(mat: string, g: Geo, t?: Xf): this {
    const a = t ? xf(g, t) : g;
    return this.add(mat, a).add(mat, mirrorX(a));
  }
}
