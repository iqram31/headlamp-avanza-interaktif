/** node tools/assets/build.ts [--draft] [--parts] [nama...]  → public/models/*.glb */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deserialize, serialize } from 'node:v8';
import { MeshoptSimplifier } from 'meshoptimizer';
import { bakeAO } from './ao.ts';
import type { BodyResult } from './car-body.ts';
import { writeGlb } from './export.ts';
import { Part } from './kit.ts';
import type { Geo, PartOpts } from './kit.ts';
import type { Dense } from './surface.ts';

await MeshoptSimplifier.ready;
const args = process.argv.slice(2);
const draft = args.includes('--draft');
const want = args.filter((a) => !a.startsWith('--'));
const root = new URL('../../', import.meta.url);
const out = new URL('public/models/', root);
mkdirSync(out, { recursive: true });
const disk = (u: URL) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, '$1');

/** Bodi memerlukan waktu paling lama; hasilnya disimpan sampai sumbernya berubah. */
async function body(): Promise<BodyResult> {
  const { Surface, buildBody } = await import('./car-body.ts');
  const h = createHash('sha1').update(draft ? 'd' : 'f');
  for (const f of ['car-body.ts', 'surface.ts', 'kit.ts']) h.update(readFileSync(new URL(f, import.meta.url)));
  const dir = new URL('node_modules/.cache/aset3d/', root), file = new URL(`body-${h.digest('hex').slice(0, 12)}.bin`, dir);
  if (existsSync(file)) {
    const j = deserialize(readFileSync(file)) as { parts: { name: string; opts: PartOpts; prims: [string, Geo[]][] }[]; up: Dense[]; low: Dense[]; sf: Dense };
    return { parts: j.parts.map((q) => { const p = new Part(q.name, q.opts); for (const [m, l] of q.prims) p.prims.set(m, l); return p; }), lampUpper: j.up, lampLower: j.low, surface: new Surface(j.sf) };
  }
  const b = buildBody(draft ? 'draft' : 'final');
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, serialize({ parts: b.parts.map((p) => ({ name: p.name, opts: p.opts, prims: [...p.prims] })), up: b.lampUpper, low: b.lampLower, sf: b.surface.d }));
  return b;
}

type Recipe = { make: () => Promise<Part[]>; dist: number; ground?: number; rays?: number; strength?: number; each?: boolean };
const recipes: Record<string, Recipe> = {
  /** Mobil lengkap dibuat bersama supaya bayangan antarbagian ikut terhitung. */
  car: {
    make: async () => {
      const b = await body(), bay = await import('./car-bay.ts');
      return [...b.parts, ...(await import('./car-trim.ts')).buildTrim(b.surface, !draft), ...bay.buildBay(!draft), ...bay.buildCabin(!draft), bay.buildSteering(!draft)];
    },
    dist: 0.45, ground: 0,
  },
  wheel: { make: async () => (await import('./car-trim.ts')).buildWheel(!draft), dist: 0.12 },
  /** Tiap komponen dihitung bayangannya sendiri-sendiri, lalu disatukan dalam satu berkas. */
  components: { make: async () => Object.values((await import('./components.ts')).ALL).flatMap((f) => f(!draft)), dist: 0.03, strength: 0.8, each: true },
  headlamp: {
    make: async () => {
      const { parts, anchors } = (await import('./headlamp.ts')).buildHeadlamp(await body(), !draft);
      const round = (v: unknown) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
      if (!draft) writeFileSync(new URL('src/three/kit/anchors.json', root), `${JSON.stringify({ headlamp: anchors }, (_, v) => round(v), 1).replace(/\n\s+(-?[\d.]+)/g, ' $1').replace(/\n\s+\]/g, ' ]')}\n`);
      return parts;
    },
    dist: 0.07, strength: 0.85,
  },
};

for (const [name, r] of Object.entries(recipes)) {
  if (want.length && !want.includes(name)) continue;
  const t0 = performance.now();
  const parts = await r.make();
  const t1 = performance.now();
  const groups = r.each ? [...Map.groupBy(parts, (p) => p.name.split('_')[0]).values()] : [parts];
  const ao = new Map<Geo, Float32Array>();
  for (const g of groups) for (const [k, v] of await bakeAO(g, { dist: r.dist, ground: r.ground, strength: r.strength, rays: draft ? 16 : (r.rays ?? 40) })) ao.set(k, v);
  const t2 = performance.now();
  const s = await writeGlb(disk(new URL(`${name}.glb`, out)), parts, ao);
  console.log(`${name.padEnd(12)} ${(s.bytes / 1024).toFixed(0).padStart(5)} KB  ${String(s.verts).padStart(7)} titik  ${String(s.tris).padStart(7)} segitiga  model ${((t1 - t0) / 1000).toFixed(1)}s  AO ${((t2 - t1) / 1000).toFixed(1)}s`);
  if (args.includes('--parts')) for (const p of parts) console.log('   ', p.name, [...p.prims].map(([m, l]) => `${m}:${l.reduce((a, g) => a + g.i.length / 3, 0)}`).join(' '));
}
