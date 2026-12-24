/** Pemuatan model 3D buatan sendiri (public/models). Dimuat sekali, dipakai bersama oleh semua tampilan. */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FILES = { car: 1440, headlamp: 270, wheel: 160, components: 870 } as const; // perkiraan ukuran (KB) untuk bilah kemajuan
type FileName = keyof typeof FILES;

/** Satu bagian model: titik poros dan daftar geometri per material, sudah dalam koordinat lokal poros. */
export interface PartData { name: string; pivot: THREE.Vector3; prims: { mat: string; geo: THREE.BufferGeometry }[] }
export type Library = Record<FileName, Map<string, PartData>>;

const got: Partial<Record<FileName, number>> = {};
const watchers = new Set<(v: number) => void>();
const tell = () => {
  const total = Object.values(FILES).reduce((a, b) => a + b, 0);
  const now = (Object.keys(FILES) as FileName[]).reduce((a, k) => a + Math.min(1, got[k] ?? 0) * FILES[k], 0);
  watchers.forEach((f) => f(now / total));
};
export function watchProgress(f: (v: number) => void): () => void {
  watchers.add(f); tell();
  return () => { watchers.delete(f); };
}

/** Jadikan atribut terkuantisasi menjadi koordinat meter biasa, supaya mudah digabung. */
function unpack(mesh: THREE.Mesh, parent: THREE.Object3D): THREE.BufferGeometry {
  const src = mesh.geometry, out = new THREE.BufferGeometry();
  const p = src.attributes.position, n = src.attributes.normal, c = src.attributes.color, uv = src.attributes.uv;
  const m = mesh.matrixWorld.clone().premultiply(new THREE.Matrix4().copy(parent.matrixWorld).invert());
  const e = m.elements, count = p.count, P = new Float32Array(count * 3), N = new Float32Array(count * 3), C = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    // node anak hanya digeser dan diskalakan seragam, jadi arah normal tidak berubah
    P[i * 3] = p.getX(i) * e[0] + e[12]; P[i * 3 + 1] = p.getY(i) * e[5] + e[13]; P[i * 3 + 2] = p.getZ(i) * e[10] + e[14];
    N[i * 3] = n.getX(i); N[i * 3 + 1] = n.getY(i); N[i * 3 + 2] = n.getZ(i);
    C[i] = c ? Math.round(c.getX(i) * 255) : 255;
  }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  // bayangan sudut (AO) disimpan sebagai warna titik
  const rgb = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) { rgb[i * 4] = C[i]; rgb[i * 4 + 1] = C[i]; rgb[i * 4 + 2] = C[i]; rgb[i * 4 + 3] = 255; }
  out.setAttribute('color', new THREE.BufferAttribute(rgb, 4, true));
  if (uv) { const U = new Float32Array(count * 2); for (let i = 0; i < count; i++) { U[i * 2] = uv.getX(i); U[i * 2 + 1] = uv.getY(i); } out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
  out.setIndex(src.index);
  return out;
}

function parse(root: THREE.Object3D): Map<string, PartData> {
  root.updateMatrixWorld(true);
  const map = new Map<string, PartData>();
  for (const node of root.children) {
    const part: PartData = { name: node.name, pivot: node.position.clone(), prims: [] };
    node.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) part.prims.push({ mat: (m.material as THREE.Material).name, geo: unpack(m, node) }); });
    map.set(node.name, part);
  }
  return map;
}

let ready: Promise<Library> | null = null;
export function loadLibrary(): Promise<Library> {
  ready ??= (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const base = `${import.meta.env.BASE_URL}models/`;
    const names = Object.keys(FILES) as FileName[];
    const list = await Promise.all(names.map(async (f) => {
      const g = await loader.loadAsync(`${base}${f}.glb?v=${__ASET__}`, (e) => { got[f] = e.loaded / Math.max(e.total, FILES[f] * 1024); tell(); });
      got[f] = 1; tell();
      return [f, parse(g.scene)] as const;
    }));
    return Object.fromEntries(list) as Library;
  })();
  ready.catch(() => { ready = null; }); // gagal unduh: boleh dicoba lagi
  return ready;
}

/** Gabungkan banyak bagian menjadi satu geometri per material (jauh lebih sedikit panggilan gambar). */
export function mergeByMaterial(parts: PartData[]): Map<string, THREE.BufferGeometry> {
  const lists = new Map<string, THREE.BufferGeometry[]>();
  for (const p of parts) for (const { mat, geo } of p.prims) {
    const g = geo.clone().translate(p.pivot.x, p.pivot.y, p.pivot.z);
    const k = geo.attributes.uv ? `${mat}*uv` : mat;
    lists.set(k, [...(lists.get(k) ?? []), g]);
  }
  const out = new Map<string, THREE.BufferGeometry>();
  for (const [k, l] of lists) { const g = l.length > 1 ? mergeGeometries(l) : l[0]; if (l.length > 1) l.forEach((x) => x.dispose()); out.set(k.replace('*uv', ''), g); }
  return out;
}
