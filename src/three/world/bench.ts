/** Meja bongkar: satu komponen di atas meja putar yang bisa diurai, dengan denyut arus yang menempel pada bagiannya. */
import * as THREE from 'three';
import { KIND, partsOf } from '../../content/parts';
import type { PartInfo } from '../../content/parts';
import { WIRE_KIND_COLOR } from '../../sim/topology';
import type { WireKind } from '../../sim/topology';
import type { ComponentId, SimOutput, WireId } from '../../sim/types';
import type { Library } from '../kit/assets';
import { HALO_COLOR, haloMaterial, makeUnit } from './units';
import type { Unit } from './units';

type V3 = [number, number, number];
/** Titik lintasan arus pada suatu bagian. Tanpa `p` dipakai pusat bagian itu; `d` menggesernya sedikit. */
interface Stop { n: string; p?: V3; d?: V3 }
interface FlowSpec { kind: WireKind; amp: (s: SimOutput, id: ComponentId) => number; stops: Stop[] }

const at = (n: string, x: number, y: number, z: number): Stop => ({ n, p: [x, y, z] });
const mid = (n: string, d: V3 = [0, 0, 0]): Stop => ({ n, d });
const sum = (s: SimOutput, ids: WireId[]) => ids.reduce((a, w) => a + s.wires[w].current, 0);

/* Lintasan arus di dalam komponen, mengikuti ukuran model di tools/assets/components.ts. */
const coilPath: Stop[] = [
  at('pins', 0, -0.022, 0.0205), at('pins', 0, 0, 0.0205), at('winding', 0, 0.0135, 0.0205), at('winding', 0.002, 0.015, 0.018),
  ...Array.from({ length: 97 }, (_, k) => { const a = Math.PI / 2 - (k / 12) * Math.PI * 2, y = 0.0168 + (k / 96) * 0.0252; return at('winding', 0.0035 + Math.cos(a) * 0.0137, y, Math.sin(a) * 0.0137); }),
  at('winding', 0.0035, 0.03, -0.0137), at('winding', 0.0035, 0.0165, -0.0137), at('winding', 0.002, 0.015, -0.018), at('winding', 0, 0.0135, -0.0205), at('pins', 0, 0, -0.0205), at('pins', 0, -0.022, -0.0205),
];
const cellPath: Stop[] = [
  at('termN', 0.082, 0.232, 0.052), at('straps', 0.082, 0.19, 0.05),
  ...Array.from({ length: 6 }, (_, k) => { const c = 5 - k, x = -0.112 + 0.03733 * (c + 0.5), z = c % 2 ? 1 : -1; return [at('straps', x, 0.171, 0.045 * z), at('separators', x, 0.12, 0.04 * z), at('separators', x, 0.06, 0), at('separators', x, 0.12, -0.04 * z), at('straps', x, 0.171, -0.045 * z)]; }).flat(),
  at('straps', -0.082, 0.19, 0.05), at('termP', -0.082, 0.232, 0.052),
];
const pinX = (k: number) => -0.012 + (k - 2) * 0.0088;

const FLOWS: Partial<Record<ReturnType<typeof kindOf>, FlowSpec[]>> = {
  battery: [{ kind: 'power', amp: (s) => s.totalCurrent, stops: cellPath }],
  fuse: [{ kind: 'power', amp: (s, id) => sum(s, id === 'fuseHead' ? ['fl_fuseHead'] : id === 'fuseTail' ? ['relayTail_fuseTail'] : id === 'fuseHlpLh' ? ['relayHead_fuseHlpLh'] : ['relayHead_fuseHlpRh']),
    stops: [at('blades', -0.0098, 0, 0), at('blades', -0.0098, 0.036, 0), at('elementOk', -0.0078, 0.0385, 0), at('elementOk', -0.0045, 0.0385, 0), at('elementOk', 0, 0.0432, 0), at('elementOk', 0.0045, 0.0385, 0), at('elementOk', 0.0078, 0.0385, 0), at('blades', 0.0098, 0.036, 0), at('blades', 0.0098, 0, 0)] }],
  fusibleLink: [{ kind: 'power', amp: (s) => s.totalCurrent,
    stops: [at('terminals', 0, -0.01, -0.0145), at('terminals', 0, 0.036, -0.0165), ...Array.from({ length: 13 }, (_, k) => { const z = -0.015 + (k / 12) * 0.03; return at('elementOk', 0, 0.0372 + 0.0075 * Math.sin(((z + 0.015) / 0.03) * Math.PI * 2), z); }), at('terminals', 0, 0.036, 0.0165), at('terminals', 0, -0.01, 0.0145)] }],
  relay: [
    { kind: 'control', amp: (s, id) => s.wires[id === 'relayHead' ? 'fuseHead_headCoil' : 'fuseHead_tailCoil'].current, stops: coilPath },
    { kind: 'power', amp: (s, id) => s.wires[id === 'relayHead' ? 'fl_relayHead' : 'fl_relayTail'].current,
      stops: [at('pins', -0.0205, -0.022, 0), at('pins', -0.0205, 0, 0), at('yoke', -0.019, 0.014, 0), at('yoke', -0.019, 0.044, 0), at('armature', -0.014, 0.0525, 0), at('armature', 0.0252, 0.0535, 0), at('fixed', 0.0252, 0.0481, 0), at('fixed', 0.0272, 0.044, 0), at('fixed', 0.0272, 0.014, 0), at('pins', 0.0205, 0, 0), at('pins', 0.0205, -0.022, 0)] },
  ],
  comboSwitch: [
    { kind: 'control', amp: (s) => sum(s, ['headCoil_switch', 'tailCoil_switch']), stops: [at('body', pinX(0), -0.06, 0.004), at('body', pinX(0), -0.032, 0.002), at('rotor', -0.0295, -0.014, 0), at('rotor', -0.0295, 0.008, -0.012), at('rotor', -0.0295, 0.008, 0.012), at('body', pinX(2), -0.032, 0.002), at('body', pinX(2), -0.06, 0.004)] },
    { kind: 'low', amp: (s) => s.wires.hl_switch.current, stops: [at('body', pinX(1), -0.06, 0.004), at('body', pinX(1), -0.03, -0.006), at('body', -0.046, 0, -0.017), at('body', pinX(2), -0.03, -0.006), at('body', pinX(2), -0.06, 0.004)] },
    { kind: 'high', amp: (s) => s.wires.hu_switch.current, stops: [at('body', pinX(3), -0.06, 0.004), at('body', pinX(3), -0.03, -0.006), at('body', -0.046, 0, -0.017), at('body', pinX(2), -0.03, -0.006), at('body', pinX(2), -0.06, 0.004)] },
  ],
  meter: [{ kind: 'indicator', amp: (s) => s.wires.relayHead_meter.current, stops: [at('housing', -0.02, 0.062, -0.068), at('housing', -0.02, 0.085, -0.05), at('hiLamp', -0.012, 0.0885, -0.0104), at('hiLamp', 0.012, 0.0885, -0.0104), at('housing', 0.02, 0.085, -0.05), at('housing', 0.02, 0.062, -0.068)] }],
  ground: [{ kind: 'ground', amp: (s, id) => s.wires[id === 'groundLh' ? 'lampLh_ground' : id === 'groundRh' ? 'lampRh_ground' : id === 'groundSwitch' ? 'switch_ground' : 'bat_ground'].current,
    stops: [at('lugs', 0.052, 0.0098, 0), at('lugs', 0.021, 0.0085, 0), at('lugs', 0.012, 0.0075, 0), at('plate', 0.008, 0.0052, 0), at('plate', -0.012, 0.0052, 0.012), at('plate', -0.03, 0.0048, 0.02)] }],
  headlamp: [
    { kind: 'power', amp: (s, id) => { const l = id === 'headlampLh' ? s.lamps.lh : s.lamps.rh; return l.low > 0 ? 1.6 : 0; }, stops: [mid('lampConnector'), mid('lampDriver', [0, 0.012, 0]), mid('lampHeatsink', [0.02, 0.05, 0]), mid('lampLedLo')] },
    { kind: 'power', amp: (s, id) => { const l = id === 'headlampLh' ? s.lamps.lh : s.lamps.rh; return l.high > 0 ? 2.1 : 0; }, stops: [mid('lampConnector'), mid('lampDriver', [0, 0.012, 0]), mid('lampHeatsink', [-0.02, 0.05, 0]), mid('lampLedHi')] },
    { kind: 'tail', amp: (s, id) => s.wires[id === 'headlampLh' ? 'fuseTail_posLh' : 'fuseTail_posRh'].current, stops: [mid('lampConnector', [0, -0.01, 0]), mid('lampHousing', [0, -0.03, 0]), mid('lampGuide')] },
  ],
};

function kindOf(id: ComponentId) { return KIND[id] as Exclude<(typeof KIND)[ComponentId], 'fuseBox' | 'plug'>; }

/** Arah pandang awal tiap jenis komponen. */
const FROM: Partial<Record<string, V3>> = { comboSwitch: [-0.42, 0.5, -0.9], meter: [0.36, 0.3, 1], fuse: [0.42, 0.3, 1], relay: [0.34, 0.36, 0.95], battery: [0.55, 0.42, 0.95], headlamp: [-0.3, 0.42, 0.95], ground: [0.35, 0.7, 0.75], fusibleLink: [0.6, 0.62, 0.7] };

interface Piece {
  info: PartInfo; wraps: THREE.Group[]; nodes: THREE.Group[]; parent: Piece | null;
  /** Kotak pembatas saat dirakit, koordinat lokal komponen. */
  box: THREE.Box3; off: THREE.Vector3; k: number; delay: number;
  halo: THREE.ShaderMaterial | null; shine: number; line: THREE.Mesh;
}
interface Flow { spec: FlowSpec; mesh: THREE.InstancedMesh; veil: THREE.InstancedMesh; stops: { piece: Piece | null; p: THREE.Vector3 }[]; phase: number; power: number; pts: THREE.Vector3[]; len: number[] }

const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export interface BenchState { sim: SimOutput; explode: number; active: number | null; hover: number | null; flow: boolean }

export class BenchWorld {
  readonly root = new THREE.Group();
  readonly pieces: Piece[] = [];
  readonly from: THREE.Vector3;
  readonly unit: Unit;
  /** Ukuran terbesar komponen saat dirakit. */
  readonly size: number;
  /** 0 = dirakit, 1 = terurai (nilai yang sedang tampil). */
  open = 0;
  private readonly body = new THREE.Group();
  private readonly flows: Flow[] = [];
  /** Titik pusat dan titik sudut semua bagian (samping, atas, ke arah kamera) saat terakit dan saat terurai. */
  private readonly rest: { c: THREE.Vector3; pts: THREE.Vector3[] };
  private readonly full: { c: THREE.Vector3; pts: THREE.Vector3[] };
  private readonly id: ComponentId;
  private readonly table: THREE.Mesh;
  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly w = new THREE.Vector3();
  private readonly trash: { dispose(): void }[] = [];

  constructor(lib: Library, id: ComponentId) {
    this.id = id;
    const kind = kindOf(id);
    this.unit = makeUnit(lib, id, true);
    const lamp = (this.unit as { lamp?: { gain: number } }).lamp; if (lamp) lamp.gain = 0.3; // dilihat dari dekat, jangan menyilaukan
    const mirror = id === 'headlampRh' ? -1 : 1;
    const from = FROM[kind] ?? [0.5, 0.4, 0.9];
    this.from = new THREE.Vector3(from[0] * mirror, from[1], from[2]).normalize();
    this.body.add(this.unit.root);
    this.root.add(this.body);

    const lineGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0);
    const lineMat = new THREE.MeshBasicMaterial({ color: '#4fc3ea', transparent: true, opacity: 0.42, depthWrite: false });
    this.trash.push(lineGeo, lineMat);

    // Kotak pembatas dihitung dalam keadaan dirakit, sebelum pembungkus digeser
    const inner = this.unit.root.children[0] && kind === 'headlamp' ? this.unit.root.children[0] : this.unit.root;
    const scale = inner.scale.clone(); inner.scale.set(1, 1, 1);
    this.body.updateMatrixWorld(true);
    const list = partsOf(id);
    for (const info of list) {
      const nodes = info.nodes.map((n) => this.unit.parts.get(n)).filter((g): g is THREE.Group => !!g);
      const box = new THREE.Box3();
      for (const n of nodes) box.expandByObject(n);
      const line = new THREE.Mesh(lineGeo, lineMat); line.raycast = () => {}; line.visible = false;
      this.pieces.push({ info, nodes, wraps: [], parent: null, box, off: new THREE.Vector3(...info.off), k: 0, delay: 0, halo: null, shine: 0, line });
    }
    // yang bergeser paling jauh berangkat lebih dulu
    [...this.pieces].sort((a, b) => b.off.length() - a.off.length()).forEach((p, i) => { p.delay = (i / Math.max(1, this.pieces.length - 1)) * 0.42; });
    for (const p of this.pieces) for (const n of p.nodes) {
      const w = new THREE.Group(), up = n.parent!;
      up.add(w); w.add(n); p.wraps.push(w);
    }
    for (const p of this.pieces) {
      for (let o: THREE.Object3D | null = p.wraps[0]?.parent ?? null; o; o = o.parent) { const q = this.pieces.find((x) => x.nodes.includes(o as THREE.Group)); if (q) { p.parent = q; break; } }
      inner.add(p.line);
    }
    inner.scale.copy(scale);

    const bounds = (k: number) => {
      const b = new THREE.Box3();
      for (const p of this.pieces) if (k > 0 || p.info.nodes[0] !== 'rotor') b.union(p.box.clone().translate(this.v.copy(p.off).multiplyScalar(k)));
      const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
      return { b, c: new THREE.Vector3(c.x * scale.x, c.y, c.z), s };
    };
    const a = bounds(0), z = bounds(1);
    const side = new THREE.Vector3(0, 1, 0).cross(this.from).normalize(), up = this.from.clone().cross(side);
    const seen = (k: number) => {
      const pts: THREE.Vector3[] = [], q = new THREE.Vector3();
      for (const p of this.pieces) if (k > 0 || p.info.nodes[0] !== 'rotor') for (let i = 0; i < 8; i++) {
        q.set((i & 1 ? p.box.max : p.box.min).x, (i & 2 ? p.box.max : p.box.min).y, (i & 4 ? p.box.max : p.box.min).z).addScaledVector(p.off, k);
        q.x *= scale.x;
        pts.push(new THREE.Vector3(q.dot(side), q.dot(up), q.dot(this.from)));
      }
      const m = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
      return { c: new THREE.Vector3().addScaledVector(side, m.x).addScaledVector(up, m.y).addScaledVector(this.from, m.z), pts: pts.map((v) => v.sub(m)) };
    };
    this.rest = seen(0); this.full = seen(1);
    this.size = Math.max(a.s.x, a.s.y, a.s.z);

    /* ---- Arus di dalam komponen ---- */
    const dot = new THREE.IcosahedronGeometry(1, 1);
    this.trash.push(dot);
    for (const spec of FLOWS[kind] ?? []) {
      const stops = spec.stops.map((s) => {
        const piece = this.pieces.find((p) => p.info.nodes.includes(s.n)) ?? null;
        const p = s.p ? new THREE.Vector3(...s.p) : (piece?.box.getCenter(new THREE.Vector3()) ?? new THREE.Vector3());
        if (s.d) p.add(this.v.set(...s.d));
        return { piece, p };
      });
      let length = 0; for (let k = 1; k < stops.length; k++) length += stops[k].p.distanceTo(stops[k - 1].p);
      const n = Math.max(8, Math.min(120, Math.round(length / (this.size * 0.052))));
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(WIRE_KIND_COLOR[spec.kind]).multiplyScalar(1.9), transparent: true, depthWrite: false });
      const mesh = new THREE.InstancedMesh(dot, mat, n);
      // salinan samar yang menembus badan komponen, supaya jalur di bagian dalam tetap terbaca
      const dim = mat.clone(); dim.opacity = 0.3; dim.depthTest = false; dim.color.multiplyScalar(0.55);
      const veil = new THREE.InstancedMesh(dot, dim, n); veil.instanceMatrix = mesh.instanceMatrix;
      for (const m of [mesh, veil]) { m.frustumCulled = false; m.raycast = () => {}; m.visible = false; inner.add(m); }
      mesh.renderOrder = -1; veil.renderOrder = 8;
      this.trash.push(mat, dim, mesh);
      this.flows.push({ spec, mesh, veil, stops, phase: 0, power: 0, pts: stops.map((s) => s.p.clone()), len: stops.map(() => 0) });
    }

    /* ---- Meja putar dan latar ---- */
    const low = Math.min(a.b.min.y, z.b.min.y), foot = Math.max(0.3 * this.size, Math.hypot(a.s.x, a.s.z) * 0.5);
    const tableMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uFoot: { value: new THREE.Vector2(a.s.x, a.s.z).multiplyScalar(0.62 / this.size) }, uR: { value: foot / this.size } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec2 uFoot; uniform float uR; varying vec2 vP;
        float ring(float r, float at, float w, float e) { return 1.0 - smoothstep(w, w + e, abs(r - at)); }
        void main() {
          float r = length(vP), e = fwidth(r) * 1.2, R = uR * 1.75;
          vec3 c = mix(vec3(0.052, 0.068, 0.092), vec3(0.014, 0.020, 0.031), smoothstep(0.1, R * 1.9, r));
          float turn = atan(vP.y, vP.x) / 6.2831853;
          float fine = abs(fract(turn * 72.0) - 0.5) * r * 6.2831853 / 72.0, coarse = abs(fract(turn * 12.0) - 0.5) * r * 6.2831853 / 12.0;
          c += vec3(0.05, 0.16, 0.22) * (ring(r, R, 0.004, e) + 0.35 * ring(r, R * 0.66, 0.002, e));
          c += vec3(0.05, 0.12, 0.16) * (1.0 - smoothstep(0.002, 0.002 + e, fine)) * step(R * 1.02, r) * step(r, R * 1.05);
          c += vec3(0.08, 0.20, 0.27) * (1.0 - smoothstep(0.003, 0.003 + e, coarse)) * step(R * 1.02, r) * step(r, R * 1.09);
          vec2 q = vP / max(uFoot, vec2(0.12));
          c *= 1.0 - 0.72 * exp(-dot(q, q));
          gl_FragColor = vec4(c, smoothstep(R * 2.3, R * 1.1, r));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const disc = new THREE.CircleGeometry(foot / this.size * 4.2, 96).rotateX(-Math.PI / 2);
    this.table = new THREE.Mesh(disc, tableMat);
    this.table.scale.setScalar(this.size); this.table.position.set(a.c.x, low - this.size * 0.13, a.c.z); this.table.renderOrder = -5; this.table.raycast = () => {};
    const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; void main(){ float y = normalize(vD).y;
        vec3 c = mix(vec3(0.014, 0.020, 0.031), vec3(0.030, 0.043, 0.062), smoothstep(-0.55, 0.12, y)); c = mix(c, vec3(0.007, 0.010, 0.017), smoothstep(0.1, 0.9, y));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    sky.renderOrder = -10; sky.raycast = () => {};
    this.root.add(sky, this.table);
    this.trash.push(tableMat, disc, sky.geometry, sky.material as THREE.Material);
  }

  /** Titik pusat, dan jarak kamera supaya benda memenuhi bidang yang tersisa (`wide` x `tall` = tangen setengah sudut pandangnya). */
  frame(out: THREE.Vector3, wide: number, tall: number): number {
    out.lerpVectors(this.rest.c, this.full.c, this.open);
    const far = (pts: THREE.Vector3[]) => pts.reduce((d, q) => Math.max(d, q.z + Math.abs(q.x) / wide, q.z + Math.abs(q.y) / tall), 0);
    return THREE.MathUtils.lerp(far(this.rest.pts), far(this.full.pts), this.open);
  }

  /** Titik label sebuah bagian (koordinat dunia). */
  anchor(i: number): THREE.Vector3 {
    const p = this.pieces[i], w = p.wraps[0];
    p.box.getCenter(this.v); this.v.y += (p.box.max.y - p.box.min.y) * 0.32;
    this.v.addScaledVector(p.off, smoothK(p));
    return w ? (this.unit.kind === 'headlamp' ? this.unit.root.children[0] : this.unit.root).localToWorld(this.v) : this.v;
  }
  /** Bagian yang sedang tidak tampil (mis. kerak korosi saat massa sehat) tidak diberi label. */
  shown(i: number, sim: SimOutput): boolean { return this.pieces[i].info.nodes[0] !== 'corrosion' || (this.id === 'groundLh' && sim.input.faults.includes('groundLhCorroded')); }
  pieceOf(o: THREE.Object3D | null): number | null {
    for (; o; o = o.parent) { const i = this.pieces.findIndex((p) => p.nodes.includes(o as THREE.Group)); if (i >= 0) return i; }
    return null;
  }

  update(s: BenchState, camera: THREE.Camera, dt: number, time: number) {
    this.open = Math.abs(this.open - s.explode) < 0.0005 ? s.explode : damp(this.open, s.explode, 3.4, dt);
    this.unit.tick(s.sim, dt, time);
    const rotor = this.unit.parts.get('rotor'); if (rotor && this.unit.kind === 'comboSwitch') rotor.visible = this.open > 0.03;
    this.pieces.forEach((p, i) => {
      p.k = Math.min(1, Math.max(0, (this.open * 1.42 - p.delay)));
      const k = smoothK(p);
      this.v.copy(p.off).multiplyScalar(k);
      if (p.parent) this.v.addScaledVector(p.parent.off, -smoothK(p.parent));
      for (const w of p.wraps) w.position.copy(this.v);
      const want = s.active === i ? 0.75 : s.hover === i ? 0.45 : 0;
      p.shine = damp(p.shine, want, 10, dt);
      if (p.shine > 0.01 && !p.halo) this.wrapHalo(p);
      if (p.halo) p.halo.uniforms.uPower.value = p.shine;
      // garis bantu dari tempat asal ke posisi terurai
      const far = p.off.length() * k;
      p.line.visible = far > this.size * 0.06 && p.nodes.some((n) => n.visible);
      if (p.line.visible) {
        p.box.getCenter(p.line.position);
        p.line.quaternion.setFromUnitVectors(UP, this.w.copy(p.off).normalize());
        const thin = camera.position.distanceTo(p.line.position) * 0.0011;
        p.line.scale.set(thin, far, thin);
      }
    });
    for (const f of this.flows) this.stream(f, s, dt);
  }

  private wrapHalo(p: Piece) {
    p.halo = haloMaterial(HALO_COLOR.pick); this.trash.push(p.halo);
    for (const n of p.nodes) {
      const src: THREE.Mesh[] = [];
      n.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.halo === undefined && !(m.material as THREE.Material).name.startsWith('label') && this.pieceOf(m) === this.pieces.indexOf(p)) src.push(m); });
      for (const m of src) { const h = new THREE.Mesh(m.geometry, p.halo); h.userData.halo = true; h.renderOrder = 7; h.raycast = () => {}; m.add(h); }
    }
  }

  /** Butir cahaya berjalan di sepanjang lintasan; titik lintasannya ikut bergeser saat komponen diurai. */
  private stream(f: Flow, s: BenchState, dt: number) {
    const amp = s.flow ? f.spec.amp(s.sim, this.id) : 0, on = amp > 0.004;
    f.power = damp(f.power, on ? 1 : 0, 7, dt);
    f.mesh.visible = f.veil.visible = f.power > 0.02;
    if (!f.mesh.visible) return;
    let total = 0;
    f.stops.forEach((q, i) => {
      f.pts[i].copy(q.p); if (q.piece) f.pts[i].addScaledVector(q.piece.off, smoothK(q.piece));
      f.len[i] = i ? f.len[i - 1] + f.pts[i].distanceTo(f.pts[i - 1]) : 0;
      total = f.len[i];
    });
    if (on) f.phase = (f.phase + (dt * this.size * (0.14 + 0.2 * Math.log10(1 + amp * 60))) / total) % 1;
    const n = f.mesh.count, r = this.size * 0.0098 * f.power;
    let seg = 1;
    for (let i = 0; i < n; i++) {
      const d = ((i + f.phase * n) % n) / n * total;
      if (d < f.len[seg - 1]) seg = 1;
      while (seg < f.len.length - 1 && f.len[seg] < d) seg++;
      const a = f.len[seg - 1], t = (d - a) / Math.max(1e-6, f.len[seg] - a), end = Math.min(1, Math.min(d, total - d) / (total * 0.04));
      this.v.lerpVectors(f.pts[seg - 1], f.pts[seg], t);
      this.m.makeScale(r * end, r * end, r * end).setPosition(this.v);
      f.mesh.setMatrixAt(i, this.m);
    }
    f.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() { for (const t of this.trash) t.dispose(); }
}

const UP = new THREE.Vector3(0, 1, 0);
const smoothK = (p: Piece) => smooth(p.k);
