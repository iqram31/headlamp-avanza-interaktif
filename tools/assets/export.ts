/** Tulis bagian-bagian model menjadi GLB terkuantisasi + kompresi meshopt. */
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { join } from './kit.ts';
import type { Geo, Part, V3 } from './kit.ts';

/** Warna cadangan supaya berkas tetap terbaca di penampil lain; di website diganti pustaka material. */
const FALLBACK: Record<string, [number, number, number, number?]> = {
  paint: [0.62, 0.64, 0.67], glass: [0.05, 0.08, 0.1, 0.5], lens: [0.8, 0.9, 1, 0.25], chrome: [0.9, 0.9, 0.92], black: [0.03, 0.03, 0.035],
};

export async function writeGlb(file: string, parts: Part[], ao: Map<Geo, Float32Array>): Promise<{ bytes: number; verts: number; tris: number }> {
  await MeshoptEncoder.ready;
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene('scene');
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const mats = new Map<string, ReturnType<Document['createMaterial']>>();
  const mat = (name: string) => {
    let m = mats.get(name);
    if (!m) {
      const c = FALLBACK[name.split('.')[0]] ?? [0.5, 0.5, 0.5];
      m = doc.createMaterial(name).setBaseColorFactor([c[0], c[1], c[2], c[3] ?? 1]).setRoughnessFactor(0.5).setMetallicFactor(0);
      if (c[3]) m.setAlphaMode('BLEND');
      mats.set(name, m);
    }
    return m;
  };
  let verts = 0, tris = 0;
  for (const part of parts) {
    const pv: V3 = part.opts.pivot ?? [0, 0, 0];
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const l of part.prims.values()) for (const g of l) for (let k = 0; k < g.p.length; k++) { const c = k % 3, x = g.p[k] - pv[c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; }
    if (!Number.isFinite(lo[0])) continue;
    const mid = [0, 1, 2].map((c) => (lo[c] + hi[c]) / 2) as V3;
    const ext = Math.max(...[0, 1, 2].map((c) => (hi[c] - lo[c]) / 2), 1e-6);
    const mesh = doc.createMesh(part.name);
    for (const [name, list] of part.prims) {
      const g = join(...list);
      const shade = list.flatMap((q) => Array.from(ao.get(q) ?? new Float32Array(q.p.length / 3).fill(1)));
      const [remap, n] = MeshoptEncoder.reorderMesh(new Uint32Array(g.i), true, true);
      const nv = g.p.length / 3;
      const P = new Int16Array(n * 3), N = new Int16Array(n * 3), C = new Uint8Array(n * 4), UV = g.uv ? new Uint16Array(n * 2) : null;
      for (let i = 0; i < nv; i++) {
        const o = remap[i];
        if (o === 0xffffffff) continue;
        for (let c = 0; c < 3; c++) {
          P[o * 3 + c] = Math.round(((g.p[i * 3 + c] - pv[c] - mid[c]) / ext) * 32767);
          N[o * 3 + c] = Math.max(-32767, Math.min(32767, Math.round(g.n[i * 3 + c] * 2047) * 16));
        }
        const s = Math.round(Math.max(0, Math.min(1, shade[i])) * 255);
        C[o * 4] = s; C[o * 4 + 1] = s; C[o * 4 + 2] = s; C[o * 4 + 3] = 255;
        if (UV) { UV[o * 2] = Math.round(g.uv![i * 2] * 65535); UV[o * 2 + 1] = Math.round(g.uv![i * 2 + 1] * 65535); }
      }
      const idx = n > 65535 ? new Uint32Array(g.i.length) : new Uint16Array(g.i.length);
      for (let k = 0; k < g.i.length; k++) idx[k] = remap[g.i[k]];
      const prim = doc.createPrimitive().setMaterial(mat(name))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buf))
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P).setNormalized(true).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(N).setNormalized(true).setBuffer(buf))
        .setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(C).setNormalized(true).setBuffer(buf));
      if (UV) prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(UV).setNormalized(true).setBuffer(buf));
      mesh.addPrimitive(prim);
      verts += n; tris += g.i.length / 3;
    }
    const geo = doc.createNode(`${part.name}__geo`).setMesh(mesh).setTranslation(mid).setScale([ext, ext, ext]);
    scene.addChild(doc.createNode(part.name).setTranslation(pv).addChild(geo));
  }
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  await io.write(file, doc);
  const { statSync } = await import('node:fs');
  return { bytes: statSync(file).size, verts, tris };
}
