/**
 * Bayangan celah (ambient occlusion) dihitung per titik dengan ray casting, lalu disimpan sebagai warna vertex.
 * BVH ringkas buatan sendiri; pekerjaan dibagi ke beberapa worker.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import type { Geo, Part } from './kit.ts';

export interface AoOptions { dist: number; rays?: number; ground?: number; strength?: number }

interface Bvh { tri: Float32Array; box: Float32Array; link: Int32Array }
const share = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4));

function build(tris: Float32Array): Bvh {
  const n = tris.length / 9;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (tris[i * 9 + k] + tris[i * 9 + 3 + k] + tris[i * 9 + 6 + k]) / 3;
  const order = Uint32Array.from({ length: n }, (_, i) => i);
  const box = share(n * 12 + 12), link = new Int32Array(new SharedArrayBuffer((n * 4 + 4) * 4));
  let used = 0;
  const node = (from: number, to: number): number => {
    const id = used++;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    let a0 = Infinity, b0 = Infinity, d0 = Infinity, a1 = -Infinity, b1 = -Infinity, d1 = -Infinity;
    for (let i = from; i < to; i++) {
      const t = order[i] * 9, q = order[i] * 3;
      for (let k = 0; k < 9; k += 3) {
        const x = tris[t + k], y = tris[t + k + 1], z = tris[t + k + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      const x = c[q], y = c[q + 1], z = c[q + 2];
      if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < d0) d0 = z; if (z > d1) d1 = z;
    }
    box.set([x0, y0, z0, x1, y1, z1], id * 6);
    const ex = a1 - a0, ey = b1 - b0, ez = d1 - d0;
    const ax = ex > ey && ex > ez ? 0 : ey > ez ? 1 : 2;
    const mid = ax === 0 ? (a0 + a1) / 2 : ax === 1 ? (b0 + b1) / 2 : (d0 + d1) / 2;
    let m = from;
    if (to - from > 4) for (let i = from; i < to; i++) if (c[order[i] * 3 + ax] < mid) { const s = order[i]; order[i] = order[m]; order[m++] = s; }
    if (m === from || m === to) {
      if (to - from > 8) { order.subarray(from, to).sort((p, q) => c[p * 3 + ax] - c[q * 3 + ax]); m = (from + to) >> 1; }
      else { link[id * 2] = from; link[id * 2 + 1] = -(to - from); return id; }
    }
    node(from, m);
    link[id * 2] = 0;
    link[id * 2 + 1] = node(m, to);
    return id;
  };
  node(0, n);
  const tri = share(n * 9);
  for (let i = 0; i < n; i++) {
    const s = order[i] * 9, d = i * 9;
    for (let k = 0; k < 3; k++) { tri[d + k] = tris[s + k]; tri[d + 3 + k] = tris[s + 3 + k] - tris[s + k]; tri[d + 6 + k] = tris[s + 6 + k] - tris[s + k]; }
  }
  return { tri, box, link };
}

const stack = new Int32Array(128);
/** Jarak benturan terdekat (≤ far) atau −1. */
function hit(b: Bvh, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number): number {
  const { tri, box, link } = b;
  const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12);
  let best = far, found = false, sp = 0;
  stack[sp++] = 0;
  while (sp) {
    const id = stack[--sp], q = id * 6;
    const tx1 = (box[q] - ox) * ix, tx2 = (box[q + 3] - ox) * ix, ty1 = (box[q + 1] - oy) * iy, ty2 = (box[q + 4] - oy) * iy, tz1 = (box[q + 2] - oz) * iz, tz2 = (box[q + 5] - oz) * iz;
    const lo = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2), Math.min(tz1, tz2), 0), hi = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2), Math.max(tz1, tz2), best);
    if (lo > hi) continue;
    const l = link[id * 2 + 1];
    if (l > 0) { stack[sp++] = l; stack[sp++] = id + 1; continue; }
    for (let k = link[id * 2], e = k - l; k < e; k++) {
      const t = k * 9;
      const e1x = tri[t + 3], e1y = tri[t + 4], e1z = tri[t + 5], e2x = tri[t + 6], e2y = tri[t + 7], e2z = tri[t + 8];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-14 && det < 1e-14) continue;
      const inv = 1 / det, sx = ox - tri[t], sy = oy - tri[t + 1], sz = oz - tri[t + 2];
      const u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
      const v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const w = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (w > 1e-6 && w < best) { best = w; found = true; }
    }
  }
  return found ? best : -1;
}

interface Job { bvh: Bvh; pos: Float32Array; nor: Float32Array; out: Float32Array; next: Int32Array; dist: number; rays: number; strength: number }

function run(j: Job): void {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dirs = new Float32Array(j.rays * 3);
  for (let k = 0; k < j.rays; k++) { const u = (k + 0.5) / j.rays, r = Math.sqrt(u), a = k * golden; dirs.set([Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)], k * 3); }
  const n = j.out.length, step = 256;
  for (;;) {
    const from = Atomics.add(j.next, 0, step);
    if (from >= n) break;
    for (let i = from; i < Math.min(n, from + step); i++) {
      const nx = j.nor[i * 3], ny = j.nor[i * 3 + 1], nz = j.nor[i * 3 + 2];
      // basis tangen
      const flat = Math.abs(ny) < 0.9;
      let tx = flat ? nz : 0, ty = flat ? 0 : -nz, tz = flat ? -nx : ny;
      const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const e = j.dist * 0.004, ox = j.pos[i * 3] + nx * e, oy = j.pos[i * 3 + 1] + ny * e, oz = j.pos[i * 3 + 2] + nz * e;
      let occ = 0;
      for (let k = 0; k < j.rays; k++) {
        const x = dirs[k * 3], y = dirs[k * 3 + 1], z = dirs[k * 3 + 2];
        const d = hit(j.bvh, ox, oy, oz, tx * x + bx * y + nx * z, ty * x + by * y + ny * z, tz * x + bz * y + nz * z, j.dist);
        if (d >= 0) occ += 1 - Math.pow(d / j.dist, 1.4);
      }
      j.out[i] = Math.max(0.04, 1 - (occ / j.rays) * j.strength);
    }
  }
}

if (!isMainThread && workerData?.ao) {
  run(workerData.ao as Job);
  parentPort!.postMessage('ok');
}

export async function bakeAO(parts: Part[], o: AoOptions): Promise<Map<Geo, Float32Array>> {
  const list: number[] = [];
  for (const part of parts) {
    if (part.opts.occlude === false) continue;
    for (const gs of part.prims.values()) for (const g of gs) for (const i of g.i) list.push(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]);
  }
  if (o.ground !== undefined) { const s = 20, y = o.ground; list.push(-s, y, -s, s, y, s, s, y, -s, -s, y, -s, -s, y, s, s, y, s); }
  const bvh = build(new Float32Array(list));
  // Titik yang berhimpit dihitung sekali saja
  const out = new Map<Geo, Float32Array>();
  const uniq = new Map<string, number>();
  const P: number[] = [], N: number[] = [];
  const ref: [Float32Array, Uint32Array][] = [];
  for (const part of parts) for (const gs of part.prims.values()) for (const g of gs) {
    const nv = g.p.length / 3, ao = new Float32Array(nv).fill(1);
    out.set(g, ao);
    if (part.opts.ao === false) continue;
    const ids = new Uint32Array(nv);
    for (let i = 0; i < nv; i++) {
      const k = i * 3, key = `${Math.round(g.p[k] * 1e4)},${Math.round(g.p[k + 1] * 1e4)},${Math.round(g.p[k + 2] * 1e4)},${Math.round(g.n[k] * 8)},${Math.round(g.n[k + 1] * 8)},${Math.round(g.n[k + 2] * 8)}`;
      let u = uniq.get(key);
      if (u === undefined) { u = P.length / 3; uniq.set(key, u); P.push(g.p[k], g.p[k + 1], g.p[k + 2]); N.push(g.n[k], g.n[k + 1], g.n[k + 2]); }
      ids[i] = u;
    }
    ref.push([ao, ids]);
  }
  const pos = share(P.length), nor = share(N.length), res = share(P.length / 3);
  pos.set(P); nor.set(N);
  const job: Job = { bvh, pos, nor, out: res, next: new Int32Array(new SharedArrayBuffer(4)), dist: o.dist, rays: o.rays ?? 40, strength: o.strength ?? 1 };
  const helpers = P.length > 20000 ? 3 : 0;
  const wait = Array.from({ length: helpers }, () => new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { ao: job } }); w.once('message', () => ok()); w.once('error', no); }));
  run(job);
  await Promise.all(wait);
  for (const [ao, ids] of ref) for (let i = 0; i < ids.length; i++) ao[i] = res[ids[i]];
  return out;
}
