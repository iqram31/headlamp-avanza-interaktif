/** Seluruh kabel dalam satu mesh. Arus digambar oleh shader sebagai denyut yang bergerak searah aliran. */
import * as THREE from 'three';
import { WIRES, WIRE_KIND_COLOR } from '../../sim/topology';
import type { SimOutput, WireId } from '../../sim/types';
import { JUNCTION, ROUTES, TIES } from '../layout';
import { material } from '../kit/materials';

export const WIRE_INDEX = Object.fromEntries(WIRES.map((w, i) => [w.id, i])) as Record<WireId, number>;
const N = WIRES.length;

interface Path { id: WireId; pts: Float32Array; length: number }

export interface HarnessLook { flow: boolean; focus: ReadonlySet<WireId> | null; hover: WireId | null }

const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);

/** Jalur kabel yang sudah dihaluskan; cincin rapat di tikungan dan renggang di bagian lurus. */
function trace(points: THREE.Vector3[], step: number, bend: number, soften: number) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  curve.arcLengthDivisions = 600;
  const n = Math.max(32, Math.ceil(curve.getLength() / 0.0015)), p = curve.getSpacedPoints(n), hold = Math.min(5, n >> 3);
  for (let k = 0; k < soften; k++) for (let i = 1 + hold; i < n - hold; i++) {
    const a = p[i - 1], b = p[i + 1], c = p[i];
    c.set(c.x * 0.5 + (a.x + b.x) * 0.25, c.y * 0.5 + (a.y + b.y) * 0.25, c.z * 0.5 + (a.z + b.z) * 0.25);
  }
  const arc = new Float32Array(n + 1), dir = p.map((_, i) => p[Math.min(n, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize());
  for (let i = 1; i <= n; i++) arc[i] = arc[i - 1] + p[i].distanceTo(p[i - 1]);
  const rings = [0], tight = Math.cos(bend);
  for (let i = 1; i < n; i++) { const last = rings[rings.length - 1]; if (arc[i] - arc[last] >= step || dir[i].dot(dir[last]) < tight) rings.push(i); }
  rings.push(n);
  return { p, dir, arc, rings, length: arc[n] };
}

export class Harness {
  readonly root = new THREE.Group();
  readonly paths: Path[] = [];
  private readonly state: THREE.Vector4[] = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 1));
  private readonly gain = { value: 1 };

  constructor(step: number, radial: number) {
    const pos: number[] = [], nor: number[] = [], col: number[] = [], arc: number[] = [], idx: number[] = [];
    WIRES.forEach((w, wi) => {
      const r = ROUTES[w.id];
      let pts = r.points.map((p) => new THREE.Vector3(...p));
      if (r.reverse) pts = pts.reverse();
      const t = trace(pts, r.inBox ? step * 0.6 : step, step * 14, r.inBox ? 8 : 34), seg = t.rings.length - 1, sides = r.r > 0.0032 ? radial + 5 : radial;
      const c = new THREE.Color(WIRE_KIND_COLOR[w.kind]), base = pos.length / 3, line = new Float32Array((seg + 1) * 3);
      const n = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3(Math.abs(t.dir[0].y) < 0.9 ? 0 : 1, Math.abs(t.dir[0].y) < 0.9 ? 1 : 0, 0);
      t.rings.forEach((at, i) => {
        const p = t.p[at], d = t.dir[at];
        p.toArray(line, i * 3);
        side.addScaledVector(d, -side.dot(d)).normalize(); b.crossVectors(d, side); // arah samping dibawa sepanjang kabel supaya tidak terpuntir
        for (let j = 0; j < sides; j++) {
          const a = (j / sides) * Math.PI * 2;
          n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
          pos.push(p.x + n.x * r.r, p.y + n.y * r.r, p.z + n.z * r.r); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); arc.push(t.arc[at], wi);
          if (i < seg) { const a0 = base + i * sides + j, a1 = base + i * sides + ((j + 1) % sides); idx.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides); }
        }
      });
      this.paths.push({ id: w.id, pts: line, length: t.length });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aArc', new THREE.Float32BufferAttribute(arc, 2));
    g.setIndex(idx);

    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uWire = { value: this.state };
      s.uniforms.uGain = this.gain;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec2 aArc; uniform vec4 uWire[${N}]; varying float vArc; varying vec4 vWire;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvArc = aArc.x; vWire = uWire[int(aArc.y + 0.5)];');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vArc; varying vec4 vWire; uniform float uGain;')
        // x = bertegangan, y = kuat arus (0..1), z = fase (m), w = sorotan
        .replace('#include <color_fragment>', `vec3 tint = vColor.rgb;
          float seen = min(vWire.w, 1.0);
          diffuseColor.rgb *= tint * mix(0.24, 0.9, vWire.x) * mix(0.35, 1.0, seen);`)
        .replace('#include <emissivemap_fragment>', `
          float k = fract((vArc - vWire.z) / 0.15);
          float comet = pow(k, 3.2) * smoothstep(1.0, 0.94, k);
          float lit = vWire.x * 0.07 + vWire.y * (0.16 + 2.7 * comet);
          totalEmissiveRadiance += (tint * lit + mix(tint, vec3(1.0), 0.6) * vWire.y * 4.2 * pow(comet, 2.6)) * uGain * mix(0.12, 1.0, seen);
          totalEmissiveRadiance += tint * max(vWire.w - 1.0, 0.0) * 0.55;`);
    };
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = 1;
    this.root.add(mesh);

    // Lilitan isolasi/pengikat di sepanjang berkas kabel dan kotak percabangan
    const tape = material('rubber');
    const band = new THREE.CylinderGeometry(1, 1, 0.012, 18, 1).rotateX(Math.PI / 2);
    for (const t of TIES) {
      const b = new THREE.Mesh(band, tape), to = new THREE.Vector3(...t.dir).normalize();
      b.position.set(...t.at); b.scale.set(t.r[0], t.r[1], 1);
      const x = new THREE.Vector3(0, 1, 0).cross(to).normalize(), y = to.clone().cross(x);
      b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, to));
      this.root.add(b);
    }
    for (const [k, c] of [['junctionHL', WIRE_KIND_COLOR.low], ['junctionHU', WIRE_KIND_COLOR.high]] as const) {
      const j = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.02, 6, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.12 }));
      j.position.set(...JUNCTION[k]);
      this.root.add(j);
    }
  }

  update(sim: SimOutput, look: HarnessLook, dt: number, gain: number) {
    this.gain.value = gain;
    WIRES.forEach((w, i) => {
      const { live, current } = sim.wires[w.id], s = this.state[i];
      const on = current > 0.004, power = on ? Math.min(1, 0.42 + 0.24 * Math.log10(1 + current * 90)) : 0;
      s.x = damp(s.x, live ? 1 : on ? 0.7 : 0, 9, dt);
      s.y = damp(s.y, look.flow ? power : 0, 8, dt);
      if (on) s.z = (s.z + dt * (0.1 + 0.2 * Math.log10(1 + current * 120))) % 150;
      const want = look.hover === w.id ? 2.2 : !look.focus ? 1 : look.focus.has(w.id) ? 1.25 : 0.12;
      s.w = damp(s.w, want, 7, dt);
    });
  }

  /** Kabel terdekat dengan sinar penunjuk; toleransi mengikuti jarak supaya terasa sama di layar. */
  pick(ray: THREE.Ray, tolerance: number): { id: WireId; point: THREE.Vector3; distance: number } | null {
    let best: { id: WireId; point: THREE.Vector3; distance: number } | null = null, score = 1;
    const o = ray.origin, d = ray.direction;
    for (const p of this.paths) for (let k = 0; k < p.pts.length; k += 3) {
      const x = p.pts[k] - o.x, y = p.pts[k + 1] - o.y, z = p.pts[k + 2] - o.z, along = x * d.x + y * d.y + z * d.z;
      if (along < 0.02) continue;
      const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along)) / (along * tolerance);
      if (off < score) { score = off; best = { id: p.id, point: new THREE.Vector3(p.pts[k], p.pts[k + 1], p.pts[k + 2]), distance: along }; }
    }
    return best;
  }
}
