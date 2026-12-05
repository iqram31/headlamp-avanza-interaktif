import type { ComponentId, WireId } from './types';

/** Fungsi kabel — menentukan warna di diagram dan di scene 3D. */
export type WireKind = 'power' | 'control' | 'low' | 'high' | 'tail' | 'ground' | 'indicator';

export interface WireDef {
  id: WireId;
  from: ComponentId | 'junctionHL' | 'junctionHU';
  to: ComponentId | 'junctionHL' | 'junctionHU';
  kind: WireKind;
  /** Kode warna kabel gaya Toyota (ilustrasi pembelajaran). */
  color: string;
  label: string;
}

/** Warna tampilan per fungsi kabel (hex). */
export const WIRE_KIND_COLOR: Record<WireKind, string> = {
  power: '#e53935', // merah — suplai utama +B
  control: '#fb8c00', // oranye — sirkuit kontrol koil relay
  low: '#fdd835', // kuning — lampu dekat (LO)
  high: '#42a5f5', // biru — lampu jauh (HI)
  tail: '#66bb6a', // hijau — lampu senja (TAIL)
  ground: '#9e9e9e', // abu — massa (ground)
  indicator: '#ab47bc', // ungu — indikator meter
};

export const WIRE_KIND_LABEL: Record<WireKind, string> = {
  power: 'Suplai daya utama (+B)',
  control: 'Sirkuit kontrol (koil relay)',
  low: 'Lampu dekat (LO / HL)',
  high: 'Lampu jauh (HI / HU)',
  tail: 'Lampu senja (TAIL)',
  ground: 'Massa (ground)',
  indicator: 'Indikator lampu jauh',
};

export const WIRES: WireDef[] = [
  { id: 'bat_fl', from: 'battery', to: 'fusibleLink', kind: 'power', color: 'W', label: 'Aki (+) → Fusible link MAIN' },
  { id: 'bat_ground', from: 'battery', to: 'groundBattery', kind: 'ground', color: 'W-B', label: 'Aki (−) → massa bodi/mesin' },
  { id: 'fl_relayHead', from: 'fusibleLink', to: 'relayHead', kind: 'power', color: 'R', label: 'Fusible link → kontak relay HEAD' },
  { id: 'fl_relayTail', from: 'fusibleLink', to: 'relayTail', kind: 'power', color: 'R', label: 'Fusible link → kontak relay TAIL' },
  { id: 'fl_fuseHead', from: 'fusibleLink', to: 'fuseHead', kind: 'power', color: 'R', label: 'Fusible link → sekring HEAD 10 A' },
  { id: 'fuseHead_headCoil', from: 'fuseHead', to: 'relayHead', kind: 'control', color: 'R-W', label: 'Sekring HEAD → koil relay HEAD (+)' },
  { id: 'fuseHead_tailCoil', from: 'fuseHead', to: 'relayTail', kind: 'control', color: 'R-W', label: 'Sekring HEAD → koil relay TAIL (+)' },
  { id: 'headCoil_switch', from: 'relayHead', to: 'comboSwitch', kind: 'control', color: 'R-Y', label: 'Koil relay HEAD (−) → sakelar terminal H' },
  { id: 'tailCoil_switch', from: 'relayTail', to: 'comboSwitch', kind: 'control', color: 'G', label: 'Koil relay TAIL (−) → sakelar terminal T' },
  { id: 'switch_ground', from: 'comboSwitch', to: 'groundSwitch', kind: 'ground', color: 'W-B', label: 'Sakelar terminal E → massa' },
  { id: 'relayHead_fuseHlpLh', from: 'relayHead', to: 'fuseHlpLh', kind: 'power', color: 'R-B', label: 'Output relay HEAD → sekring H-LP LH' },
  { id: 'relayHead_fuseHlpRh', from: 'relayHead', to: 'fuseHlpRh', kind: 'power', color: 'R-B', label: 'Output relay HEAD → sekring H-LP RH' },
  { id: 'fuseHlpLh_lampLh', from: 'fuseHlpLh', to: 'headlampLh', kind: 'power', color: 'R-L', label: 'Sekring H-LP LH → headlamp kiri (+B)' },
  { id: 'fuseHlpRh_lampRh', from: 'fuseHlpRh', to: 'headlampRh', kind: 'power', color: 'R-G', label: 'Sekring H-LP RH → headlamp kanan (+B)' },
  { id: 'lampLh_hl', from: 'headlampLh', to: 'junctionHL', kind: 'low', color: 'R-W', label: 'Headlamp kiri HL → percabangan HL' },
  { id: 'lampRh_hl', from: 'headlampRh', to: 'junctionHL', kind: 'low', color: 'R-W', label: 'Headlamp kanan HL → percabangan HL' },
  { id: 'hl_switch', from: 'junctionHL', to: 'comboSwitch', kind: 'low', color: 'R-W', label: 'Jalur HL → sakelar dimmer (LO)' },
  { id: 'lampLh_hu', from: 'headlampLh', to: 'junctionHU', kind: 'high', color: 'R-Y', label: 'Headlamp kiri HU → percabangan HU' },
  { id: 'lampRh_hu', from: 'headlampRh', to: 'junctionHU', kind: 'high', color: 'R-Y', label: 'Headlamp kanan HU → percabangan HU' },
  { id: 'hu_switch', from: 'junctionHU', to: 'comboSwitch', kind: 'high', color: 'R-Y', label: 'Jalur HU → sakelar dimmer (HI/FLASH)' },
  { id: 'relayHead_meter', from: 'relayHead', to: 'meter', kind: 'indicator', color: 'R-B', label: 'Output relay HEAD → indikator lampu jauh (+)' },
  { id: 'meter_hu', from: 'meter', to: 'junctionHU', kind: 'indicator', color: 'R-Y', label: 'Indikator lampu jauh (−) → jalur HU' },
  { id: 'relayTail_fuseTail', from: 'relayTail', to: 'fuseTail', kind: 'tail', color: 'G', label: 'Output relay TAIL → sekring TAIL 10 A' },
  { id: 'fuseTail_posLh', from: 'fuseTail', to: 'headlampLh', kind: 'tail', color: 'G', label: 'Sekring TAIL → lampu senja kiri' },
  { id: 'fuseTail_posRh', from: 'fuseTail', to: 'headlampRh', kind: 'tail', color: 'G', label: 'Sekring TAIL → lampu senja kanan' },
  { id: 'lampLh_ground', from: 'headlampLh', to: 'groundLh', kind: 'ground', color: 'W-B', label: 'Headlamp kiri E → massa bodi kiri' },
  { id: 'lampRh_ground', from: 'headlampRh', to: 'groundRh', kind: 'ground', color: 'W-B', label: 'Headlamp kanan E → massa bodi kanan' },
];

export const WIRE_BY_ID: Record<WireId, WireDef> = Object.fromEntries(WIRES.map((w) => [w.id, w])) as Record<WireId, WireDef>;
