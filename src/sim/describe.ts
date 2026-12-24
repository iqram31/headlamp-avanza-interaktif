/** Menerjemahkan hasil simulasi menjadi satu judul dan penjelasan singkat: apa yang sedang terjadi dan mengapa. */
import { FAULTS } from './engine';
import type { FaultId, SimOutput } from './types';

export interface Story { title: string; text: string; tone: 'idle' | 'on' | 'warn' }

export const num = (v: number, digits = 1): string => v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Sebab tiap gangguan, dan kondisi yang memunculkan gejalanya. */
const WHY: Record<Exclude<FaultId, 'none'>, { why: string; when: string }> = {
  fuseHlpLhBlown: { why: 'Sekring H-LP LH putus, jadi +B tidak sampai ke headlamp kiri. Headlamp kanan punya sekring sendiri sehingga tetap bekerja.', when: 'Putar sakelar ke HEAD.' },
  fuseHlpRhBlown: { why: 'Sekring H-LP RH putus, jadi +B tidak sampai ke headlamp kanan. Headlamp kiri punya sekring sendiri sehingga tetap bekerja.', when: 'Putar sakelar ke HEAD.' },
  fuseHeadBlown: { why: 'Sekring HEAD putus. Sekring ini menyuplai koil kedua relay, jadi relay HEAD dan TAIL sama-sama tidak bisa menarik kontak.', when: 'Putar sakelar ke TAIL atau HEAD.' },
  fuseTailBlown: { why: 'Relay TAIL bekerja, tetapi sekring TAIL putus sehingga arus berhenti sebelum lampu senja.', when: 'Putar sakelar ke TAIL.' },
  relayHeadCoilOpen: { why: 'Koil relay HEAD putus. Tanpa arus koil tidak ada medan magnet, kontak 30–87 tetap terbuka, dan bunyi “klik” tidak terdengar.', when: 'Putar sakelar ke HEAD.' },
  relayHeadContactStuck: { why: 'Kontak relay HEAD lengket. +B terus mengalir ke headlamp walau koil sudah tidak bermagnet, sehingga aki bisa tekor.', when: 'Putar sakelar ke OFF.' },
  relayTailCoilOpen: { why: 'Koil relay TAIL putus, jadi kontaknya tidak pernah menutup dan lampu senja tidak mendapat arus.', when: 'Putar sakelar ke TAIL.' },
  groundLhCorroded: { why: 'Massa headlamp kiri berkarat (±2 Ω). Sebagian tegangan hilang di karat, sehingga driver LED kekurangan tegangan.', when: 'Nyalakan HEAD, lalu ukur titik “Massa headlamp kiri”.' },
  connectorRhLoose: { why: 'Konektor headlamp kanan longgar. Tegangan masih ada di sisi kabel, tetapi tidak sampai ke pin lampu.', when: 'Putar sakelar ke HEAD.' },
  dimmerHiWorn: { why: 'Kontak HI di sakelar dimmer aus, jadi jalur HU tidak dibumikan. FLASH memakai kontak lain sehingga masih bekerja.', when: 'Pindahkan dimmer ke HI saat HEAD.' },
  switchGroundOpen: { why: 'Massa sakelar kombinasi lepas. Koil relay kehilangan jalan pulang, jadi relay tidak merespons sakelar.', when: 'Putar sakelar ke TAIL atau HEAD.' },
  shortHlpLhWire: { why: 'Kabel +B headlamp kiri menyentuh bodi. Arus melonjak dan sekring H-LP LH putus untuk melindungi kabel.', when: 'Putar sakelar ke HEAD.' },
  batteryWeak: { why: 'Tahanan dalam aki tinggi. Begitu lampu menarik arus, tegangan aki langsung anjlok.', when: 'Nyalakan HEAD dan perhatikan tegangan berbeban.' },
};

function symptom(sim: SimOutput): string | null {
  const { lightSwitch, dimmer } = sim.input, { lh, rh } = sim.lamps;
  const wantHigh = dimmer === 'FLASH' || (lightSwitch === 'HEAD' && dimmer === 'HI');
  const wantLow = lightSwitch === 'HEAD' && dimmer === 'LO', wantTail = lightSwitch !== 'OFF';
  const main = (l: typeof lh) => (wantHigh ? l.high : wantLow ? l.low : 0);
  if (!wantHigh && !wantLow && (lh.low + lh.high + rh.low + rh.high > 0)) return 'Headlamp tetap menyala tanpa diminta';
  if (wantHigh || wantLow) {
    const L = main(lh), R = main(rh), name = wantHigh ? 'Lampu jauh' : 'Lampu dekat';
    if (!L && !R) return !lh.position && !rh.position && lightSwitch !== 'OFF' ? 'Semua lampu padam' : `${name} padam di kedua sisi`;
    if (!L) return 'Headlamp kiri padam';
    if (!R) return 'Headlamp kanan padam';
    if (lh.flicker || rh.flicker) return `Headlamp ${lh.flicker && rh.flicker ? '' : lh.flicker ? 'kiri ' : 'kanan '}berkedip`.replace('  ', ' ');
    if (Math.abs(L - R) > 0.05) return `Headlamp ${L < R ? 'kiri' : 'kanan'} redup`;
    if (L < 0.98) return 'Kedua headlamp redup';
  }
  if (wantTail) {
    if (!lh.position && !rh.position) return 'Lampu senja padam';
    if (!lh.position || !rh.position) return `Lampu senja ${lh.position ? 'kanan' : 'kiri'} padam`;
  }
  return null;
}

/** Tambahan kalimat bila sakelar lampu kabut ON. */
function fogNote(sim: SimOutput): string {
  if (!sim.input.fog) return '';
  return sim.fog > 0
    ? ` Lampu kabut ikut menyala (${num(sim.fogCurrent)}\u00a0A) lewat rangkaiannya sendiri.`
    : ' Sakelar lampu kabut sudah ON, tetapi lampunya menunggu: baru menyala di posisi TAIL atau HEAD.';
}

function normal(sim: SimOutput): Story {
  const { lightSwitch, dimmer } = sim.input, total = num(sim.totalCurrent, 1);
  if (dimmer === 'FLASH') return {
    tone: 'on', title: lightSwitch === 'HEAD' ? 'Lampu jauh sesaat (passing)' : 'Passing dengan sakelar tidak di HEAD',
    text: 'Tuas yang ditarik membumikan terminal H dan HU sekaligus. Relay HEAD menutup, driver LED memilih lampu jauh, dan semuanya kembali seperti semula begitu tuas dilepas.',
  };
  if (lightSwitch === 'OFF') return {
    tone: 'idle', title: 'Siaga, semua lampu padam',
    text: `Kabel merah sudah bertegangan ${num(sim.batteryLoaded)}\u00a0V sampai kontak kedua relay, tetapi belum ada arus karena sakelar belum menghubungkan koil relay ke massa.`,
  };
  if (lightSwitch === 'TAIL') return {
    tone: 'on', title: 'Lampu senja menyala',
    text: `Sakelar membumikan terminal T. Koil relay TAIL menjadi magnet, kontaknya menutup, lalu arus lewat sekring TAIL menuju lampu senja kiri dan kanan. Total arus ${total}\u00a0A.`,
  };
  return dimmer === 'HI'
    ? { tone: 'on', title: 'Lampu jauh (HI) menyala', text: `Relay HEAD mengirim +B lewat dua sekring terpisah. Dimmer membumikan jalur HU, jadi driver LED menyalakan lampu jauh dan indikator biru di meter ikut menyala. Total arus ${total}\u00a0A.` }
    : { tone: 'on', title: 'Lampu dekat (LO) menyala', text: `Relay HEAD mengirim +B lewat dua sekring terpisah ke headlamp kiri dan kanan. Dimmer membumikan jalur HL, jadi driver LED menyalakan lampu dekat. Total arus ${total}\u00a0A.` };
}

export function describe(sim: SimOutput): Story {
  const active = sim.input.faults.filter((f): f is Exclude<FaultId, 'none'> => f !== 'none');
  const sign = symptom(sim);
  if (!active.length) {
    if (!sign) { const s = normal(sim); return { ...s, text: s.text + fogNote(sim) }; }
    return { tone: 'warn', title: sign, text: `Tegangan aki berbeban hanya ${num(sim.batteryLoaded)} V. Driver LED mulai mengurangi cahaya di bawah 10,5 V.` };
  }
  if (!sign) {
    const f = active[0], more = active.length > 1 ? ` (+${active.length - 1} gangguan lain)` : '';
    return { tone: 'warn', title: 'Gangguan terpasang, gejalanya belum tampak', text: `${FAULTS.find((x) => x.id === f)!.label}${more}. ${WHY[f].when}` };
  }
  return { tone: 'warn', title: sign, text: active.slice(0, 2).map((f) => WHY[f].why).join(' ') };
}
