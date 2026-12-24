/**
 * KONTRAK DATA SIMULASI — dipakai bersama oleh simulator (src/sim), UI (src/ui)
 * dan scene 3D (src/three). Jangan mengubah nama id tanpa memperbarui semua bagian.
 *
 * Model rangkaian: Toyota Avanza 1.5 G facelift 2019 (headlamp LED), versi
 * pembelajaran yang disederhanakan. Lihat src/content/components.ts untuk materi.
 */

export type ComponentId =
  | 'battery' // Aki 12 V
  | 'fusibleLink' // Fusible link MAIN (pelindung utama)
  | 'fuseHead' // Sekring HEAD 10 A — suplai koil relay (sirkuit kontrol)
  | 'fuseTail' // Sekring TAIL 10 A — lampu senja/posisi
  | 'fuseHlpLh' // Sekring H-LP LH 10 A — headlamp kiri
  | 'fuseHlpRh' // Sekring H-LP RH 10 A — headlamp kanan
  | 'relayHead' // Relay HEAD
  | 'relayTail' // Relay TAIL
  | 'comboSwitch' // Sakelar kombinasi lampu (light control + dimmer/flash)
  | 'headlampLh' // Rakitan headlamp LED kiri (LO, HI, lampu senja, driver)
  | 'headlampRh' // Rakitan headlamp LED kanan
  | 'meter' // Indikator lampu jauh di meter kombinasi
  | 'groundLh' // Titik massa bodi dekat headlamp kiri
  | 'groundRh' // Titik massa bodi dekat headlamp kanan
  | 'groundSwitch' // Titik massa sakelar (di balik dasbor)
  | 'groundBattery'; // Kabel massa aki ke bodi/mesin

export type WireId =
  | 'bat_fl' // Aki (+) → fusible link
  | 'bat_ground' // Aki (−) → massa bodi
  | 'fl_relayHead' // Fusible link → kontak relay HEAD (terminal input)
  | 'fl_relayTail' // Fusible link → kontak relay TAIL (terminal input)
  | 'fl_fuseHead' // Fusible link → sekring HEAD
  | 'fuseHead_headCoil' // Sekring HEAD → koil relay HEAD (+)
  | 'fuseHead_tailCoil' // Sekring HEAD → koil relay TAIL (+)
  | 'headCoil_switch' // Koil relay HEAD (−) → sakelar (terminal H)
  | 'tailCoil_switch' // Koil relay TAIL (−) → sakelar (terminal T)
  | 'switch_ground' // Sakelar (terminal E) → massa sakelar
  | 'relayHead_fuseHlpLh' // Kontak relay HEAD (output) → sekring H-LP LH
  | 'relayHead_fuseHlpRh' // Kontak relay HEAD (output) → sekring H-LP RH
  | 'fuseHlpLh_lampLh' // Sekring H-LP LH → headlamp kiri pin +B
  | 'fuseHlpRh_lampRh' // Sekring H-LP RH → headlamp kanan pin +B
  | 'lampLh_hl' // Headlamp kiri pin HL (pemilih LO) → percabangan HL
  | 'lampRh_hl' // Headlamp kanan pin HL → percabangan HL
  | 'hl_switch' // Percabangan HL → sakelar dimmer (terminal HL)
  | 'lampLh_hu' // Headlamp kiri pin HU (pemilih HI) → percabangan HU
  | 'lampRh_hu' // Headlamp kanan pin HU → percabangan HU
  | 'hu_switch' // Percabangan HU → sakelar dimmer (terminal HU)
  | 'relayHead_meter' // Output relay HEAD → indikator lampu jauh (+)
  | 'meter_hu' // Indikator lampu jauh (−) → jalur HU
  | 'relayTail_fuseTail' // Kontak relay TAIL → sekring TAIL
  | 'fuseTail_posLh' // Sekring TAIL → headlamp kiri pin TAIL (lampu senja)
  | 'fuseTail_posRh' // Sekring TAIL → headlamp kanan pin TAIL
  | 'lampLh_ground' // Headlamp kiri pin E → massa kiri
  | 'lampRh_ground'; // Headlamp kanan pin E → massa kanan

export type LightSwitchPos = 'OFF' | 'TAIL' | 'HEAD';
export type DimmerPos = 'LO' | 'HI' | 'FLASH';

export type FaultId =
  | 'none'
  | 'fuseHlpLhBlown'
  | 'fuseHlpRhBlown'
  | 'fuseHeadBlown'
  | 'fuseTailBlown'
  | 'relayHeadCoilOpen'
  | 'relayHeadContactStuck'
  | 'relayTailCoilOpen'
  | 'groundLhCorroded'
  | 'connectorRhLoose'
  | 'dimmerHiWorn'
  | 'switchGroundOpen'
  | 'shortHlpLhWire'
  | 'batteryWeak';

export interface SimInput {
  lightSwitch: LightSwitchPos;
  dimmer: DimmerPos;
  /** Sakelar lampu kabut. Lampunya baru menyala bila jalur TAIL juga bertegangan. */
  fog: boolean;
  /** Tegangan terminal aki saat tanpa beban, volt (10.0 – 14.5). 14.2 ≈ mesin hidup. */
  batteryVoltage: number;
  faults: FaultId[];
}

export interface WireState {
  /** Ada tegangan (relatif terhadap massa) yang cukup pada kabel, ≥ 1 V. */
  live: boolean;
  /** Tegangan kabel terhadap massa, volt. */
  voltage: number;
  /** Arus yang mengalir, ampere. 0 bila tidak ada arus. */
  current: number;
}

export interface LampState {
  /** Kecerahan 0..1 untuk tiap fungsi. */
  low: number;
  high: number;
  position: number;
  /** True bila lampu berkedip karena tegangan efektif naik-turun di sekitar batas kerja driver LED. */
  flicker: boolean;
}

export type FuseState = 'ok' | 'blown';

export interface SimOutput {
  input: SimInput;
  wires: Record<WireId, WireState>;
  lamps: { lh: LampState; rh: LampState };
  relayHeadOn: boolean;
  relayTailOn: boolean;
  fuses: Record<'fuseHead' | 'fuseTail' | 'fuseHlpLh' | 'fuseHlpRh' | 'fusibleLink', FuseState>;
  highIndicator: boolean;
  /** Kecerahan lampu kabut 0..1. Rangkaiannya terpisah dari headlamp dan tidak digambar di diagram. */
  fog: number;
  /** Arus kedua lampu kabut, ampere (sudah termasuk di totalCurrent). */
  fogCurrent: number;
  /** Total arus yang ditarik dari aki, ampere. */
  totalCurrent: number;
  /** Tegangan terminal aki saat berbeban, volt. */
  batteryLoaded: number;
  /** Komponen yang sedang rusak (dipakai untuk penanda di mode bebas, disembunyikan di mode diagnosis). */
  faultyComponents: ComponentId[];
}

/** Titik ukur multimeter (probe merah); probe hitam selalu di massa bodi. */
export interface TestPoint {
  id: string;
  label: string;
  componentId: ComponentId;
  description: string;
}
