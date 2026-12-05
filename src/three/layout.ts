import type { ComponentId } from '../sim/types';

export type Point = [number, number, number];

export const NAMES: Record<ComponentId, string> = {
  battery: 'Aki 12 V',
  fusibleLink: 'Fusible Link MAIN',
  fuseHead: 'Sekring HEAD 10 A',
  fuseTail: 'Sekring TAIL 10 A',
  fuseHlpLh: 'Sekring H-LP LH 10 A',
  fuseHlpRh: 'Sekring H-LP RH 10 A',
  relayHead: 'Relay HEAD',
  relayTail: 'Relay TAIL',
  comboSwitch: 'Sakelar Kombinasi Lampu',
  headlampLh: 'Headlamp LED Kiri (LH)',
  headlampRh: 'Headlamp LED Kanan (RH)',
  meter: 'Indikator Lampu Jauh (Meter)',
  groundLh: 'Massa Bodi Kiri',
  groundRh: 'Massa Bodi Kanan',
  groundSwitch: 'Massa Sakelar',
  groundBattery: 'Massa Aki',
};

// Muka kendaraan menghadap +Z. Dari depan, LH berada di kanan layar.
export const POSITIONS: Record<ComponentId | 'junctionHL' | 'junctionHU', Point> = {
  battery: [-1.88, 1.02, 1.28],
  fusibleLink: [-1.88, 1.12, 0.32],
  fuseHead: [-1.50, 1.11, 0.32],
  fuseTail: [-1.23, 1.11, 0.32],
  fuseHlpLh: [-0.96, 1.11, 0.32],
  fuseHlpRh: [-0.69, 1.11, 0.32],
  relayHead: [-1.64, 1.14, -0.03],
  relayTail: [-1.05, 1.14, -0.03],
  comboSwitch: [-1.08, 1.58, -1.18],
  headlampLh: [1.77, 1.09, 2.48],
  headlampRh: [-1.77, 1.09, 2.48],
  meter: [-1.08, 1.84, -0.77],
  groundLh: [2.38, 0.83, 1.88],
  groundRh: [-2.38, 0.83, 1.88],
  groundSwitch: [-1.88, 1.16, -0.86],
  groundBattery: [-2.38, 0.83, 0.67],
  junctionHL: [0.66, 1.09, 0.02],
  junctionHU: [0.37, 1.09, -0.23],
};

export const SCALES: Record<ComponentId, number> = {
  battery: 0.52, fusibleLink: 0.21, fuseHead: 0.19, fuseTail: 0.19,
  fuseHlpLh: 0.19, fuseHlpRh: 0.19, relayHead: 0.26, relayTail: 0.26,
  comboSwitch: 0.73, headlampLh: 0.78, headlampRh: 0.78, meter: 0.49,
  groundLh: 0.27, groundRh: 0.27, groundSwitch: 0.27, groundBattery: 0.27,
};

export const COMPONENTS = Object.keys(NAMES) as ComponentId[];
