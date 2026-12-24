/** Lampu kabut kiri dan kanan di bemper: bohlam, reflektor, dan lensa yang menyala mengikuti simulasi. */
import * as THREE from 'three';
import { mergeByMaterial } from '../kit/assets';
import type { PartData } from '../kit/assets';
import { material } from '../kit/materials';

/** Putih kekuningan khas halogen, supaya beda dari LED headlamp yang putih kebiruan. */
export const HALOGEN = new THREE.Color(1, 0.8, 0.5);

/** Bagian model yang dipakai lampu kabut; rumah plastiknya tetap menjadi bagian bodi. */
export const FOG_PARTS = ['fogLamp', 'fogLens'];
const CORE = new Set(['chrome', 'reflector', 'bulb', 'lens']);
export const fogCore = (p: PartData): PartData => ({ ...p, prims: p.prims.filter((q) => CORE.has(q.mat)) });
export const fogHousing = (p: PartData): PartData => ({ ...p, prims: p.prims.filter((q) => !CORE.has(q.mat)) });

const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);

/** Kotak pembatas lampu sisi kiri; geometri kedua sisi tergabung dan saling bercermin pada sumbu X. */
function leftBox(geo: THREE.BufferGeometry): THREE.Box3 {
  const p = geo.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) box.expandByPoint(v.fromBufferAttribute(p, i));
  return box;
}

export class FogLamps {
  readonly root = new THREE.Group();
  /** Muka lensa kiri, titik asal sorot. Yang kanan adalah cerminannya. */
  readonly at = new THREE.Vector3();
  /** Kecerahan yang sedang tampil, 0..1. */
  level = 0;
  private readonly glow = { value: 0 };
  private readonly bulb: THREE.MeshStandardMaterial;
  private readonly lens: THREE.MeshStandardMaterial;

  constructor(parts: PartData[]) {
    const own = (name: string) => { const m = material(name).clone(); m.name = name; m.emissive.copy(HALOGEN); m.emissiveIntensity = 0; return m; };
    this.bulb = own('bulb'); this.lens = own('lens');
    const mirror = own('reflector'), filament = { value: new THREE.Vector3() };
    // reflektor dihitung di koordinat model, jadi pantulannya di lantai ikut benar
    mirror.onBeforeCompile = (s) => {
      s.uniforms.uGlow = this.glow; s.uniforms.uBulb = filament; s.uniforms.uWarm = { value: HALOGEN };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = vec3(abs(position.x), position.yz);');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOwn; uniform float uGlow; uniform vec3 uBulb; uniform vec3 uWarm;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 toBulb = vOwn - uBulb; totalEmissiveRadiance += uWarm * uGlow * (1.1 + 0.0021 / (dot(toBulb, toBulb) + 0.00024));');
    };
    mirror.customProgramCacheKey = () => 'fogReflector';
    const mats: Record<string, THREE.Material> = { bulb: this.bulb, lens: this.lens, reflector: mirror };
    for (const [mat, geo] of mergeByMaterial(parts.map(fogCore))) {
      const m = new THREE.Mesh(geo, mats[mat] ?? material(mat));
      if (mat === 'lens') { m.renderOrder = 4; const b = leftBox(geo); b.getCenter(this.at); this.at.z = b.max.z; }
      if (mat === 'bulb') leftBox(geo).getCenter(filament.value);
      this.root.add(m);
    }
  }

  /** Filamen halogen memanas dan mendingin sedikit lebih lambat daripada LED. Dari belakang, punggung reflektor tetap gelap. */
  update(target: number, dt: number, camera: THREE.Camera) {
    this.level = damp(this.level, target, target > this.level ? 9 : 6, dt);
    if (this.level < 0.002 && target === 0) this.level = 0;
    const c = camera.position, ahead = c.z - this.at.z;
    const seen = this.level * THREE.MathUtils.smoothstep(ahead / Math.hypot(c.x, c.y - this.at.y, ahead), -0.04, 0.16);
    this.glow.value = seen;
    this.bulb.emissiveIntensity = 0.1 + 18 * seen;
    this.lens.emissiveIntensity = 1.7 * seen;
  }
}
