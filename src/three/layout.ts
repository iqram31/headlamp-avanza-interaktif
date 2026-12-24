/** Tata letak adegan (meter). +X = kiri mobil (LH), +Y = atas, +Z = depan. Titik asal: tanah di bawah as roda depan. */
import type { ComponentId, WireId } from '../sim/types';
import anchors from './kit/anchors.json';

export type Vec3 = [number, number, number];

export const NAMES: Record<ComponentId, string> = {
  battery: 'Aki 12 V',
  fusibleLink: 'Fusible Link MAIN',
  fuseHead: 'Sekring HEAD 10 A',
  fuseTail: 'Sekring TAIL 10 A',
  fuseHlpLh: 'Sekring H-LP LH 10 A',
  fuseHlpRh: 'Sekring H-LP RH 10 A',
  relayHead: 'Relay HEAD',
  relayTail: 'Relay TAIL',
  comboSwitch: 'Sakelar Kombinasi',
  headlampLh: 'Headlamp LED Kiri (LH)',
  headlampRh: 'Headlamp LED Kanan (RH)',
  meter: 'Indikator Lampu Jauh',
  groundLh: 'Massa Bodi Kiri',
  groundRh: 'Massa Bodi Kanan',
  groundSwitch: 'Massa Sakelar',
  groundBattery: 'Massa Aki',
};
export const COMPONENT_IDS = Object.keys(NAMES) as ComponentId[];

const lamp = anchors.headlamp as Record<'pivot' | 'connector' | 'lo' | 'hi' | 'back', Vec3>;
const flip = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
export const LAMP = lamp;

/** Kotak sekring: posisi kotak dan soketnya (x, z relatif pusat kotak). Harus sama dengan tools/assets/components.ts. */
export const BOX: Vec3 = [0.49, 0.776, -0.275];
const DECK = BOX[1] + 0.0485;
const SOCKET = { fusibleLink: [-0.092, 0.07], fuseHead: [-0.041, 0.074], fuseTail: [0.001, 0.074], fuseHlpLh: [0.043, 0.074], fuseHlpRh: [0.085, 0.074], relayHead: [-0.064, -0.038], relayTail: [0.026, -0.038] } as const;
const inBox = (x: number, z: number, h = 0): Vec3 => [BOX[0] + x, DECK + h, BOX[2] + z];
const socket = (k: keyof typeof SOCKET, h: number): Vec3 => inBox(SOCKET[k][0], SOCKET[k][1], h);

export interface Placement { at: Vec3; rot?: Vec3 }
export const COLUMN_TILT = 0.42;

export const PLACE: Record<ComponentId, Placement> = {
  battery: { at: [0.47, 0.582, 0.185] },
  fusibleLink: { at: socket('fusibleLink', -0.009) },
  fuseHead: { at: socket('fuseHead', -0.0155) },
  fuseTail: { at: socket('fuseTail', -0.0155) },
  fuseHlpLh: { at: socket('fuseHlpLh', -0.0155) },
  fuseHlpRh: { at: socket('fuseHlpRh', -0.0155) },
  relayHead: { at: socket('relayHead', 0) },
  relayTail: { at: socket('relayTail', 0) },
  comboSwitch: { at: [-0.37, 0.8994, -0.9815], rot: [COLUMN_TILT, 0, 0] },
  headlampLh: { at: lamp.pivot },
  headlampRh: { at: flip(lamp.pivot) },
  meter: { at: [-0.37, 0.918, -0.853], rot: [0.2, Math.PI, 0] },
  groundLh: { at: [0.335, 0.8445, 0.575], rot: [0, 0.35, 0] },
  groundRh: { at: [-0.335, 0.8445, 0.575], rot: [0, Math.PI - 0.35, 0] },
  groundSwitch: { at: [-0.6, 0.84, -0.672], rot: [-Math.PI / 2, 0, 0] },
  groundBattery: { at: [0.655, 0.877, 0.16], rot: [0, Math.PI, 0] },
};

/** Titik tengah yang dipandang kamera dan ukuran kasar tiap komponen (untuk area klik dan jarak kamera). */
export const FOCUS: Record<ComponentId, { at: Vec3; size: Vec3; from: Vec3; dist: number }> = {
  battery: { at: [0.47, 0.69, 0.185], size: [0.25, 0.24, 0.17], from: [-0.72, 0.62, 0.5], dist: 0.86 },
  fusibleLink: { at: socket('fusibleLink', 0.02), size: [0.042, 0.055, 0.058], from: [-0.25, 0.8, 0.6], dist: 0.36 },
  fuseHead: { at: socket('fuseHead', 0.018), size: [0.04, 0.045, 0.024], from: [-0.05, 0.75, 0.7], dist: 0.32 },
  fuseTail: { at: socket('fuseTail', 0.018), size: [0.04, 0.045, 0.024], from: [0, 0.75, 0.7], dist: 0.32 },
  fuseHlpLh: { at: socket('fuseHlpLh', 0.018), size: [0.04, 0.045, 0.024], from: [0.05, 0.75, 0.7], dist: 0.32 },
  fuseHlpRh: { at: socket('fuseHlpRh', 0.018), size: [0.04, 0.045, 0.024], from: [0.1, 0.75, 0.7], dist: 0.32 },
  relayHead: { at: socket('relayHead', 0.03), size: [0.066, 0.07, 0.066], from: [-0.3, 0.7, 0.7], dist: 0.42 },
  relayTail: { at: socket('relayTail', 0.03), size: [0.066, 0.07, 0.066], from: [0.1, 0.7, 0.7], dist: 0.42 },
  comboSwitch: { at: [-0.44, 0.905, -0.985], size: [0.34, 0.12, 0.14], from: [0.5, 0.42, -0.72], dist: 0.72 },
  headlampLh: { at: [0.66, 0.855, 0.42], size: [0.42, 0.17, 0.42], from: [0.62, 0.36, 0.95], dist: 1.25 },
  headlampRh: { at: [-0.66, 0.855, 0.42], size: [0.42, 0.17, 0.42], from: [-0.62, 0.36, 0.95], dist: 1.25 },
  meter: { at: [-0.37, 0.98, -0.865], size: [0.28, 0.13, 0.08], from: [0.12, 0.42, -0.95], dist: 0.62 },
  groundLh: { at: [0.335, 0.85, 0.575], size: [0.08, 0.035, 0.07], from: [-0.1, 0.8, 0.6], dist: 0.4 },
  groundRh: { at: [-0.335, 0.85, 0.575], size: [0.08, 0.035, 0.07], from: [0.1, 0.8, 0.6], dist: 0.4 },
  groundSwitch: { at: [-0.6, 0.84, -0.68], size: [0.08, 0.07, 0.04], from: [0.35, 0.3, -0.9], dist: 0.42 },
  groundBattery: { at: [0.655, 0.882, 0.16], size: [0.08, 0.035, 0.07], from: [-0.45, 0.8, 0.5], dist: 0.4 },
};

/* ------------------------------------------------------------------ Kamera */
export interface View { eye: Vec3; aim: Vec3 }
export type ViewName = 'rangkaian' | 'depan' | 'mesin' | 'kotak' | 'kabin' | 'sorot';
export const VIEWS: Record<ViewName, View & { label: string }> = {
  rangkaian: { label: 'Seluruh rangkaian', eye: [2.3, 2.2, 2.65], aim: [0.05, 0.78, -0.22] },
  depan: { label: 'Tampak depan', eye: [2.7, 1.25, 3.25], aim: [0.1, 0.68, -0.35] },
  mesin: { label: 'Ruang mesin', eye: [0.75, 1.95, 1.55], aim: [0.12, 0.74, 0.02] },
  kotak: { label: 'Kotak sekring & relay', eye: [0.42, 1.34, 0.17], aim: [0.48, 0.835, -0.268] },
  kabin: { label: 'Kabin pengemudi', eye: [-0.1, 1.26, -1.78], aim: [-0.42, 0.9, -0.9] },
  sorot: { label: 'Pola sorot', eye: [4.3, 2.9, -2.1], aim: [-0.05, 0.62, 3.3] },
};

/* ------------------------------------------------------------------ Kabel */
type P = Vec3;
/** Titik sambung tiap kabel. */
const relayPin = (k: 'relayHead' | 'relayTail', pin: 30 | 87 | 86 | 85, h = 0.004): P => {
  const [x, z] = SOCKET[k];
  return pin === 30 ? inBox(x - 0.0325, z, h) : pin === 87 ? inBox(x + 0.0325, z, h) : pin === 86 ? inBox(x, z + 0.0335, h) : inBox(x, z - 0.0335, h);
};
const fuseIn = (k: 'fuseHead' | 'fuseTail' | 'fuseHlpLh' | 'fuseHlpRh', h = 0.004, dx = 0): P => inBox(SOCKET[k][0] + dx, SOCKET[k][1] - 0.0095, h);
const fuseOut = (k: 'fuseTail' | 'fuseHlpLh' | 'fuseHlpRh', dx = 0): P => inBox(SOCKET[k][0] + dx, SOCKET[k][1] + 0.0095, 0.003);

export const JUNCTION: Record<'junctionHL' | 'junctionHU', P> = { junctionHL: [0.262, 0.845, 0.17], junctionHU: [0.262, 0.845, 0.06] };

/** Pin konektor lampu: urutan +B, HL, HU, TAIL, E. */
export const LAMP_PIN = { B: -2, HL: -1, HU: 0, TAIL: 1, E: 2 } as const;
const pin = (side: 1 | -1, k: keyof typeof LAMP_PIN): P => [side * (lamp.connector[0] + LAMP_PIN[k] * 0.0076), lamp.connector[1], lamp.connector[2] - 0.034];

/** Jalur utama harness: titik, sumbu samping, dan sumbu atas untuk menyusun kabel dalam satu berkas. */
interface Trunk { p: P; u: P; v: P }
const T = (p: P, u: P, v: P = [0, 1, 0]): Trunk => ({ p, u, v });
const TRUNK = {
  // koridor di antara mesin dan aki
  c0: T([0.31, 0.842, -0.19], [1, 0, 0]), c1: T([0.262, 0.842, -0.08], [1, 0, 0]), c2: T([0.258, 0.842, 0.1], [1, 0, 0]), c3: T([0.258, 0.842, 0.25], [1, 0, 0]), c4: T([0.25, 0.85, 0.4], [1, 0, 0]),
  // menyeberang di belakang palang radiator
  f0: T([0.16, 0.856, 0.515], [0.35, 0, 0.94]), f1: T([-0.16, 0.856, 0.52], [0, 0, 1]), f2: T([-0.3, 0.86, 0.47], [-0.6, 0, 0.8]), f3: T([-0.42, 0.875, 0.37], [-0.75, 0, 0.66]), f4: T([-0.55, 0.885, 0.26], [-0.6, 0, 0.8]),
  // ke lampu kiri, lewat di atas tepi depan aki
  l0: T([0.36, 0.868, 0.305], [0, 0, 1]), l1: T([0.52, 0.884, 0.262], [0, 0, 1]),
  // ke kabin menembus sekat
  k0: T([0.24, 0.868, -0.26], [1, 0, 0]), k1: T([0.14, 0.885, -0.42], [0.8, 0, 0.6]), k2: T([0.0, 0.89, -0.535], [0.7, 0, 0.7]), k3: T([-0.1, 0.885, -0.66], [0.8, 0, 0.6]), k4: T([-0.24, 0.862, -0.76], [0.6, 0, 0.8]), k5: T([-0.33, 0.845, -0.86], [1, 0, 0]),
} as const;
type TrunkId = keyof typeof TRUNK;
/** Titik jalur utama dengan posisi (a, b) di dalam berkas kabel, satuan ±9 mm. */
const t = (id: TrunkId, a: number, b = 0): P => { const k = TRUNK[id], s = 0.0092; return [k.p[0] + (k.u[0] * a + k.v[0] * b) * s, k.p[1] + (k.u[1] * a + k.v[1] * b) * s, k.p[2] + (k.u[2] * a + k.v[2] * b) * s]; };

const lampDrop = (side: 1 | -1, k: keyof typeof LAMP_PIN): P => { const q = pin(side, k); return [q[0], q[1] + 0.012, q[2] - 0.034]; };
const switchPin = (k: number): P => [-0.37 - 0.012 + (k - 2) * 0.0088, 0.838, -0.955];
const above = (p: P, h: number): P => [p[0], p[1] + h, p[2]];
/** Turun dari tepi kotak sekring ke luar. */
const rimFront = (x: number, h = 0.03): P => inBox(x, 0.128, h);
const rimLeft = (z: number, h = 0.036): P => inBox(-0.137, z, h);

export interface WireRoute { points: P[]; r: number; /** arus nyata berlawanan dengan arah penamaan (kabel massa aki) */ reverse?: boolean; inBox?: boolean }
const FAT = 0.0066, MID = 0.0044, THIN = 0.0036, TRACE = 0.003;

export const ROUTES: Record<WireId, WireRoute> = {
  bat_fl: { r: FAT, points: [[0.388, 0.806, 0.212], [0.372, 0.838, 0.165], [0.335, 0.862, 0.06], [0.33, 0.868, -0.05], [0.36, 0.872, -0.13], inBox(-0.092, 0.118, 0.034), inBox(-0.092, 0.1, 0.02)] },
  bat_ground: { r: FAT, reverse: true, points: [[0.552, 0.806, 0.208], [0.566, 0.84, 0.18], [0.59, 0.884, 0.162], [0.615, 0.888, 0.16]] },
  // Jalur di dalam kotak sekring
  fl_fuseHead: { r: TRACE, inBox: true, points: [inBox(-0.072, 0.052, 0.003), inBox(-0.056, 0.05, 0.004), inBox(-0.05, 0.056, 0.004), fuseIn('fuseHead', 0.003, -0.009)] },
  fl_relayHead: { r: TRACE, inBox: true, points: [inBox(-0.1, 0.044, 0.003), inBox(-0.106, 0.03, 0.004), inBox(-0.11, -0.01, 0.004), inBox(-0.108, -0.034, 0.004), relayPin('relayHead', 30)] },
  fl_relayTail: { r: TRACE, inBox: true, points: [inBox(-0.09, 0.044, 0.003), inBox(-0.084, 0.022, 0.012), inBox(-0.03, 0.016, 0.014), inBox(-0.013, 0.006, 0.012), inBox(-0.014, -0.03, 0.005), relayPin('relayTail', 30)] },
  fuseHead_headCoil: { r: TRACE, inBox: true, points: [fuseIn('fuseHead', 0.003, -0.002), inBox(-0.046, 0.046, 0.005), inBox(-0.06, 0.026, 0.004), relayPin('relayHead', 86)] },
  fuseHead_tailCoil: { r: TRACE, inBox: true, points: [fuseIn('fuseHead', 0.003, 0.006), inBox(-0.033, 0.044, 0.006), inBox(-0.004, 0.034, 0.006), inBox(0.022, 0.018, 0.005), relayPin('relayTail', 86)] },
  relayHead_fuseHlpLh: { r: TRACE, inBox: true, points: [relayPin('relayHead', 87), inBox(-0.024, -0.03, 0.005), inBox(-0.022, 0.0, 0.007), inBox(-0.004, 0.044, 0.004), inBox(0.03, 0.05, 0.004), fuseIn('fuseHlpLh', 0.003)] },
  relayHead_fuseHlpRh: { r: TRACE, inBox: true, points: [relayPin('relayHead', 87, 0.011), inBox(-0.023, -0.042, 0.012), inBox(-0.017, 0.0, 0.014), inBox(0.01, 0.026, 0.013), inBox(0.066, 0.036, 0.008), fuseIn('fuseHlpRh', 0.003)] },
  relayTail_fuseTail: { r: TRACE, inBox: true, points: [relayPin('relayTail', 87), inBox(0.067, -0.03, 0.005), inBox(0.066, 0.002, 0.006), inBox(0.04, 0.03, 0.016), inBox(0.01, 0.044, 0.012), fuseIn('fuseTail', 0.003)] },
  // Ke lampu
  fuseHlpLh_lampLh: { r: MID, points: [fuseOut('fuseHlpLh'), rimFront(0.03, 0.034), [0.44, 0.878, -0.08], [0.4, 0.884, 0.06], [0.415, 0.886, 0.18], t('l1', -1.4, 0.6), lampDrop(1, 'B'), pin(1, 'B')] },
  fuseTail_posLh: { r: THIN, points: [fuseOut('fuseTail', 0.005), rimFront(0.0, 0.038), [0.418, 0.89, -0.08], [0.382, 0.894, 0.06], [0.4, 0.895, 0.19], t('l1', -0.4, 1.3), lampDrop(1, 'TAIL'), pin(1, 'TAIL')] },
  fuseHlpRh_lampRh: { r: MID, points: [fuseOut('fuseHlpRh'), rimFront(0.07, 0.03), [0.46, 0.866, -0.07], [0.36, 0.866, 0.03], t('c3', 1.4, 0.8), t('c4', 1.2, 0.8), t('f0', -1, 0.8), t('f1', -1, 0.8), t('f2', -1, 0.8), t('f3', -1, 0.8), t('f4', -1, 0.8), lampDrop(-1, 'B'), pin(-1, 'B')] },
  fuseTail_posRh: { r: THIN, points: [fuseOut('fuseTail', -0.005), rimFront(-0.016, 0.034), [0.392, 0.872, -0.08], [0.345, 0.874, 0.03], t('c3', 0.5, 1.5), t('c4', 0.4, 1.5), t('f0', 0, 1.5), t('f1', 0, 1.5), t('f2', 0, 1.5), t('f3', 0, 1.5), t('f4', 0, 1.5), lampDrop(-1, 'TAIL'), pin(-1, 'TAIL')] },
  // Pemilih LO (HL) dan HI (HU)
  lampLh_hl: { r: THIN, points: [pin(1, 'HL'), lampDrop(1, 'HL'), t('l1', 0.6, 0), t('l0', 0.4, 0), [0.285, 0.856, 0.235], JUNCTION.junctionHL] },
  lampRh_hl: { r: THIN, points: [pin(-1, 'HL'), lampDrop(-1, 'HL'), t('f4', 0, 0), t('f3', 0, 0), t('f2', 0, 0), t('f1', 0, 0), t('f0', 0, 0), t('c4', 0, 0), JUNCTION.junctionHL] },
  hl_switch: { r: THIN, points: [JUNCTION.junctionHL, t('c2', -1.3, 0), t('c1', -1.3, 0), t('k0', -1, 0), t('k1', -1, 0), t('k2', -1, 0), t('k3', -1, 0), t('k4', -1, 0), t('k5', -0.4, 0), above(switchPin(1), -0.012), switchPin(1)] },
  lampLh_hu: { r: THIN, points: [pin(1, 'HU'), lampDrop(1, 'HU'), t('l1', 1.6, 0.2), t('l0', 1.4, 0.2), [0.3, 0.858, 0.2], [0.285, 0.853, 0.11], JUNCTION.junctionHU] },
  lampRh_hu: { r: THIN, points: [pin(-1, 'HU'), lampDrop(-1, 'HU'), t('f4', 1, 0), t('f3', 1, 0), t('f2', 1, 0), t('f1', 1, 0), t('f0', 1, 0), t('c4', -1, 0), [0.24, 0.848, 0.2], [0.247, 0.846, 0.11], JUNCTION.junctionHU] },
  hu_switch: { r: THIN, points: [JUNCTION.junctionHU, t('c1', -0.1, 0), t('k0', 0, 0), t('k1', 0, 0), t('k2', 0, 0), t('k3', 0, 0), t('k4', 0, 0), t('k5', 0.5, 0), above(switchPin(3), -0.012), switchPin(3)] },
  // Ke kabin
  headCoil_switch: { r: THIN, points: [relayPin('relayHead', 85), inBox(-0.085, -0.082, 0.006), rimLeft(-0.078), t('k0', 1.2, 0.8), t('k1', 0.4, 1), t('k2', 0.4, 1), t('k3', 0.4, 1), t('k4', 0.4, 1), t('k5', -1.3, 0.4), above(switchPin(0), -0.012), switchPin(0)] },
  tailCoil_switch: { r: THIN, points: [relayPin('relayTail', 85), inBox(0.0, -0.079, 0.005), inBox(-0.06, -0.086, 0.012), rimLeft(-0.094, 0.042), t('k0', 1.2, 1.9), t('k1', -0.6, 1.2), t('k2', -0.6, 1.2), t('k3', -0.6, 1.2), t('k4', -0.6, 1.2), t('k5', -2.2, 0.6), above(switchPin(4), -0.014), switchPin(4)] },
  switch_ground: { r: THIN, points: [switchPin(2), above(switchPin(2), -0.02), [-0.45, 0.8, -0.86], [-0.55, 0.79, -0.74], [-0.556, 0.822, -0.684], [-0.558, 0.84, -0.682]] },
  relayHead_meter: { r: THIN, points: [relayPin('relayHead', 87, 0.018), inBox(-0.03, 0.006, 0.02), inBox(-0.1, 0.012, 0.022), rimLeft(0.004, 0.036), t('c0', -0.6, 1.6), t('k0', -0.6, 1.4), t('k1', 1.4, 0.4), t('k2', 1.4, 0.4), t('k3', 1.4, 0.6), [-0.25, 0.94, -0.74], [-0.36, 0.968, -0.782], [-0.37, 0.972, -0.8]] },
  meter_hu: { r: THIN, points: [[-0.35, 0.972, -0.8], [-0.34, 0.955, -0.77], [-0.235, 0.925, -0.72], t('k3', 1.9, -0.6), t('k2', 1.9, -0.6), t('k1', 1.9, -0.6), t('k0', 1.6, -0.4), t('c1', 0.9, -0.3), JUNCTION.junctionHU] },
  // Massa
  lampLh_ground: { r: THIN, points: [pin(1, 'E'), lampDrop(1, 'E'), [0.63, 0.892, 0.255], [0.52, 0.898, 0.31], [0.42, 0.89, 0.42], [0.4, 0.862, 0.53], [0.385, 0.8565, 0.557], [0.377, 0.8543, 0.56]] },
  lampRh_ground: { r: THIN, points: [pin(-1, 'E'), lampDrop(-1, 'E'), [-0.63, 0.895, 0.255], [-0.52, 0.902, 0.32], [-0.42, 0.893, 0.44], [-0.4, 0.862, 0.53], [-0.385, 0.8565, 0.557], [-0.377, 0.8543, 0.56]] },
};

/** Komponen berdekatan di kotak sekring; labelnya hanya muncul saat didekati atau dipilih. */
export const IN_BOX: ComponentId[] = ['fusibleLink', 'fuseHead', 'fuseTail', 'fuseHlpLh', 'fuseHlpRh', 'relayHead', 'relayTail'];

/** Pengikat di sepanjang berkas kabel. */
export const TIES: { at: Vec3; dir: Vec3; r: [number, number] }[] = (() => {
  const mid = (a: TrunkId, b: TrunkId, r: [number, number], dy = 0.004) => {
    const p = TRUNK[a].p, q = TRUNK[b].p;
    return { at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + dy, (p[2] + q[2]) / 2] as Vec3, dir: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as Vec3, r };
  };
  const big: [number, number] = [0.018, 0.015], mini: [number, number] = [0.0155, 0.0135];
  return [mid('f0', 'f1', mini), mid('f1', 'f2', mini), mid('f2', 'f3', mini), mid('f3', 'f4', mini), mid('k1', 'k2', big), mid('k2', 'k3', big), mid('k3', 'k4', big), mid('c4', 'f0', mini)];
})();
