import type { ComponentId, FaultId, LampState, SimInput, SimOutput, TestPoint, WireId, WireState } from './types';
import { WIRES } from './topology';

/**
 * Mesin simulasi rangkaian headlamp — model pembelajaran.
 * Nilai arus dan ambang adalah ILUSTRASI yang realistis untuk kelas mobil ini,
 * bukan data pabrik. Struktur rangkaian disederhanakan agar mudah dipelajari.
 */
export const PARAMS = {
  relayPullIn: 8.0, // V — tegangan minimum koil agar relay menarik kontak
  relayCoilOhm: 85, // Ω — tahanan koil relay
  ledDriverMin: 9.0, // V — di bawah ini driver LED mematikan lampu
  ledDriverFull: 10.5, // V — di atas ini kecerahan penuh (driver arus konstan)
  currentLow: 1.6, // A per sisi — lampu dekat LED (≈ 20 W)
  currentHigh: 2.1, // A per sisi — lampu jauh LED (≈ 28 W)
  currentPosition: 0.25, // A per sisi — lampu senja LED
  currentSelector: 0.02, // A — arus sinyal pemilih HL/HU per sisi
  currentFog: 1.6, // A per sisi — lampu kabut halogen (≈ 19 W)
  currentIndicator: 0.08, // A — indikator lampu jauh di meter
  batteryRint: 0.02, // Ω — tahanan dalam aki sehat
  batteryRintWeak: 0.35, // Ω — tahanan dalam aki lemah
  weakBatteryMaxV: 11.6, // V — tegangan tanpa beban aki lemah
  groundCorrodedOhm: 2.0, // Ω — tahanan massa yang berkarat
};

export const FAULTS: { id: FaultId; label: string; component: ComponentId; hint: string }[] = [
  { id: 'fuseHlpLhBlown', label: 'Sekring H-LP LH putus', component: 'fuseHlpLh', hint: 'Hanya headlamp kiri yang padam, lampu senja kiri tetap menyala.' },
  { id: 'fuseHlpRhBlown', label: 'Sekring H-LP RH putus', component: 'fuseHlpRh', hint: 'Hanya headlamp kanan yang padam.' },
  { id: 'fuseHeadBlown', label: 'Sekring HEAD (kontrol) putus', component: 'fuseHead', hint: 'Kedua relay tidak bisa bekerja: headlamp dan lampu senja padam semua.' },
  { id: 'fuseTailBlown', label: 'Sekring TAIL putus', component: 'fuseTail', hint: 'Lampu senja kiri-kanan padam, headlamp tetap normal.' },
  { id: 'relayHeadCoilOpen', label: 'Koil relay HEAD putus', component: 'relayHead', hint: 'Relay tidak berbunyi "klik", headlamp padam, tetapi lampu senja normal.' },
  { id: 'relayHeadContactStuck', label: 'Kontak relay HEAD lengket', component: 'relayHead', hint: 'Headlamp tetap menyala walau sakelar OFF — aki bisa tekor.' },
  { id: 'relayTailCoilOpen', label: 'Koil relay TAIL putus', component: 'relayTail', hint: 'Lampu senja padam di posisi TAIL maupun HEAD.' },
  { id: 'groundLhCorroded', label: 'Massa headlamp kiri berkarat', component: 'groundLh', hint: 'Lampu kiri redup atau berkedip, makin parah saat mesin mati.' },
  { id: 'connectorRhLoose', label: 'Konektor headlamp kanan longgar', component: 'headlampRh', hint: 'Tegangan ada di kabel, tetapi tidak sampai ke pin lampu kanan.' },
  { id: 'dimmerHiWorn', label: 'Kontak HI sakelar dimmer aus', component: 'comboSwitch', hint: 'Lampu jauh tidak menyala di posisi HI, tetapi FLASH (passing) masih bisa.' },
  { id: 'switchGroundOpen', label: 'Massa sakelar kombinasi lepas', component: 'groundSwitch', hint: 'Semua lampu tidak merespons sakelar sama sekali.' },
  { id: 'shortHlpLhWire', label: 'Korsleting kabel +B headlamp kiri ke bodi', component: 'fuseHlpLh', hint: 'Sekring H-LP LH putus berulang kali setiap diganti.' },
  { id: 'batteryWeak', label: 'Aki lemah (tahanan dalam tinggi)', component: 'battery', hint: 'Semua lampu redup, relay bisa gagal menarik saat tegangan anjlok.' },
];

const EMPTY_WIRE: WireState = { live: false, voltage: 0, current: 0 };

function ledBrightness(v: number): number {
  if (v < PARAMS.ledDriverMin) return 0;
  if (v >= PARAMS.ledDriverFull) return 1;
  return 0.35 + (0.65 * (v - PARAMS.ledDriverMin)) / (PARAMS.ledDriverFull - PARAMS.ledDriverMin);
}

/** Halogen tidak punya driver: cahayanya langsung turun tajam begitu tegangan turun. */
const halogenBrightness = (v: number): number => Math.min(1, Math.pow(Math.max(0, v) / 12.4, 3.4));

interface Pass {
  wires: Record<WireId, WireState>;
  lamps: { lh: LampState; rh: LampState };
  relayHeadOn: boolean;
  relayTailOn: boolean;
  highIndicator: boolean;
  fog: number;
  fogCurrent: number;
  total: number;
}

function onePass(input: SimInput, vBus: number, has: (f: FaultId) => boolean): Pass {
  const w = Object.fromEntries(WIRES.map((d) => [d.id, { ...EMPTY_WIRE }])) as Record<WireId, WireState>;
  const set = (id: WireId, voltage: number, current = 0) => {
    w[id] = { voltage: Math.max(0, voltage), current: Math.max(0, current), live: voltage >= 1 };
  };

  const { lightSwitch, dimmer } = input;
  const switchGroundOk = !has('switchGroundOpen');
  const fuseHeadOk = !has('fuseHeadBlown');
  const fuseTailOk = !has('fuseTailBlown');
  const fuseLhOk = !has('fuseHlpLhBlown') && !has('shortHlpLhWire');
  const fuseRhOk = !has('fuseHlpRhBlown');

  // --- Sirkuit kontrol (koil relay) ---
  const vCoilSupply = fuseHeadOk ? vBus : 0;
  const headContactClosed = lightSwitch === 'HEAD' || dimmer === 'FLASH';
  const tailContactClosed = lightSwitch === 'TAIL' || lightSwitch === 'HEAD';
  const headCoilIntact = !has('relayHeadCoilOpen');
  const tailCoilIntact = !has('relayTailCoilOpen');

  const headCoilCurrent = headCoilIntact && headContactClosed && switchGroundOk ? vCoilSupply / PARAMS.relayCoilOhm : 0;
  const tailCoilCurrent = tailCoilIntact && tailContactClosed && switchGroundOk ? vCoilSupply / PARAMS.relayCoilOhm : 0;
  const relayHeadOn = (headCoilCurrent > 0 && vCoilSupply >= PARAMS.relayPullIn) || has('relayHeadContactStuck');
  const relayTailOn = tailCoilCurrent > 0 && vCoilSupply >= PARAMS.relayPullIn;

  // Tegangan di sisi (−) koil: 0 bila terhubung ke massa, ≈ suplai bila sakelar terbuka (diukur lewat koil)
  const headCoilMinus = !headCoilIntact ? 0 : headCoilCurrent > 0 ? 0 : vCoilSupply;
  const tailCoilMinus = !tailCoilIntact ? 0 : tailCoilCurrent > 0 ? 0 : vCoilSupply;

  // --- Sisi beban ---
  const vHeadOut = relayHeadOn ? vBus : 0;
  const vTailOut = relayTailOn ? vBus : 0;
  const vTailFused = fuseTailOk ? vTailOut : 0;

  // Bagian dimmer pada sakelar bekerja terlepas dari ujung tuas: posisi LO selalu membumikan HL,
  // HI/FLASH membumikan HU. Yang menentukan lampu menyala atau tidak adalah suplai +B dari relay HEAD.
  const hlGrounded = switchGroundOk && dimmer === 'LO';
  const huGrounded = switchGroundOk && ((dimmer === 'HI' && !has('dimmerHiWorn')) || dimmer === 'FLASH');

  const side = (s: 'lh' | 'rh') => {
    const vPlusHarness = s === 'lh' ? (fuseLhOk ? vHeadOut : 0) : fuseRhOk ? vHeadOut : 0;
    const connectorOk = s === 'rh' ? !has('connectorRhLoose') : true;
    const vPlus = connectorOk ? vPlusHarness : 0;
    const vTailPin = connectorOk ? vTailFused : 0;
    const rGround = s === 'lh' && has('groundLhCorroded') ? PARAMS.groundCorrodedOhm : 0.01;

    const wantLow = vPlus > 0 && hlGrounded;
    const wantHigh = vPlus > 0 && huGrounded;
    const wantPos = vTailPin > 0;
    const nominal = (wantLow ? PARAMS.currentLow : 0) + (wantHigh ? PARAMS.currentHigh : 0) + (wantPos ? PARAMS.currentPosition : 0);

    // Tegangan efektif driver = tegangan suplai − drop di massa
    const vSupply = Math.max(vPlus, vTailPin);
    const drop = nominal * rGround;
    const vEff = vSupply - drop;
    let b = ledBrightness(vEff);
    let flicker = false;
    if (nominal > 0 && b === 0 && ledBrightness(vSupply) > 0) {
      // Lampu mati → arus 0 → drop hilang → lampu hidup lagi → drop muncul... = berkedip
      flicker = true;
      b = 0.3;
    } else if (rGround > 1 && nominal > 0 && vEff < PARAMS.ledDriverFull) {
      flicker = vEff < PARAMS.ledDriverMin + 0.8;
    }
    const lampCurrent = b > 0 ? nominal : 0;
    const lamp: LampState = {
      low: wantLow ? b : 0,
      high: wantHigh ? b : 0,
      position: wantPos ? (vPlus > 0 ? b : ledBrightness(vTailPin - (wantPos ? PARAMS.currentPosition * rGround : 0))) : 0,
      flicker,
    };
    const iPlus = (wantLow ? PARAMS.currentLow : 0) + (wantHigh ? PARAMS.currentHigh : 0);
    return {
      lamp,
      vPlusHarness,
      vPlus,
      iPlus: b > 0 ? iPlus : 0,
      iPos: wantPos && lamp.position > 0 ? PARAMS.currentPosition : 0,
      groundDrop: lampCurrent * rGround,
      groundCurrent: lampCurrent,
      // Pin HL/HU ditarik ke atas oleh driver bila ada suplai dan tidak dibumikan
      vHL: vPlus > 0 && !hlGrounded ? vPlus : 0,
      vHU: vPlus > 0 && !huGrounded ? vPlus : 0,
      iHL: vPlus > 0 && hlGrounded ? PARAMS.currentSelector : 0,
      iHU: vPlus > 0 && huGrounded ? PARAMS.currentSelector : 0,
    };
  };

  const L = side('lh');
  const R = side('rh');

  const highIndicator = vHeadOut > 0 && huGrounded;
  const iInd = highIndicator ? PARAMS.currentIndicator : 0;

  // Lampu kabut: relay FOG mengambil sinyal dari jalur TAIL dan dibumikan sakelarnya sendiri; bebannya langsung dari aki.
  const fogOn = input.fog && vTailFused >= PARAMS.relayPullIn;
  const fog = fogOn ? halogenBrightness(vBus) : 0;
  const iFog = fogOn ? 2 * PARAMS.currentFog * Math.pow(vBus / 12.4, 0.55) : 0; // hambatan filamen naik bersama suhunya

  const iHeadLoad = L.iPlus + R.iPlus + iInd;
  const iTailLoad = L.iPos + R.iPos;
  const iCoils = headCoilCurrent + tailCoilCurrent;
  const iSelectors = L.iHL + R.iHL + L.iHU + R.iHU;
  const total = iHeadLoad + iTailLoad + iCoils + iSelectors + iFog;

  set('bat_fl', vBus, total);
  set('bat_ground', 0, total);
  set('fl_relayHead', vBus, iHeadLoad + iSelectors);
  set('fl_relayTail', vBus, iTailLoad);
  set('fl_fuseHead', vBus, iCoils);
  set('fuseHead_headCoil', vCoilSupply, headCoilCurrent);
  set('fuseHead_tailCoil', vCoilSupply, tailCoilCurrent);
  set('headCoil_switch', headCoilMinus, headCoilCurrent);
  set('tailCoil_switch', tailCoilMinus, tailCoilCurrent);
  const switchFloat = !switchGroundOk && fuseHeadOk && (headContactClosed || tailContactClosed) ? vCoilSupply : 0;
  set('switch_ground', switchFloat, switchGroundOk ? iCoils + iSelectors : 0);
  set('relayHead_fuseHlpLh', vHeadOut, L.iPlus + L.iHL + L.iHU);
  set('relayHead_fuseHlpRh', vHeadOut, R.iPlus + R.iHL + R.iHU);
  set('fuseHlpLh_lampLh', L.vPlusHarness, L.iPlus + L.iHL + L.iHU);
  set('fuseHlpRh_lampRh', R.vPlusHarness, R.iPlus + R.iHL + R.iHU);
  set('lampLh_hl', L.vHL, L.iHL);
  set('lampRh_hl', R.vHL, R.iHL);
  set('hl_switch', Math.max(L.vHL, R.vHL), L.iHL + R.iHL);
  set('lampLh_hu', L.vHU, L.iHU);
  set('lampRh_hu', R.vHU, R.iHU);
  set('hu_switch', Math.max(L.vHU, R.vHU), L.iHU + R.iHU + iInd);
  set('relayHead_meter', vHeadOut, iInd);
  set('meter_hu', highIndicator ? 0 : Math.max(L.vHU, R.vHU), iInd);
  set('relayTail_fuseTail', vTailOut, iTailLoad);
  set('fuseTail_posLh', vTailFused, L.iPos);
  set('fuseTail_posRh', vTailFused, R.iPos);
  set('lampLh_ground', L.groundDrop, L.groundCurrent);
  set('lampRh_ground', R.groundDrop, R.groundCurrent);

  return { wires: w, lamps: { lh: L.lamp, rh: R.lamp }, relayHeadOn, relayTailOn, highIndicator, fog, fogCurrent: iFog, total };
}

export function simulate(input: SimInput): SimOutput {
  const has = (f: FaultId) => input.faults.includes(f);
  const weak = has('batteryWeak');
  const vOpen = weak ? Math.min(input.batteryVoltage, PARAMS.weakBatteryMaxV) : input.batteryVoltage;
  const rInt = weak ? PARAMS.batteryRintWeak : PARAMS.batteryRint;

  // Dua iterasi: beban menurunkan tegangan aki, tegangan memengaruhi beban.
  let pass = onePass(input, vOpen, has);
  let vLoaded = vOpen - pass.total * rInt;
  pass = onePass(input, vLoaded, has);
  vLoaded = vOpen - pass.total * rInt;

  const faultyComponents = Array.from(
    new Set(input.faults.filter((f) => f !== 'none').map((f) => FAULTS.find((x) => x.id === f)?.component).filter(Boolean) as ComponentId[]),
  );

  return {
    input,
    wires: pass.wires,
    lamps: pass.lamps,
    relayHeadOn: pass.relayHeadOn,
    relayTailOn: pass.relayTailOn,
    fuses: {
      fusibleLink: 'ok',
      fuseHead: has('fuseHeadBlown') ? 'blown' : 'ok',
      fuseTail: has('fuseTailBlown') ? 'blown' : 'ok',
      fuseHlpLh: has('fuseHlpLhBlown') || has('shortHlpLhWire') ? 'blown' : 'ok',
      fuseHlpRh: has('fuseHlpRhBlown') ? 'blown' : 'ok',
    },
    highIndicator: pass.highIndicator,
    fog: pass.fog,
    fogCurrent: pass.fogCurrent,
    totalCurrent: pass.total,
    batteryLoaded: vLoaded,
    faultyComponents,
  };
}

/* ------------------------------------------------------------------ */
/* Multimeter                                                          */
/* ------------------------------------------------------------------ */

export const TEST_POINTS: TestPoint[] = [
  { id: 'tp_bat', label: 'Terminal (+) aki', componentId: 'battery', description: 'Tegangan sumber. Normal 12,4–12,7 V mesin mati, 13,8–14,5 V mesin hidup.' },
  { id: 'tp_fl', label: 'Output fusible link MAIN', componentId: 'fusibleLink', description: 'Harus sama dengan tegangan aki. Bila 0 V, fusible link putus.' },
  { id: 'tp_fuseHead', label: 'Sisi output sekring HEAD', componentId: 'fuseHead', description: 'Suplai koil relay. Harus ≈ tegangan aki setiap saat.' },
  { id: 'tp_headCoilMinus', label: 'Relay HEAD — sisi (−) koil', componentId: 'relayHead', description: '≈ 12 V saat sakelar OFF (terukur lewat koil), ≈ 0 V saat sakelar HEAD. 0 V saat OFF berarti koil putus.' },
  { id: 'tp_relayHeadOut', label: 'Relay HEAD — terminal output', componentId: 'relayHead', description: '≈ 12 V hanya saat relay menarik (sakelar HEAD atau FLASH).' },
  { id: 'tp_fuseLhOut', label: 'Sisi output sekring H-LP LH', componentId: 'fuseHlpLh', description: 'Sama dengan output relay HEAD bila sekring baik.' },
  { id: 'tp_fuseRhOut', label: 'Sisi output sekring H-LP RH', componentId: 'fuseHlpRh', description: 'Sama dengan output relay HEAD bila sekring baik.' },
  { id: 'tp_lampRhPin', label: 'Pin +B di soket headlamp kanan (sisi lampu)', componentId: 'headlampRh', description: 'Bandingkan dengan output sekring RH. Bila berbeda, masalah ada di kabel/konektor.' },
  { id: 'tp_lampLhPin', label: 'Pin +B di soket headlamp kiri (sisi lampu)', componentId: 'headlampLh', description: 'Bandingkan dengan output sekring LH.' },
  { id: 'tp_hl', label: 'Jalur HL (pemilih lampu dekat)', componentId: 'comboSwitch', description: '≈ 12 V bila tidak dipilih, ≈ 0 V saat sakelar dimmer di LO (dibumikan sakelar).' },
  { id: 'tp_hu', label: 'Jalur HU (pemilih lampu jauh)', componentId: 'comboSwitch', description: '≈ 12 V bila tidak dipilih, ≈ 0 V saat HI atau FLASH.' },
  { id: 'tp_switchE', label: 'Terminal E sakelar kombinasi', componentId: 'groundSwitch', description: 'Harus ≈ 0 V. Bila terbaca tegangan, jalur massa sakelar terputus.' },
  { id: 'tp_groundLh', label: 'Massa headlamp kiri (uji voltage drop)', componentId: 'groundLh', description: 'Saat lampu menyala harus < 0,2 V. Lebih besar berarti massa berkarat/kendur.' },
  { id: 'tp_groundRh', label: 'Massa headlamp kanan (uji voltage drop)', componentId: 'groundRh', description: 'Saat lampu menyala harus < 0,2 V.' },
  { id: 'tp_tailOut', label: 'Sisi output sekring TAIL', componentId: 'fuseTail', description: '≈ 12 V di posisi TAIL dan HEAD.' },
];

export function measure(sim: SimOutput, tpId: string): number {
  const v = (id: WireId) => sim.wires[id].voltage;
  const has = (f: FaultId) => sim.input.faults.includes(f);
  switch (tpId) {
    case 'tp_bat':
      return sim.batteryLoaded;
    case 'tp_fl':
      return v('fl_relayHead');
    case 'tp_fuseHead':
      return v('fuseHead_headCoil');
    case 'tp_headCoilMinus':
      return v('headCoil_switch');
    case 'tp_relayHeadOut':
      return v('relayHead_fuseHlpLh');
    case 'tp_fuseLhOut':
      return has('shortHlpLhWire') ? 0 : v('fuseHlpLh_lampLh');
    case 'tp_fuseRhOut':
      return v('fuseHlpRh_lampRh');
    case 'tp_lampRhPin':
      return has('connectorRhLoose') ? 0 : v('fuseHlpRh_lampRh');
    case 'tp_lampLhPin':
      return v('fuseHlpLh_lampLh');
    case 'tp_hl':
      return v('hl_switch');
    case 'tp_hu':
      return v('hu_switch');
    case 'tp_switchE':
      return v('switch_ground');
    case 'tp_groundLh':
      return v('lampLh_ground');
    case 'tp_groundRh':
      return v('lampRh_ground');
    case 'tp_tailOut':
      return v('fuseTail_posLh');
    default:
      return 0;
  }
}

export const DEFAULT_INPUT: SimInput = { lightSwitch: 'OFF', dimmer: 'LO', fog: false, batteryVoltage: 12.6, faults: [] };
