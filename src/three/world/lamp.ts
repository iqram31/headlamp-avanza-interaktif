/** Satu unit headlamp LED: reflektor, chip, dan light guide menyala mengikuti simulasi. */
import * as THREE from 'three';
import { mergeByMaterial } from '../kit/assets';
import type { Library, PartData } from '../kit/assets';
import { material } from '../kit/materials';
import type { LampState } from '../../sim/types';

/** Titik tengah deretan chip LED dan setengah panjangnya, dibaca dari modelnya (koordinat mobil, unit kiri). */
function ledLine(lib: Library, part: string, mat: string): { at: THREE.Vector3; half: THREE.Vector3 } {
  const p = lib.headlamp.get(part)!, box = new THREE.Box3().setFromBufferAttribute(p.prims.find((q) => q.mat === mat)!.geo.attributes.position as THREE.BufferAttribute);
  const h = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  return { at: box.getCenter(new THREE.Vector3()).add(p.pivot), half: new THREE.Vector3(h.x - 0.003, h.y - 0.001, -(h.z - 0.003)) };
}

interface Glow { power: { value: number }; led: { value: THREE.Vector3 }; half: { value: THREE.Vector3 } }

/** Reflektor: iradiansi dari garis LED + pantulan cermin chip, dihitung di shader. */
function reflective(name: string, g: Glow): THREE.MeshStandardMaterial {
  const m = material(name).clone();
  m.name = name;
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = g.power; s.uniforms.uLed = g.led; s.uniforms.uHalf = g.half;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uGlow; uniform vec3 uLed; uniform vec3 uHalf;')
      .replace('#include <lights_fragment_begin>', `
        if (uGlow > 0.001) {
          vec3 wn = inverseTransformDirection(normal, viewMatrix), eye = normalize(cameraPosition - vWPos);
          float along = clamp(dot(vWPos - uLed, uHalf) / dot(uHalf, uHalf), -1.0, 1.0);
          vec3 l = uLed + uHalf * along - vWPos; float d2 = dot(l, l) + 0.00012; vec3 ln = l / sqrt(d2);
          float lam = abs(dot(wn, ln)) * 0.0007 / d2;
          float mirrorHit = pow(max(dot(reflect(-eye, wn), ln), 0.0), 26.0);
          totalEmissiveRadiance += vec3(0.88, 0.94, 1.0) * uGlow * (min(lam, 2.4) * 2.1 + mirrorHit * 13.0 + 0.16);
        }
        #include <lights_fragment_begin>`);
  };
  m.customProgramCacheKey = () => 'lampReflector';
  return m;
}

const lit = (name: string, color: string): THREE.MeshStandardMaterial => { const m = material(name).clone(); m.name = name; m.emissive = new THREE.Color(color); m.emissiveIntensity = 0; return m; };

const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);

export class LampUnit {
  readonly root = new THREE.Group();
  /** Bagian yang bisa diurai, hanya diisi bila `split`. */
  readonly parts = new Map<string, THREE.Group>();
  low = 0; high = 0; tail = 0;
  /** Penguat kecerahan tampilan; lebih kecil di meja bongkar. */
  gain = 1;
  private readonly lo: Glow = { power: { value: 0 }, led: { value: new THREE.Vector3() }, half: { value: new THREE.Vector3() } };
  private readonly hi: Glow = { power: { value: 0 }, led: { value: new THREE.Vector3() }, half: { value: new THREE.Vector3() } };
  private readonly chipLo = lit('ledLo', '#eaf2ff');
  private readonly chipHi = lit('ledHi', '#eaf2ff');
  private readonly guide = lit('guide', '#dce9ff');
  private readonly lens: THREE.MeshPhysicalMaterial;
  private readonly mirrored: boolean;
  private readonly refLo: THREE.Object3D;
  private readonly refHi: THREE.Object3D;
  private readonly ledLo: { at: THREE.Vector3; half: THREE.Vector3 };
  private readonly ledHi: { at: THREE.Vector3; half: THREE.Vector3 };

  constructor(lib: Library, side: 'lh' | 'rh', split = false) {
    this.mirrored = side === 'rh';
    this.lens = material('lens').clone() as THREE.MeshPhysicalMaterial;
    this.lens.emissive = new THREE.Color('#dbe8ff'); this.lens.emissiveIntensity = 0;
    const own: Record<string, THREE.Material> = { reflLo: reflective('reflLo', this.lo), reflHi: reflective('reflHi', this.hi), ledLo: this.chipLo, ledHi: this.chipHi, guide: this.guide, lens: this.lens };
    const mesh = (mat: string, geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, own[mat] ?? material(mat)); if (mat === 'lens' || mat === 'lensEdge') m.renderOrder = 4; return m; };
    const list = [...lib.headlamp.values()];
    if (split) {
      for (const p of list) {
        const g = new THREE.Group(); g.name = p.name; g.position.copy(p.pivot);
        for (const { mat, geo } of p.prims) g.add(mesh(mat, geo));
        this.parts.set(p.name, g); this.root.add(g);
      }
    } else for (const [mat, geo] of mergeByMaterial(list as PartData[])) this.root.add(mesh(mat, geo));
    // penanda posisi LED; ikut bergerak saat unit diurai
    const mark = (at: THREE.Vector3, owner?: THREE.Object3D) => { const o = new THREE.Object3D(); o.position.copy(at); if (owner) { o.position.sub(owner.position); owner.add(o); } else this.root.add(o); return o; };
    this.ledLo = ledLine(lib, 'lampLedLo', 'ledLo'); this.ledHi = ledLine(lib, 'lampLedHi', 'ledHi');
    this.refLo = mark(this.ledLo.at, this.parts.get('lampLedLo'));
    this.refHi = mark(this.ledHi.at, this.parts.get('lampLedHi'));
    if (this.mirrored) this.root.scale.x = -1;
  }

  update(s: LampState, dt: number, time: number) {
    const jitter = s.flicker ? (Math.sin(time * 47) * Math.sin(time * 31 + 1.3) > -0.1 ? 1 : 0.06) : 1;
    this.low = damp(this.low, s.low * jitter, s.flicker ? 60 : 16, dt);
    this.high = damp(this.high, s.high * jitter, s.flicker ? 60 : 16, dt);
    this.tail = damp(this.tail, s.position * jitter, s.flicker ? 60 : 9, dt);
    for (const [g, ref, l, v] of [[this.lo, this.refLo, this.ledLo, this.low], [this.hi, this.refHi, this.ledHi, this.high]] as const) {
      g.power.value = v * this.gain;
      if (v > 0.001) {
        ref.getWorldPosition(g.led.value);
        g.half.value.copy(l.half).transformDirection(ref.matrixWorld).multiplyScalar(l.half.length());
      }
    }
    this.chipLo.emissiveIntensity = this.low * 14 * this.gain;
    this.chipHi.emissiveIntensity = this.high * 14 * this.gain;
    this.guide.emissiveIntensity = this.tail * 2.3 * (0.4 + 0.6 * this.gain);
    this.lens.emissiveIntensity = this.low * 0.055 + this.high * 0.06 + this.tail * 0.012;
  }
}
