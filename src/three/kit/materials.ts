/** Pustaka material. Nama material di berkas GLB dipetakan ke sini. */
import * as THREE from 'three';
import { labelTexture } from './textures';

// Anti-alias (MSAA) menghitung bayangan sudut sedikit di luar tepi segitiga. Pada segitiga yang sangat tipis hasilnya bisa
// negatif lalu tampak sebagai titik berpendar, jadi nilainya dibatasi 0..1.
// Warna akhir juga dibatasi: satu piksel NaN saja disebarkan efek pendar sampai seluruh layar hitam.
THREE.ShaderChunk.opaque_fragment = THREE.ShaderChunk.opaque_fragment.replace('vec4( outgoingLight,', 'vec4( clamp( outgoingLight, 0.0, 500.0 ),');
THREE.ShaderChunk.color_fragment = THREE.ShaderChunk.color_fragment.replace(/\bvColor\b/g, 'clamp( vColor, 0.0, 1.0 )');

type Std = THREE.MeshStandardMaterialParameters;
type Phys = THREE.MeshPhysicalMaterialParameters;

const std = (p: Std) => () => new THREE.MeshStandardMaterial({ vertexColors: true, ...p });
const phys = (p: Phys) => () => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...p });

/** Label tercetak. Yang berlatar transparan sedikit diangkat dari permukaan supaya tidak berkedip. */
const print = (tex: string, p: Phys = {}, clear = true) => () => new THREE.MeshStandardMaterial({ map: labelTexture(tex), roughness: 0.5, metalness: 0, vertexColors: false, transparent: clear, depthWrite: !clear, polygonOffset: clear, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...p });

const LIB: Record<string, () => THREE.MeshStandardMaterial> = {
  // Bodi
  paint: phys({ color: '#aeb4ba', metalness: 0.72, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.04 }),
  edge: std({ color: '#8b9197', metalness: 0.6, roughness: 0.45 }),
  hoodInner: std({ color: '#757b81', metalness: 0.4, roughness: 0.6 }),
  glass: phys({ color: '#0d1418', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.42, envMapIntensity: 1.3 }),
  frit: std({ color: '#040506', metalness: 0, roughness: 0.7 }),
  sash: std({ color: '#0a0b0c', metalness: 0.1, roughness: 0.32 }),
  gloss: std({ color: '#08090a', metalness: 0.1, roughness: 0.16 }),
  plastic: std({ color: '#141618', metalness: 0, roughness: 0.6 }),
  void: std({ color: '#050607', metalness: 0, roughness: 0.95 }),
  felt: std({ color: '#0b0c0d', metalness: 0, roughness: 0.95, side: THREE.DoubleSide }),
  rubber: std({ color: '#0d0e0f', metalness: 0, roughness: 0.82 }),
  plate: print('plate', { roughness: 0.42 }, false),
  tailLamp: phys({ color: '#8e0a10', metalness: 0.1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }),
  amber: std({ color: '#c2590c', metalness: 0, roughness: 0.2 }),
  bayPaint: std({ color: '#565c63', metalness: 0.35, roughness: 0.55 }),
  coverPlastic: std({ color: '#1b1d20', metalness: 0, roughness: 0.42 }),
  milky: phys({ color: '#d9dcd2', metalness: 0, roughness: 0.45, transparent: true, opacity: 0.9 }),
  amberCap: std({ color: '#d99a1c', metalness: 0, roughness: 0.45 }),
  blueCap: std({ color: '#1c5fae', metalness: 0, roughness: 0.45 }),
  fins: std({ color: '#15171a', metalness: 0.4, roughness: 0.75 }),
  dash: std({ color: '#1a1b1e', metalness: 0, roughness: 0.78 }),
  dashTrim: std({ color: '#8b9097', metalness: 0.75, roughness: 0.38 }),
  leather: std({ color: '#141517', metalness: 0, roughness: 0.55 }),
  fabric: std({ color: '#3a3733', metalness: 0, roughness: 0.92 }),
  headliner: std({ color: '#b5b0a6', metalness: 0, roughness: 0.95 }),
  screen: std({ color: '#0a0f16', metalness: 0, roughness: 0.12 }),
  // Label
  labelBattery: print('labelBattery', { roughness: 0.38 }, false),
  labelTen: print('labelTen'), labelMain: print('labelMain'), labelRelay: print('labelRelay'),
  labelRelayTop: print('relayTopHEAD'), relayTopHEAD: print('relayTopHEAD'), relayTopTAIL: print('relayTopTAIL'),
  labelLid: print('labelLid', { roughness: 0.6 }, false),
  labelStalk: print('labelStalk'), labelKnob: print('labelKnob'),
  meterFace: print('meterFace', { emissive: '#ffffff', emissiveMap: labelTexture('meterFace'), emissiveIntensity: 0.15, roughness: 0.6 }, false),
  hiIcon: print('hiIcon', { color: '#14324f', emissive: '#2f7bff', emissiveMap: labelTexture('hiIcon'), emissiveIntensity: 0 }),
  // Komponen
  batCase: phys({ color: '#dfe6e6', metalness: 0, roughness: 0.22, transparent: true, opacity: 0.2, depthWrite: false }),
  batLid: std({ color: '#1b1e22', metalness: 0, roughness: 0.42 }),
  batCap: std({ color: '#c7a312', metalness: 0, roughness: 0.45 }),
  batEye: std({ color: '#25c06a', metalness: 0, roughness: 0.15 }),
  batWall: phys({ color: '#d9ddd9', metalness: 0, roughness: 0.4, transparent: true, opacity: 0.22, depthWrite: false }),
  plateP: std({ color: '#5b3426', metalness: 0.05, roughness: 0.85 }),
  plateN: std({ color: '#7f868c', metalness: 0.35, roughness: 0.7 }),
  separator: std({ color: '#d5d3c6', metalness: 0, roughness: 0.8 }),
  acid: phys({ color: '#9fd3e6', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false }),
  lead: std({ color: '#8c9196', metalness: 0.8, roughness: 0.42 }),
  redPlastic: std({ color: '#b3161b', metalness: 0, roughness: 0.42 }),
  blackPlastic: std({ color: '#17191c', metalness: 0, roughness: 0.5 }),
  grayPlastic: std({ color: '#6d747b', metalness: 0, roughness: 0.55 }),
  dashPlastic: std({ color: '#1f2124', metalness: 0, roughness: 0.68 }),
  knobPlastic: std({ color: '#24272b', metalness: 0, roughness: 0.5 }),
  deck: std({ color: '#30353b', metalness: 0, roughness: 0.6 }),
  white: std({ color: '#f4f6f8', metalness: 0, roughness: 0.4 }),
  fuseRed: phys({ color: '#e01f26', metalness: 0, roughness: 0.18, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
  fuseBlue: phys({ color: '#1f62c9', metalness: 0, roughness: 0.25 }),
  fuseYellow: phys({ color: '#d9a90f', metalness: 0, roughness: 0.25 }),
  fuseBrown: phys({ color: '#7a4a22', metalness: 0, roughness: 0.25 }),
  fuseGreen: phys({ color: '#1f9a4d', metalness: 0, roughness: 0.25 }),
  tin: std({ color: '#c9cdd1', metalness: 1, roughness: 0.28 }),
  fuseWire: std({ color: '#c2c6ca', metalness: 1, roughness: 0.25 }),
  soot: std({ color: '#0a0806', metalness: 0, roughness: 1, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  flBody: phys({ color: '#2a86ab', metalness: 0, roughness: 0.2, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  clearPlastic: phys({ color: '#e8f1f5', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false }),
  copper: std({ color: '#c8743a', metalness: 1, roughness: 0.3 }),
  copperWire: std({ color: '#b5541f', metalness: 0.9, roughness: 0.32 }),
  relayCover: phys({ color: '#20262c', metalness: 0, roughness: 0.16, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  steelBlue: std({ color: '#a9b6c4', metalness: 1, roughness: 0.28 }),
  contact: std({ color: '#e8e4da', metalness: 1, roughness: 0.2 }),
  needle: std({ color: '#ff5a2a', metalness: 0, roughness: 0.4, emissive: '#c22a08' }),
  bareSteel: std({ color: '#b9bdc1', metalness: 1, roughness: 0.45 }),
  boltZinc: std({ color: '#c6b777', metalness: 1, roughness: 0.36 }),
  corrosion: std({ color: '#4f9d86', metalness: 0, roughness: 1 }),
  corrosionWhite: std({ color: '#cfd8cc', metalness: 0, roughness: 1 }),
  connGray: std({ color: '#5c6670', metalness: 0, roughness: 0.5 }),
  sealRubber: std({ color: '#b45a1a', metalness: 0, roughness: 0.6 }),
  wireBlack: std({ color: '#141516', metalness: 0, roughness: 0.6 }),
  // Logam
  chrome: std({ color: '#f1f3f5', metalness: 1, roughness: 0.09 }),
  chromeDark: std({ color: '#7e858c', metalness: 1, roughness: 0.22 }),
  mirror: std({ color: '#cdd6dd', metalness: 1, roughness: 0.03 }),
  alloy: std({ color: '#b9bdc1', metalness: 0.85, roughness: 0.33 }),
  steel: std({ color: '#9aa0a6', metalness: 1, roughness: 0.34 }),
  disc: std({ color: '#8d9298', metalness: 1, roughness: 0.38 }),
  cast: std({ color: '#5a5f64', metalness: 0.7, roughness: 0.62 }),
  // Lampu
  lens: phys({ color: '#dfe9ee', metalness: 0, roughness: 0.02, transparent: true, opacity: 0.16, envMapIntensity: 1.5, depthWrite: false }),
  lensEdge: phys({ color: '#cfd9de', metalness: 0, roughness: 0.12, transparent: true, opacity: 0.35, depthWrite: false }),
  lampBlack: std({ color: '#0b0c0e', metalness: 0.2, roughness: 0.24, side: THREE.DoubleSide }),
  housing: std({ color: '#17191c', metalness: 0, roughness: 0.55, side: THREE.DoubleSide }),
  reflLo: std({ color: '#eef2f5', metalness: 1, roughness: 0.12, side: THREE.DoubleSide }),
  reflHi: std({ color: '#eef2f5', metalness: 1, roughness: 0.12, side: THREE.DoubleSide }),
  reflTurn: std({ color: '#d9dde0', metalness: 1, roughness: 0.22, side: THREE.DoubleSide }),
  guide: phys({ color: '#e6eef2', metalness: 0, roughness: 0.18, transparent: true, opacity: 0.85 }),
  ledLo: std({ color: '#e9d36a', metalness: 0, roughness: 0.4 }),
  ledHi: std({ color: '#e9d36a', metalness: 0, roughness: 0.4 }),
  pcbWhite: std({ color: '#d7dbdf', metalness: 0.1, roughness: 0.5 }),
  alu: std({ color: '#c3c8cd', metalness: 0.9, roughness: 0.38 }),
  aluDark: std({ color: '#7b8187', metalness: 0.85, roughness: 0.42 }),
  label: std({ color: '#e7e9ea', metalness: 0, roughness: 0.6 }),
  nylon: std({ color: '#d9d5c8', metalness: 0, roughness: 0.55 }),
  conn: std({ color: '#2a2d31', metalness: 0, roughness: 0.5 }),
  brass: std({ color: '#d7ae55', metalness: 1, roughness: 0.28 }),
  reflector: std({ color: '#e9edf0', metalness: 1, roughness: 0.14, side: THREE.DoubleSide }),
  bulb: std({ color: '#fff7e6', metalness: 0, roughness: 0.2, emissive: '#5a5140' }),
};

const cache = new Map<string, THREE.MeshStandardMaterial>();

export function material(name: string): THREE.MeshStandardMaterial {
  let m = cache.get(name);
  if (!m) {
    m = (LIB[name] ?? std({ color: '#ff00c8', roughness: 0.6 }))();
    m.name = name;
    cache.set(name, m);
  }
  return m;
}

/** Salinan khusus sebuah material, untuk bagian yang punya keadaan sendiri (menyala, memudar, dan sebagainya). */
export function ownMaterial(name: string): THREE.MeshStandardMaterial {
  const m = material(name).clone();
  m.name = name;
  return m;
}

export function applyMaterials(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material)) m.material = material(m.material.name);
  });
}
