/** Tur arus: urutan langkah yang menuntun mata siswa mengikuti arus dari aki sampai kembali ke massa. */
import type { ComponentId, SimInput, WireId } from '../sim/types';
import type { View, ViewName } from '../three/layout';

export interface TourStep {
  id: string;
  title: string;
  text: string;
  /** Pertanyaan pemantik untuk diskusi kelas. */
  ask?: { q: string; a: string };
  input: Pick<SimInput, 'lightSwitch' | 'dimmer'> & Partial<SimInput>;
  selected?: ComponentId;
  view?: ViewName;
  shot?: View;
  wires?: WireId[];
  wall?: boolean;
}

const ATAS: View = { eye: [0.95, 2.75, 1.5], aim: [0.02, 0.8, -0.1] };
const KABIN_KE_KOTAK: View = { eye: [1.45, 2.05, 0.75], aim: [0.05, 0.86, -0.5] };

export const TOUR: TourStep[] = [
  {
    id: 'peta', title: 'Peta perjalanan arus', view: 'rangkaian', input: { lightSwitch: 'HEAD', dimmer: 'LO' },
    text: 'Garis yang menyala adalah kabel yang sedang dialiri arus. Merah membawa suplai utama, oranye mengendalikan relay, kuning dan biru memilih lampu dekat atau jauh, hijau untuk lampu senja, dan abu-abu kembali ke massa.',
    ask: { q: 'Kabel mana yang harus paling tebal, dan mengapa?', a: 'Kabel merah dari aki. Semua arus rangkaian melewatinya, jadi tahanannya harus paling kecil supaya tidak panas dan tegangannya tidak turun.' },
  },
  {
    id: 'aki', title: 'Berangkat dari aki', selected: 'battery', input: { lightSwitch: 'OFF', dimmer: 'LO' }, wires: ['bat_fl', 'bat_ground'],
    text: 'Enam sel yang tersusun seri menghasilkan ±12,6 V. Terminal (+) menuju kotak sekring, sedangkan terminal (−) dibaut ke bodi. Sejak saat itu seluruh bodi mobil berfungsi sebagai kabel (−).',
    ask: { q: 'Mengapa kabel (−) aki dilepas paling dulu saat servis?', a: 'Bila kunci menyentuh bodi ketika melepas (−), tidak terjadi apa-apa karena keduanya sama-sama massa. Bila (+) dilepas dulu, kunci yang menyentuh bodi langsung menimbulkan korsleting.' },
  },
  {
    id: 'fusible', title: 'Pengaman utama', selected: 'fusibleLink', input: { lightSwitch: 'OFF', dimmer: 'LO' }, wires: ['bat_fl', 'fl_relayHead', 'fl_relayTail', 'fl_fuseHead'],
    text: 'Semua arus melewati fusible link MAIN, lalu bercabang tiga: ke kontak relay HEAD, ke kontak relay TAIL, dan ke sekring HEAD. Sakelar masih OFF, jadi ketiganya bertegangan tetapi belum ada arus yang mengalir.',
    ask: { q: 'Ada tegangan tetapi tidak ada arus. Mungkinkah?', a: 'Mungkin. Tegangan adalah dorongan, arus adalah gerakannya. Selama rangkaian belum tertutup sampai massa, elektron tidak punya jalan untuk mengalir.' },
  },
  {
    id: 'panggil', title: 'Sakelar memanggil relay', shot: KABIN_KE_KOTAK, input: { lightSwitch: 'TAIL', dimmer: 'LO' }, wires: ['fl_fuseHead', 'fuseHead_tailCoil', 'tailCoil_switch', 'switch_ground'],
    text: 'Sakelar diputar ke TAIL. Terminal T terhubung ke massa, sehingga arus kecil ±0,15 A mengalir dari sekring HEAD, melewati koil relay TAIL, turun ke sakelar, lalu ke bodi. Sakelar cukup mengurus arus kecil ini saja.',
    ask: { q: 'Mengapa arus lampu tidak dilewatkan langsung ke sakelar?', a: 'Kontak sakelar dan kabel ke kabin kecil. Arus besar akan membuatnya panas dan cepat aus, serta kabel yang panjang menurunkan tegangan lampu.' },
  },
  {
    id: 'relay', title: 'Relay TAIL menutup', selected: 'relayTail', input: { lightSwitch: 'TAIL', dimmer: 'LO' }, wires: ['fl_relayTail', 'relayTail_fuseTail', 'fuseHead_tailCoil', 'tailCoil_switch'],
    text: 'Koil yang dialiri arus menjadi magnet dan menarik jangkar. Kontak 30 dan 87 bertemu dengan bunyi “klik”, lalu arus lampu mengalir lewat jalur merah yang pendek dan tebal.',
    ask: { q: 'Relay berbunyi “klik” tetapi lampu tetap padam. Apa artinya?', a: 'Sirkuit kontrol (sakelar, koil, massa sakelar) kemungkinan baik. Cari masalah di sirkuit beban: kontak relay, sekring, kabel, konektor, atau massa lampu.' },
  },
  {
    id: 'senja', title: 'Lampu senja menyala', view: 'depan', input: { lightSwitch: 'TAIL', dimmer: 'LO' }, wires: ['relayTail_fuseTail', 'fuseTail_posLh', 'fuseTail_posRh', 'lampLh_ground', 'lampRh_ground'],
    text: 'Setelah sekring TAIL, jalur hijau bercabang ke headlamp kiri dan kanan secara paralel. Tiap sisi hanya mengambil ±0,25 A, cukup untuk menyalakan garis pemandu cahaya.',
  },
  {
    id: 'head', title: 'HEAD: relay kedua ikut bekerja', selected: 'relayHead', input: { lightSwitch: 'HEAD', dimmer: 'LO' }, wires: ['fuseHead_headCoil', 'headCoil_switch', 'fl_relayHead', 'relayHead_fuseHlpLh', 'relayHead_fuseHlpRh'],
    text: 'Di posisi HEAD, terminal H ikut dibumikan. Relay HEAD menutup dengan cara yang sama, sedangkan relay TAIL tetap bekerja. Itu sebabnya lampu senja selalu menyala bersama lampu utama.',
  },
  {
    id: 'dua-sekring', title: 'Dua sekring untuk dua lampu', view: 'kotak', input: { lightSwitch: 'HEAD', dimmer: 'LO' }, wires: ['relayHead_fuseHlpLh', 'relayHead_fuseHlpRh', 'fuseHlpLh_lampLh', 'fuseHlpRh_lampRh'],
    text: 'Keluaran relay HEAD dibagi ke sekring H-LP LH dan H-LP RH, masing-masing 10 A. Bila satu sisi bermasalah, sisi yang lain tetap menerangi jalan.',
    ask: { q: 'Apa risikonya bila kedua headlamp memakai satu sekring?', a: 'Satu korsleting membuat kedua lampu padam sekaligus di tengah malam. Pemisahan sekring adalah keputusan keselamatan.' },
  },
  {
    id: 'lo', title: 'LO: driver LED membaca jalur HL', shot: ATAS, input: { lightSwitch: 'HEAD', dimmer: 'LO' }, wires: ['lampLh_hl', 'lampRh_hl', 'hl_switch', 'switch_ground', 'fuseHlpLh_lampLh', 'fuseHlpRh_lampRh'],
    text: 'Dimmer di posisi LO membumikan jalur kuning HL. Arusnya hanya ±0,02 A, sekadar isyarat untuk driver LED. Driver lalu menyalakan LED lampu dekat yang memakai ±1,6 A per sisi.',
    ask: { q: 'Apa bedanya dengan bohlam halogen H4?', a: 'Pada halogen, arus filamen (±5 A) benar-benar melewati sakelar atau relay dimmer. Pada LED, sakelar hanya memberi sinyal, driver yang mengatur arusnya.' },
  },
  {
    id: 'pola', title: 'Pola sorot lampu dekat', view: 'sorot', wall: true, input: { lightSwitch: 'HEAD', dimmer: 'LO' }, wires: [],
    text: 'Reflektor membentuk batas terang-gelap yang tegas. Di sisi kanan, batasnya rendah supaya tidak menyilaukan pengemudi dari depan. Di sisi kiri, batasnya naik untuk menerangi bahu jalan dan rambu.',
    ask: { q: 'Mengapa yang dinaikkan sisi kiri, bukan kanan?', a: 'Indonesia memakai lajur kiri. Kendaraan dari arah berlawanan berada di sebelah kanan kita, jadi sisi itu harus tetap rendah.' },
  },
  {
    id: 'hi', title: 'HI: cahaya lurus ke depan', view: 'sorot', wall: true, input: { lightSwitch: 'HEAD', dimmer: 'HI' }, wires: [],
    text: 'Tuas didorong, massa berpindah dari HL ke HU, dan driver beralih ke LED lampu jauh (±2,1 A per sisi). Cahayanya memusat dan naik melewati batas tadi, jadi pakai hanya saat jalan kosong.',
  },
  {
    id: 'indikator', title: 'Pengingat biru di meter', view: 'kabin', input: { lightSwitch: 'HEAD', dimmer: 'HI' }, wires: ['relayHead_meter', 'meter_hu', 'hu_switch', 'switch_ground'],
    text: 'Indikator lampu jauh dipasang di antara keluaran relay HEAD dan jalur HU. Ia baru mendapat massa ketika HU dibumikan, sehingga selalu menyala bersamaan dengan lampu jauh.',
    ask: { q: 'Indikator biru menyala, tetapi lampu jauh padam. Di mana mulai mencari?', a: 'Relay HEAD dan jalur HU terbukti bekerja. Periksa bagian yang tidak dilewati indikator: sekring H-LP, kabel +B, konektor, dan massa headlamp.' },
  },
  {
    id: 'flash', title: 'FLASH: memberi isyarat', selected: 'comboSwitch', input: { lightSwitch: 'OFF', dimmer: 'FLASH' }, wires: ['headCoil_switch', 'hu_switch', 'switch_ground'],
    text: 'Tuas ditarik dan ditahan. Terminal H dan HU dibumikan bersamaan, jadi lampu jauh menyala walau sakelar masih OFF. Lepaskan tuas dan rangkaian kembali siaga.',
  },
  {
    id: 'massa', title: 'Jalan pulang lewat massa', selected: 'groundLh', input: { lightSwitch: 'HEAD', dimmer: 'LO' }, wires: ['lampLh_ground', 'lampRh_ground', 'switch_ground', 'bat_ground'],
    text: 'Setelah bekerja di lampu, arus pulang ke terminal (−) aki lewat baut massa dan bodi. Bila baut kendur atau berkarat, tahanannya naik, tegangan lampu turun, dan lampu meredup atau berkedip.',
    ask: { q: 'Bagaimana menguji massa tanpa melepas baut?', a: 'Lakukan uji voltage drop: lampu menyala, probe merah di kabel massa lampu, probe hitam di (−) aki. Hasil yang baik kurang dari 0,2 V.' },
  },
  {
    id: 'putus', title: 'Kalau satu sekring putus', view: 'depan', input: { lightSwitch: 'HEAD', dimmer: 'LO', faults: ['fuseHlpLhBlown'] }, wires: ['relayHead_fuseHlpLh', 'fuseHlpLh_lampLh', 'relayHead_fuseHlpRh', 'fuseHlpRh_lampRh', 'fuseTail_posLh'],
    text: 'Sekring H-LP LH sengaja diputus. Headlamp kiri padam, tetapi lampu senja kiri tetap menyala karena suplainya lewat sekring TAIL. Petunjuk kecil seperti ini sangat membantu diagnosis.',
    ask: { q: 'Apa kesimpulan dari lampu senja kiri yang masih menyala?', a: 'Massa dan konektor headlamp kiri kemungkinan baik, karena lampu senja memakai titik massa yang sama. Kecurigaan mengerucut ke jalur +B headlamp kiri.' },
  },
  {
    id: 'giliran', title: 'Giliran Anda', view: 'rangkaian', input: { lightSwitch: 'OFF', dimmer: 'LO' },
    text: 'Coba operasikan sakelar sendiri, bongkar tiap komponen, lalu pasang satu gangguan dan lacak dengan multimeter. Bila sudah yakin, uji kemampuan di Lab Diagnosis.',
  },
];
