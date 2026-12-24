/** Kelompok panel yang bisa berubah menjadi "sinar-X": bidang pindai bergerak dari depan ke belakang mobil. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeByMaterial } from '../kit/assets';
import type { PartData } from '../kit/assets';
import { material } from '../kit/materials';

const Z_FRONT = 1.0, Z_BACK = -1.45;

interface ScanUniforms { uScan: { value: number }; uEdge: { value: number }; uDim: { value: number } }

/** Material asli + potongan bidang pindai dengan tepi berpendar. */
function scanned(name: string, u: ScanUniforms): THREE.MeshStandardMaterial {
  const m = material(name).clone();
  m.name = name;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vScanZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvScanZ = (modelMatrix * vec4(transformed, 1.0)).z;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vScanZ; uniform float uScan; uniform float uEdge;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vScanZ > uScan) discard;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.25, 0.85, 1.0) * uEdge * 2.4 * smoothstep(0.05, 0.0, uScan - vScanZ);');
  };
  m.customProgramCacheKey = () => 'scan';
  return m;
}

const GHOST_VS = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying float vZ; varying float vAo;
  attribute vec4 color;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec4 v = viewMatrix * w;
    vN = normalize(normalMatrix * normal); vV = -v.xyz; vZ = w.z; vAo = color.r;
    gl_Position = projectionMatrix * v;
  }`;
const GHOST_FS = /* glsl */ `
  uniform float uScan; uniform float uEdge; uniform float uDim; uniform vec3 uRim; uniform vec3 uBody; uniform float uFill;
  varying vec3 vN; varying vec3 vV; varying float vZ; varying float vAo;
  void main() {
    if (vZ <= uScan) discard;
    float f = clamp(1.0 - abs(dot(vN / max(length(vN), 1e-4), normalize(vV))), 0.0, 1.0); // pow() dari angka negatif = NaN
    float rim = pow(f, 2.6);
    vec3 c = uBody * uFill + uRim * (rim * 0.32 + (1.0 - clamp(vAo, 0.0, 1.0)) * 0.04);
    c += vec3(0.25, 0.85, 1.0) * uEdge * 1.8 * smoothstep(0.05, 0.0, vZ - uScan);
    gl_FragColor = vec4(c * uDim, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class GhostGroup {
  readonly root = new THREE.Group();
  readonly solid = new THREE.Group();
  private readonly ghost: THREE.Mesh;
  private readonly u: ScanUniforms = { uScan: { value: Z_FRONT }, uEdge: { value: 0 }, uDim: { value: 1 } };
  private value = 0;
  private readonly movers: { node: THREE.Object3D; ghost: THREE.Object3D; twin?: THREE.Object3D }[] = [];
  private readonly twins: THREE.Object3D[] = [];

  /** `moving`: bagian yang perlu berputar sendiri (kap mesin), tidak ikut digabung. */
  constructor(parts: PartData[], look: { rim: string; body: string; fill: number }, moving: string[] = []) {
    const fixed = parts.filter((p) => !moving.includes(p.name));
    for (const [mat, geo] of mergeByMaterial(fixed)) this.solid.add(new THREE.Mesh(geo, scanned(mat, this.u)));
    const gm = new THREE.ShaderMaterial({
      vertexShader: GHOST_VS, fragmentShader: GHOST_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { ...this.u, uRim: { value: new THREE.Color(look.rim) }, uBody: { value: new THREE.Color(look.body) }, uFill: { value: look.fill } },
    });
    const strip = (g: THREE.BufferGeometry) => { const c = g.clone(); c.deleteAttribute('uv'); return c; };
    const one = (list: PartData[], local = false) => mergeGeometries(list.flatMap((p) => p.prims.map(({ geo }) => { const g = strip(geo); return local ? g : g.translate(p.pivot.x, p.pivot.y, p.pivot.z); })));
    this.ghost = new THREE.Mesh(one(fixed), gm);
    this.ghost.renderOrder = 6;
    this.root.add(this.solid, this.ghost);
    for (const p of parts.filter((q) => moving.includes(q.name))) {
      const node = new THREE.Group(), g = new THREE.Mesh(one([p], true), gm);
      node.position.copy(p.pivot); g.position.copy(p.pivot); g.renderOrder = 6;
      for (const { mat, geo } of p.prims) node.add(new THREE.Mesh(geo, scanned(mat, this.u)));
      this.solid.add(node); this.ghost.add(g);
      this.movers.push({ node, ghost: g });
    }
    this.apply();
  }

  /** Putar bagian bergerak (mis. kap mesin) pada sumbu X. */
  swing(angle: number) { for (const m of this.movers) { m.node.rotation.x = angle; m.ghost.rotation.x = angle; m.twin?.rotation.set(angle, 0, 0); } }
  /** Salinan untuk pantulan lantai: hanya bodi padat, geometri dan material sama. */
  twin(): THREE.Object3D {
    const t = this.solid.clone();
    for (const m of this.movers) m.twin = t.children[this.solid.children.indexOf(m.node)];
    this.twins.push(t);
    return t;
  }

  dim(v: number) { this.u.uDim.value = v; }

  update(target: number, dt: number): boolean {
    if (this.value === target) return false;
    const step = dt / 1.25;
    this.value = target > this.value ? Math.min(target, this.value + step) : Math.max(target, this.value - step);
    this.apply();
    return true;
  }
  snap(v: number) { this.value = v; this.apply(); }

  private apply() {
    const e = this.value * this.value * (3 - 2 * this.value);
    this.u.uScan.value = Z_FRONT + (Z_BACK - Z_FRONT) * e;
    this.u.uEdge.value = this.value > 0 && this.value < 1 ? 1 : 0;
    this.solid.visible = this.value < 1;
    for (const t of this.twins) t.visible = this.solid.visible;
    this.ghost.visible = this.value > 0;
  }
}
