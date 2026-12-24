/** Komponen rangkaian sebagai unit hidup: tiap unit membaca hasil simulasi dan menggerakkan bagiannya sendiri. */
import * as THREE from 'three';
import type { ComponentId, SimOutput, WireId } from '../../sim/types';
import type { Kind } from '../../content/parts';
import type { Library } from '../kit/assets';
import { material } from '../kit/materials';
import { PLACE } from '../layout';
import { LampUnit } from './lamp';

const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
/** Engsel jangkar relay harus sama dengan tools/assets/components.ts. */
const LID_OPEN = -1.92;
const WARM = new THREE.Color('#ff7a2a');

/** Sorotan komponen terpilih/rusak: selubung fresnel tipis di atas model. */
const HALO = {
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 v = modelViewMatrix * vec4(position + normal * 0.0006, 1.0); vN = normalize(normalMatrix * normal); vV = -v.xyz; gl_Position = projectionMatrix * v; gl_Position.z -= 0.0004 * gl_Position.w; }',
  fragmentShader: 'uniform vec3 uColor; uniform float uPower; varying vec3 vN; varying vec3 vV; void main(){ float f = clamp(1.0 - abs(dot(vN / max(length(vN), 1e-4), normalize(vV))), 0.0, 1.0); gl_FragColor = vec4(uColor * uPower * (0.05 + 1.35 * pow(f, 2.2)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
};
export const HALO_COLOR = { pick: new THREE.Color('#4fdcff'), hover: new THREE.Color('#bfefff'), fault: new THREE.Color('#ff3b46') };

/** Material selubung sorotan. */
export const haloMaterial = (color: THREE.Color): THREE.ShaderMaterial => new THREE.ShaderMaterial({ ...HALO, uniforms: { uColor: { value: color.clone() }, uPower: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

export interface UnitMark { selected: boolean; hover: boolean; fault: boolean }

export class Unit {
  readonly root = new THREE.Group();
  readonly kind: Kind;
  readonly parts = new Map<string, THREE.Group>();
  /** Dijalankan tiap bingkai: memperbarui animasi sesuai simulasi. */
  tick: (sim: SimOutput, dt: number, time: number) => void = () => {};
  private halo: THREE.ShaderMaterial | null = null;
  private haloMeshes: THREE.Mesh[] = [];
  private haloPower = 0;
  private held = 0;

  /** `own`: material yang disalin khusus untuk unit ini supaya bisa menyala sendiri. */
  constructor(lib: Library, kind: Kind, own: Record<string, THREE.Material> = {}) {
    this.kind = kind;
    if (kind === 'headlamp') return;
    for (const [name, p] of lib.components) {
      if (!name.startsWith(`${kind}_`)) continue;
      const g = new THREE.Group();
      g.name = name.slice(kind.length + 1);
      g.position.copy(p.pivot);
      for (const { mat, geo } of p.prims) { const m = new THREE.Mesh(geo, own[mat] ?? material(mat)); if (/label|Icon/.test(mat)) m.renderOrder = 3; g.add(m); }
      this.parts.set(g.name, g);
      this.root.add(g);
    }
  }
  part(n: string): THREE.Group { return this.parts.get(n)!; }

  mark(m: UnitMark, dt: number, time: number) {
    // berkilat sesaat ketika dipilih, lalu tinggal garis tepi tipis supaya wujud aslinya tetap terlihat
    this.held = m.selected ? this.held + dt : 0;
    const base = this.kind === 'headlamp' ? 0.07 : this.kind === 'battery' ? 0.12 : 0.2;
    const want = m.selected ? base + 0.75 * Math.exp(-this.held * 1.5) : m.hover ? 0.5 : m.fault ? 0.5 + 0.4 * Math.sin(time * 5) : 0;
    this.haloPower = damp(this.haloPower, want, 10, dt);
    if (this.haloPower < 0.01 && !this.halo) return;
    if (!this.halo) this.makeHalo();
    const on = this.haloPower > 0.01;
    for (const h of this.haloMeshes) h.visible = on;
    this.halo!.uniforms.uPower.value = this.haloPower;
    (this.halo!.uniforms.uColor.value as THREE.Color).lerp(m.selected ? HALO_COLOR.pick : m.fault ? HALO_COLOR.fault : HALO_COLOR.hover, 1 - Math.exp(-14 * dt));
  }
  private makeHalo() {
    this.halo = haloMaterial(HALO_COLOR.pick);
    const src: THREE.Mesh[] = [];
    // isi aki tidak ikut diselubungi, supaya kotak beningnya tidak penuh garis
    const inner = ['platesP', 'platesN', 'separators', 'walls', 'straps', 'acid'].map((n) => this.parts.get(n));
    this.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).name.startsWith('label') && !inner.includes(m.parent as THREE.Group)) src.push(m); });
    for (const m of src) { const h = new THREE.Mesh(m.geometry, this.halo); h.renderOrder = 7; h.raycast = () => {}; m.add(h); this.haloMeshes.push(h); }
  }
}

/** Material salinan yang dapat berpendar. */
function glowing(name: string, color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  const m = material(name).clone(); m.name = name; m.emissive = new THREE.Color(color); m.emissiveIntensity = 0;
  return m;
}

const current = (sim: SimOutput, ids: WireId[]) => ids.reduce((a, w) => a + sim.wires[w].current, 0);
const heat = (amp: number) => Math.min(1, amp / 2.2);

function battery(lib: Library): Unit {
  const eye = glowing('batEye', '#25c06a'), u = new Unit(lib, 'battery', { batEye: eye });
  const good = new THREE.Color('#25c06a'), weak = new THREE.Color('#d8d2a4');
  u.tick = (sim) => {
    const low = sim.batteryLoaded < 11.9;
    eye.color.copy(low ? weak : good); eye.emissive.copy(eye.color); eye.emissiveIntensity = low ? 0.05 : 0.5;
  };
  return u;
}

const FUSE_WIRES: Partial<Record<ComponentId, WireId[]>> = {
  fuseHead: ['fl_fuseHead'], fuseTail: ['relayTail_fuseTail'], fuseHlpLh: ['relayHead_fuseHlpLh'], fuseHlpRh: ['relayHead_fuseHlpRh'],
};

function blade(lib: Library, id: 'fuseHead' | 'fuseTail' | 'fuseHlpLh' | 'fuseHlpRh' | 'fusibleLink'): Unit {
  const link = id === 'fusibleLink';
  const wire = glowing(link ? 'copper' : 'fuseWire', '#ff8a3a');
  const u = new Unit(lib, link ? 'fusibleLink' : 'fuse');
  const ok = u.part('elementOk'), bad = u.part('elementBlown');
  ok.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = wire; });
  // kilat singkat saat elemen putus
  const flash = new THREE.Mesh(new THREE.SphereGeometry(link ? 0.008 : 0.006, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.position.set(0, link ? 0.038 : 0.042, 0); flash.visible = false; flash.renderOrder = 9; flash.raycast = () => {};
  u.root.add(flash);
  let was = 'ok', burst = 0;
  u.tick = (sim, dt) => {
    const st = sim.fuses[id];
    if (st === 'blown' && was === 'ok') burst = 1;
    was = st;
    ok.visible = st === 'ok'; bad.visible = st !== 'ok';
    burst = Math.max(0, burst - dt * 2.6);
    flash.visible = burst > 0;
    if (burst > 0) { flash.scale.setScalar(1 + (1 - burst) * 3.5); (flash.material as THREE.MeshBasicMaterial).color.setRGB(9 * burst, 5.5 * burst, 2.2 * burst); }
    const amp = link ? sim.totalCurrent / 2.2 : current(sim, FUSE_WIRES[id] ?? []);
    wire.emissiveIntensity = damp(wire.emissiveIntensity, amp > 0.004 ? 0.35 + 1.1 * heat(amp) : 0, 8, dt);
  };
  return u;
}

function relay(lib: Library, id: 'relayHead' | 'relayTail'): Unit {
  const head = id === 'relayHead';
  const wind = glowing('copperWire', WARM), top = material(head ? 'relayTopHEAD' : 'relayTopTAIL'), contact = glowing('contact', '#9fd0ff');
  const u = new Unit(lib, 'relay', { copperWire: wind, labelRelayTop: top, contact });
  const arm = u.part('armature'), OPEN = 0.115;
  arm.rotation.z = OPEN;
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  spark.position.set(0.0252, 0.0494, 0); spark.visible = false; spark.renderOrder = 9; spark.raycast = () => {};
  u.root.add(spark);
  let angle = OPEN, speed = 0, was = false, burst = 0;
  u.tick = (sim, dt) => {
    const on = head ? sim.relayHeadOn : sim.relayTailOn;
    const coil = sim.wires[head ? 'fuseHead_headCoil' : 'fuseHead_tailCoil'].current;
    const load = current(sim, [head ? 'fl_relayHead' : 'fl_relayTail']);
    if (on !== was) { burst = load > 0.05 || was ? 1 : 0.4; was = on; }
    // pegas: menutup cepat lalu memantul sedikit, seperti bunyi "klik"
    const step = Math.min(dt, 0.033), target = on ? 0 : OPEN;
    for (let k = 0; k < 4; k++) { speed += ((target - angle) * 5200 - speed * 62) * (step / 4); angle += speed * (step / 4); if (angle < 0) { angle = 0; speed *= -0.28; } }
    arm.rotation.z = angle;
    wind.emissiveIntensity = damp(wind.emissiveIntensity, coil > 0.02 ? 0.62 : 0, 9, dt);
    contact.emissiveIntensity = damp(contact.emissiveIntensity, on && load > 0.01 ? 0.9 : 0, 9, dt);
    burst = Math.max(0, burst - dt * 6);
    spark.visible = burst > 0;
    if (burst > 0) { spark.scale.setScalar(1.6 - burst * 0.6); (spark.material as THREE.MeshBasicMaterial).color.setRGB(3 * burst, 6 * burst, 11 * burst); }
  };
  return u;
}

function comboSwitch(lib: Library): Unit {
  const u = new Unit(lib, 'comboSwitch');
  const stalk = u.part('stalk'), ring = u.part('ring'), rotor = u.part('rotor');
  // cincin ikut tuas
  const offset = ring.position.clone().sub(stalk.position);
  stalk.add(ring); ring.position.copy(offset);
  rotor.visible = false;
  let tilt = 0, turn = 0;
  u.tick = (sim, dt) => {
    const want = sim.input.dimmer === 'HI' ? 0.13 : sim.input.dimmer === 'FLASH' ? -0.17 : 0;
    tilt = damp(tilt, want, 14, dt);
    turn = damp(turn, { OFF: 0, TAIL: 0.62, HEAD: 1.24 }[sim.input.lightSwitch], 11, dt);
    stalk.rotation.y = tilt; ring.rotation.x = turn; rotor.rotation.x = turn;
  };
  return u;
}

function meter(lib: Library): Unit {
  const face = glowing('meterFace', '#ffffff'), icon = glowing('hiIcon', '#2f7bff'), needle = glowing('needle', '#ff4a1c');
  face.emissiveMap = face.map; icon.emissiveMap = icon.map;
  const u = new Unit(lib, 'meter', { meterFace: face, hiIcon: icon, needle });
  const L = u.part('needleL'), R = u.part('needleR'), dial = (f: number) => (0.75 - 1.5 * f) * Math.PI;
  let rpm = 0, hi = 0, back = 0.12;
  u.tick = (sim, dt, time) => {
    const running = sim.input.batteryVoltage >= 13.4;
    rpm = damp(rpm, running ? 0.78 + 0.012 * Math.sin(time * 5.1) : 0, 3.2, dt);
    L.rotation.z = dial(rpm / 8); R.rotation.z = dial(0);
    hi = damp(hi, sim.highIndicator ? 1 : 0, 16, dt);
    icon.emissiveIntensity = hi * 5; icon.color.set(hi > 0.4 ? '#2f7bff' : '#14324f');
    back = damp(back, sim.relayTailOn ? 0.62 : 0.1, 7, dt);
    face.emissiveIntensity = back; needle.emissiveIntensity = 0.3 + back;
  };
  return u;
}

function ground(lib: Library, id: ComponentId): Unit {
  const u = new Unit(lib, 'ground'), crust = u.part('corrosion'), bolt = u.part('bolt'), lugs = u.part('lugs');
  const home = lugs.position.clone();
  let loose = 0;
  u.tick = (sim, dt) => {
    crust.visible = id === 'groundLh' && sim.input.faults.includes('groundLhCorroded');
    // massa sakelar lepas: baut terangkat dan skun bergeser
    loose = damp(loose, id === 'groundSwitch' && sim.input.faults.includes('switchGroundOpen') ? 1 : 0, 6, dt);
    bolt.position.y = loose * 0.016; bolt.rotation.y = loose * 4;
    lugs.position.set(home.x + loose * 0.012, home.y + loose * 0.007, home.z + loose * 0.006); lugs.rotation.z = loose * 0.2;
  };
  return u;
}

function headlamp(lib: Library, id: 'headlampLh' | 'headlampRh', split: boolean): Unit {
  const u = new Unit(lib, 'headlamp'), side = id === 'headlampLh' ? 'lh' : 'rh', lamp = new LampUnit(lib, side, split);
  u.root.add(lamp.root);
  for (const [k, g] of lamp.parts) u.parts.set(k, g);
  u.tick = (sim, dt, time) => lamp.update(sim.lamps[side], dt, time);
  (u as Unit & { lamp?: LampUnit }).lamp = lamp;
  return u;
}

export function makeUnit(lib: Library, id: ComponentId, split = false): Unit & { lamp?: LampUnit } {
  switch (id) {
    case 'battery': return battery(lib);
    case 'fuseHead': case 'fuseTail': case 'fuseHlpLh': case 'fuseHlpRh': case 'fusibleLink': return blade(lib, id);
    case 'relayHead': case 'relayTail': return relay(lib, id);
    case 'comboSwitch': return comboSwitch(lib);
    case 'meter': return meter(lib);
    case 'headlampLh': case 'headlampRh': return headlamp(lib, id, split);
    default: return ground(lib, id);
  }
}

/** Tempatkan unit pada posisinya di mobil (headlamp sudah dalam koordinat mobil). */
export function place(u: Unit, id: ComponentId) {
  if (u.kind === 'headlamp') return;
  const p = PLACE[id];
  u.root.position.set(...p.at);
  if (p.rot) u.root.rotation.set(...p.rot);
}

export function makeFuseBox(lib: Library): { unit: Unit; lid(open: number): void } {
  const unit = new Unit(lib, 'fuseBox'), lid = unit.part('lid');
  return { unit, lid: (o) => { lid.rotation.x = LID_OPEN * o; } };
}
