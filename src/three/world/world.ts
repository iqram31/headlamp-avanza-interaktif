/** Dunia utama: mobil, komponen, kabel, dan cahaya. Semua gerak dihitung di sini, React hanya mengirim keadaan. */
import * as THREE from 'three';
import { WIRES } from '../../sim/topology';
import type { ComponentId, SimOutput, WireId } from '../../sim/types';
import { mergeByMaterial } from '../kit/assets';
import type { Library, PartData } from '../kit/assets';
import { material } from '../kit/materials';
import type { Quality } from '../kit/quality';
import { BOX, COMPONENT_IDS, IN_BOX, LAMP } from '../layout';
import { FOG_PARTS, FogLamps, HALOGEN, fogHousing } from './fog';
import { GhostGroup } from './ghost';
import { Harness } from './harness';
import { LightField } from './light';
import { Unit, makeFuseBox, makeUnit, place } from './units';
import type { LampUnit } from './lamp';

const SHELL = ['hood', 'bumperFront', 'fender', 'bumperCheek', 'frontTrim', 'grille', 'fogLamp'];
const BAY = ['bayStructure', 'radiator', 'engine', 'bayParts'];
const CABIN = ['dashboard'];
const WHEELS: [number, number, number][] = [[0.715, 0, 0], [-0.715, 0, Math.PI], [0.715, -2.655, 0], [-0.715, -2.655, Math.PI]];

export interface WorldState {
  sim: SimOutput;
  xray: boolean;
  /** Kap mesin dibuka pengguna (hanya terlihat saat sinar-X mati). */
  hood: boolean;
  selected: ComponentId | null;
  hovered: ComponentId | null;
  wire: WireId | null;
  flow: boolean;
  faults: boolean;
  /** Kabel yang disorot tur; null = semua. */
  focusWires: ReadonlySet<WireId> | null;
  wall: boolean;
  /** Kamera di kabin: setir dibuat tembus pandang supaya sakelar terlihat. */
  cabin: boolean;
}

/** Komponen yang tertutup bodi bila kap tertutup dan sinar-X mati. */
export const UNDER_HOOD = new Set<ComponentId>(['battery', 'groundBattery', 'groundLh', 'groundRh', ...IN_BOX]);
export const BEHIND_DASH = new Set<ComponentId>(['groundSwitch']);
const AT_WHEEL = new Set<ComponentId>(['comboSwitch', 'meter', 'groundSwitch']);

const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);

export class World {
  readonly root = new THREE.Group();
  readonly units = new Map<ComponentId, Unit & { lamp?: LampUnit }>();
  readonly harness: Harness;
  readonly light: LightField;
  readonly fog: FogLamps;
  /** Kecerahan studio 0..1, dibaca oleh panggung untuk cahaya lingkungan. */
  room = 1;
  private readonly shell: GhostGroup;
  private readonly bay: GhostGroup;
  private readonly cabin: GhostGroup;
  private readonly wheelhouse: GhostGroup;
  private readonly box: ReturnType<typeof makeFuseBox>;
  private readonly plugs: THREE.Group[] = [];
  private readonly flares: THREE.Sprite[] = [];
  private readonly mirror: THREE.Group | null = null;
  private readonly fogTwin: THREE.Object3D;
  private hoodAngle = 0; private lid = 0; private wall = 0; private first = true; private loose = 0;
  private readonly v = new THREE.Vector3();

  constructor(lib: Library, q: Quality) {
    const car = lib.car, pick = (names: string[]) => names.map((n) => car.get(n)).filter((p): p is PartData => !!p).map((p) => (p.name === 'fogLamp' ? fogHousing(p) : p));
    this.shell = new GhostGroup(pick(SHELL), { rim: '#6db4dd', body: '#0d2233', fill: 0.1 }, ['hood']);
    this.bay = new GhostGroup(pick(BAY), { rim: '#33566f', body: '#0b1a26', fill: 0.09 });
    this.cabin = new GhostGroup(pick(CABIN), { rim: '#4a86ab', body: '#0b1a26', fill: 0.1 });
    this.wheelhouse = new GhostGroup(pick(['steering', 'seats']), { rim: '#4a86ab', body: '#0b1a26', fill: 0.08 });
    this.root.add(this.shell.root, this.bay.root, this.cabin.root, this.wheelhouse.root);

    const hiddenSet = new Set([...SHELL, ...BAY, ...CABIN, ...FOG_PARTS, 'steering', 'seats']);
    const fixed = new THREE.Group();
    for (const [mat, geo] of mergeByMaterial([...car.values()].filter((p) => !hiddenSet.has(p.name)))) {
      const m = new THREE.Mesh(geo, material(mat));
      if (mat === 'glass') m.renderOrder = 5;
      fixed.add(m);
    }
    const place4 = WHEELS.map(([x, z, r]) => new THREE.Matrix4().makeRotationY(r).setPosition(x, 0.311, z));
    for (const [mat, geo] of mergeByMaterial([...lib.wheel.values()])) {
      const w = new THREE.InstancedMesh(geo, material(mat), 4);
      place4.forEach((m, i) => w.setMatrixAt(i, m)); w.computeBoundingSphere();
      fixed.add(w);
    }
    this.root.add(fixed);

    for (const id of COMPONENT_IDS) { const u = makeUnit(lib, id); place(u, id); this.units.set(id, u); this.root.add(u.root); }
    this.box = makeFuseBox(lib);
    this.box.unit.root.position.set(...BOX);
    this.root.add(this.box.unit.root);
    // soket kabel yang menancap pada konektor lampu
    const plugPart = lib.components.get('plug_body');
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(s * LAMP.connector[0], LAMP.connector[1], LAMP.connector[2] - 0.006);
      if (plugPart) for (const { mat, geo } of plugPart.prims) g.add(new THREE.Mesh(geo, material(mat)));
      this.plugs.push(g); this.root.add(g);
    }

    this.harness = new Harness(...q.tube);
    this.root.add(this.harness.root);
    this.fog = new FogLamps(FOG_PARTS.map((n) => car.get(n)).filter((p): p is PartData => !!p));
    this.root.add(this.fog.root);
    this.light = new LightField(q.name === 'hemat' ? 5 : 9, q.mirror, this.fog.at);
    this.root.add(this.light.root);

    // silau di depan lensa
    const tex = flareTexture();
    for (const s of [1, -1]) for (const at of [LAMP.lo, LAMP.hi]) {
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#dfeaff' }));
      f.position.set(s * (at[0] + 0.004), at[1], at[2] + 0.012); f.renderOrder = 10; f.raycast = () => {};
      this.flares.push(f); this.root.add(f);
    }
    for (const s of [1, -1]) {
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: HALOGEN }));
      f.position.set(s * this.fog.at.x, this.fog.at.y, this.fog.at.z + 0.012); f.renderOrder = 10; f.raycast = () => {};
      this.flares.push(f); this.root.add(f);
    }

    this.fogTwin = this.fog.root.clone();
    if (q.mirror) this.mirror = this.makeMirror(fixed);
  }

  /** Pantulan samar bodi di lantai: salinan terbalik yang memakai geometri yang sama. */
  private makeMirror(fixed: THREE.Group): THREE.Group {
    const g = new THREE.Group();
    g.scale.y = -1;
    g.add(fixed.clone());
    g.add(this.shell.twin(), this.bay.twin(), this.fogTwin);
    for (const id of ['headlampLh', 'headlampRh'] as const) g.add(this.units.get(id)!.root.clone());
    g.traverse((o) => { o.renderOrder -= 30; });
    this.root.add(g);
    return g;
  }

  update(s: WorldState, camera: THREE.Camera, dt: number, time: number) {
    const sel = s.selected;
    const ghostCabin = s.xray || (sel !== null && BEHIND_DASH.has(sel)), ghostWheel = sel !== null ? AT_WHEEL.has(sel) : s.cabin && s.xray;
    if (this.first) { this.shell.snap(s.xray ? 1 : 0); this.bay.snap(s.xray ? 1 : 0); this.cabin.snap(ghostCabin ? 1 : 0); this.wheelhouse.snap(ghostWheel ? 1 : 0); this.first = false; }
    this.shell.update(s.xray ? 1 : 0, dt); this.bay.update(s.xray ? 1 : 0, dt);
    this.cabin.update(ghostCabin ? 1 : 0, dt); this.wheelhouse.update(ghostWheel ? 1 : 0, dt * 1.6);
    const lift = !s.xray && (s.hood || (sel !== null && UNDER_HOOD.has(sel)));
    this.hoodAngle = damp(this.hoodAngle, lift ? -0.92 : 0, 4.2, dt);
    this.shell.swing(this.hoodAngle);
    this.lid = damp(this.lid, s.xray || lift ? 1 : 0, 3.6, dt);
    this.box.lid(this.lid);

    const loose = s.sim.input.faults.includes('connectorRhLoose') ? 1 : 0;
    this.loose = damp(this.loose, loose, 6, dt);
    this.plugs[1].position.z = LAMP.connector[2] - 0.006 - this.loose * 0.016;
    this.plugs[1].rotation.set(0.1 * this.loose, 0.16 * this.loose, 0);

    let glow = 0;
    for (const [id, u] of this.units) {
      u.tick(s.sim, dt, time);
      u.mark({ selected: sel === id, hover: s.hovered === id, fault: s.faults && s.sim.faultyComponents.includes(id) }, dt, time);
      if (u.lamp) glow = Math.max(glow, u.lamp.low, u.lamp.high, u.lamp.tail * 0.35);
    }
    const L = this.units.get('headlampLh')!.lamp!, R = this.units.get('headlampRh')!.lamp!;
    this.fog.update(s.sim.fog, dt, camera);
    this.fogTwin.visible = this.shell.solid.visible; // tanpa bemper, pantulannya tampak melayang di lantai
    glow = Math.max(glow, this.fog.level * 0.6);
    this.light.power.set(L.low, L.high, R.low, R.high);
    this.light.fog.value = this.fog.level;
    this.wall = damp(this.wall, s.wall ? 1 : 0, 4, dt);
    this.room = damp(this.room, s.wall ? 0.34 : 1 - 0.42 * glow, 3.2, dt);

    // silau mengikuti sudut pandang terhadap sumbu sorot
    const F = this.fog.level * 0.8;
    [L.low, L.high, R.low, R.high, F, F].forEach((p, i) => {
      const f = this.flares[i], hi = i < 4 && i % 2 === 1;
      f.getWorldPosition(this.v).sub(camera.position);
      const d = this.v.length(), face = Math.max(0, -this.v.z / d), up = this.v.y / d;
      const aim = hi ? Math.pow(face, 5) : Math.pow(face, 2.2) * (up > 0.02 ? 1 : 0.75);
      f.visible = p * aim > 0.01;
      const size = (0.2 + 0.5 * aim) * (0.55 + 0.13 * d);
      f.scale.set(size * 1.25, size, 1);
      f.material.opacity = Math.min(1, p * aim * 1.1);
    });

    const tail = (L.tail + R.tail) / 2;
    material('tailLamp').emissive.setRGB(0.55 * tail, 0.012 * tail, 0.02 * tail); // lampu belakang ikut menyala di posisi TAIL
    const focus = s.focusWires ?? (sel ? this.wiresOf(sel) : null);
    this.harness.update(s.sim, { flow: s.flow, focus, hover: s.wire }, dt, s.xray ? 1 : 0.8);
    if (this.mirror) this.mirror.visible = camera.position.y > 0.05;
    this.light.update(camera, this.room, this.wall, this.mirror ? 0.17 : 0);
  }

  private readonly wireSets = new Map<ComponentId, ReadonlySet<WireId>>();
  private wiresOf(id: ComponentId): ReadonlySet<WireId> {
    let s = this.wireSets.get(id);
    if (!s) { s = new Set(WIRES_OF(id)); this.wireSets.set(id, s); }
    return s;
  }
}

const WIRES_OF = (id: ComponentId): WireId[] => WIRES.filter((w) => w.from === id || w.to === id).map((w) => w.id);

function flareTexture(): THREE.Texture {
  const el = document.createElement('canvas'); el.width = el.height = 128;
  const c = el.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.07, 'rgba(235,243,255,0.75)'); g.addColorStop(0.2, 'rgba(190,214,255,0.22)'); g.addColorStop(0.5, 'rgba(140,180,255,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(el);
}
