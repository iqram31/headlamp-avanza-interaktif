/** Isi tiap komponen: nama bagian, penjelasannya, dan arah geraknya saat diurai di meja bongkar. */
import type { ComponentId } from '../sim/types';

export type Kind = 'battery' | 'fuse' | 'fusibleLink' | 'relay' | 'fuseBox' | 'comboSwitch' | 'meter' | 'ground' | 'plug' | 'headlamp';
export const KIND: Record<ComponentId, Kind> = {
  battery: 'battery', fusibleLink: 'fusibleLink', fuseHead: 'fuse', fuseTail: 'fuse', fuseHlpLh: 'fuse', fuseHlpRh: 'fuse', relayHead: 'relay', relayTail: 'relay',
  comboSwitch: 'comboSwitch', headlampLh: 'headlamp', headlampRh: 'headlamp', meter: 'meter', groundLh: 'ground', groundRh: 'ground', groundSwitch: 'ground', groundBattery: 'ground',
};

export interface PartInfo {
  /** Nama node pada model; beberapa node boleh bergerak bersama. */
  nodes: string[];
  name: string;
  note: string;
  /** Pergeseran saat terurai penuh, meter. +x = kiri mobil, +y = atas, +z = depan. */
  off: [number, number, number];
}

export const PARTS: Record<Exclude<Kind, 'fuseBox' | 'plug'>, PartInfo[]> = {
  battery: [
    { nodes: ['termP'], name: 'Terminal positif (+)', off: [0.07, 0.17, 0], note: 'Titik awal arus. Klemnya diberi tutup merah supaya kunci atau obeng tidak menghubungkan (+) langsung ke bodi.' },
    { nodes: ['termN'], name: 'Terminal negatif (−)', off: [0.07, 0.17, 0], note: 'Tersambung ke bodi lewat kabel massa. Saat servis, terminal ini dilepas paling dulu dan dipasang paling akhir.' },
    { nodes: ['lid'], name: 'Tutup dan sumbat sel', off: [0.07, 0.1, 0], note: 'Menutup rapat keenam sel. Sumbatnya dibuka untuk memeriksa tinggi elektrolit; lingkaran kecil di tengah adalah indikator kondisi aki.' },
    { nodes: ['straps'], name: 'Penghubung antarsel', off: [0.07, 0.05, 0], note: 'Batang timbal yang menyambung enam sel secara seri. Tiap sel ±2,1 V, jadi 6 × 2,1 V = 12,6 V.' },
    { nodes: ['platesP'], name: 'Pelat positif (PbO₂)', off: [0.07, 0, 0.13], note: 'Pelat timbal dioksida berwarna cokelat. Saat aki dipakai, permukaannya bereaksi dengan asam dan berubah menjadi timbal sulfat.' },
    { nodes: ['separators'], name: 'Separator', off: [0.07, 0, 0], note: 'Lembar isolator berpori di antara pelat. Ion tetap bisa lewat, tetapi pelat (+) dan (−) tidak bersentuhan. Bila robek, sel korsleting.' },
    { nodes: ['platesN'], name: 'Pelat negatif (Pb)', off: [0.07, 0, -0.13], note: 'Pelat timbal murni berpori (timbal spons), abu-abu. Melepas elektron ke rangkaian ketika aki dipakai.' },
    { nodes: ['case', 'acid', 'walls', 'label'], name: 'Kotak dan elektrolit', off: [-0.2, 0, 0], note: 'Enam ruang terpisah berisi larutan asam sulfat. Asam ini korosif: pakai sarung tangan dan kacamata.' },
  ],
  fuse: [
    { nodes: ['body', 'label'], name: 'Badan plastik transparan', off: [0.041, 0.002, -0.012], note: 'Warna menunjukkan rating: merah = 10 A. Bening supaya elemen di dalamnya bisa dilihat tanpa alat ukur.' },
    { nodes: ['elementOk', 'elementBlown'], name: 'Elemen lebur', off: [0, 0.013, 0.016], note: 'Bagian terlemah yang disengaja. Arus berlebih memanaskannya (I²R) sampai meleleh, sehingga rangkaian terputus sebelum kabel terbakar.' },
    { nodes: ['blades'], name: 'Kaki terminal', off: [-0.004, -0.004, 0], note: 'Dua bilah yang menancap di soket: satu sisi masuk, satu sisi keluar. Ujung atasnya terbuka sebagai titik uji test lamp.' },
  ],
  fusibleLink: [
    { nodes: ['window'], name: 'Tutup bening', off: [0, 0.034, 0], note: 'Jendela pemeriksaan. Elemen yang putus atau gosong langsung terlihat dari atas.' },
    { nodes: ['elementOk', 'elementBlown'], name: 'Pita elemen lebur', off: [0, 0.014, 0], note: 'Pita tembaga berbentuk S dengan bagian tengah menyempit. Tahan lonjakan arus sesaat, tetapi meleleh saat korsleting besar.' },
    { nodes: ['terminals'], name: 'Terminal', off: [0.0, -0.01, 0], note: 'Bilah lebar untuk arus puluhan ampere: satu sisi dari kabel aki, sisi lain membagi B+ ke seluruh kotak sekring.' },
    { nodes: ['body', 'label'], name: 'Rumah cartridge', off: [-0.05, 0, 0], note: 'Kotak tahan panas yang menahan percikan saat elemen putus.' },
  ],
  relay: [
    { nodes: ['cover', 'label'], name: 'Tutup', off: [-0.106, 0.006, 0], note: 'Melindungi kontak dari debu dan air. Diagram di sampingnya menunjukkan nomor kaki: 85–86 koil, 30–87 kontak.' },
    { nodes: ['armature'], name: 'Jangkar dan kontak bergerak', off: [0, 0.03, 0], note: 'Pelat besi yang ditarik koil. Saat tertarik, kontaknya menempel ke kontak tetap dan terdengar bunyi “klik”.' },
    { nodes: ['spring'], name: 'Pegas pengembali', off: [-0.018, 0.034, 0], note: 'Menarik jangkar kembali ke posisi terbuka begitu arus koil dihentikan.' },
    { nodes: ['winding'], name: 'Lilitan koil (85–86)', off: [0.004, 0, 0.05], note: 'Ratusan lilitan kawat email, tahanannya ±85 Ω pada model ini. Arus ±0,15 A cukup untuk menjadikannya magnet.' },
    { nodes: ['coil'], name: 'Inti besi dan bobin', off: [0, 0, 0.0], note: 'Inti besi memusatkan medan magnet. Bobin nilon menjadi tempat kawat digulung sekaligus isolator.' },
    { nodes: ['yoke'], name: 'Rangka (yoke)', off: [-0.034, 0, 0], note: 'Jalur balik medan magnet, dudukan engsel jangkar, dan penghantar arus dari kaki 30.' },
    { nodes: ['fixed'], name: 'Kontak tetap (87)', off: [0.036, 0, 0], note: 'Menunggu jangkar menempel. Bila sering memercik, permukaannya bisa gosong atau lengket, dan lampu tidak mau padam.' },
    { nodes: ['base'], name: 'Alas', off: [0, -0.012, 0], note: 'Dudukan plastik yang memisahkan keempat kaki supaya tidak saling bersentuhan.' },
    { nodes: ['pins'], name: 'Kaki relay', off: [0, -0.036, 0], note: '85 dan 86 = koil (arus kecil). 30 = B+ masuk, 87 = B+ keluar ke beban (arus besar).' },
  ],
  comboSwitch: [
    { nodes: ['shroud'], name: 'Penutup kolom setir', off: [0, 0.13, 0], note: 'Penutup plastik kolom setir. Dilepas untuk menjangkau modul sakelar dan konektornya.' },
    { nodes: ['ring'], name: 'Cincin putar OFF–TAIL–HEAD', off: [-0.1, 0, 0], note: 'Diputar pengemudi. TAIL menghubungkan terminal T ke massa; HEAD menghubungkan T dan H sekaligus.' },
    { nodes: ['stalk'], name: 'Tuas dimmer', off: [-0.055, 0, 0], note: 'Didorong = HI, netral = LO, ditarik dan ditahan = FLASH. Gerakannya memilih jalur HL atau HU yang dibumikan.' },
    { nodes: ['rotor'], name: 'Cakram kontak', off: [-0.03, 0.055, 0], note: 'Jalur tembaga pada cakram ini menyambung terminal T dan H ke terminal E sesuai putaran cincin.' },
    { nodes: ['body'], name: 'Modul sakelar dan konektor', off: [0, 0, 0], note: 'Rumah kontak dengan konektor lima terminal: T, H, HL, HU, dan E (massa).' },
    { nodes: ['wiper'], name: 'Tuas wiper', off: [0.055, 0, 0], note: 'Berbagi rumah dengan sakelar lampu, tetapi bukan bagian dari rangkaian headlamp.' },
  ],
  meter: [
    { nodes: ['glass'], name: 'Kaca pelindung', off: [0, 0, 0.12], note: 'Mika bening yang melindungi jarum dan panel dari debu.' },
    { nodes: ['needleL'], name: 'Jarum takometer', off: [0, 0, 0.055], note: 'Menunjukkan putaran mesin (×1000 rpm). Pada simulasi bergerak saat tegangan aki disetel ke “mesin hidup”.' },
    { nodes: ['needleR'], name: 'Jarum speedometer', off: [0, 0, 0.055], note: 'Menunjukkan kecepatan kendaraan. Mobil pada simulasi ini diam, jadi jarumnya di angka 0.' },
    { nodes: ['hiLamp'], name: 'Indikator lampu jauh', off: [0, 0.055, 0.03], note: 'LED biru yang tersambung antara output relay HEAD dan jalur HU. Menyala hanya ketika HU dibumikan (HI atau FLASH).' },
    { nodes: ['face'], name: 'Panel angka', off: [0, 0, 0.018], note: 'Lampu latarnya ikut menyala saat sakelar di posisi TAIL atau HEAD.' },
    { nodes: ['housing'], name: 'Rumah meter', off: [0, 0, -0.05], note: 'Dudukan papan sirkuit dan konektor di balik dasbor.' },
  ],
  ground: [
    { nodes: ['bolt'], name: 'Baut dan ring gerigi', off: [0, 0.042, 0], note: 'Ring gerigi menggigit cat dan karat supaya logam bertemu logam. Kendur sedikit saja, tahanan naik.' },
    { nodes: ['corrosion'], name: 'Kerak korosi', off: [0, 0.03, 0], note: 'Karat adalah penghantar buruk. Muncul saat gangguan “Massa berkarat” aktif dan membuat lampu redup atau berkedip.' },
    { nodes: ['lugs'], name: 'Skun kabel', off: [0.012, 0.02, 0], note: 'Ujung kabel massa yang dipres (crimp). Periksa kerapatan pres dan warna tembaganya.' },
    { nodes: ['plate'], name: 'Pelat bodi', off: [0, 0, 0], note: 'Bodi mobil menjadi “kabel pulang” menuju terminal (−) aki. Cat di bawah skun harus dikikis sampai logam bersih.' },
  ],
  headlamp: [
    { nodes: ['lampLens'], name: 'Lensa polikarbonat', off: [0.216, 0, 0.288], note: 'Tahan benturan dan dilapisi anti-UV. Lensa yang kusam mengurangi cahaya walau LED masih baik.' },
    { nodes: ['lampBezel'], name: 'Bezel', off: [0.14, 0, 0.186], note: 'Bingkai hitam dan krom yang menutup celah di antara reflektor.' },
    { nodes: ['lampGuide'], name: 'Pemandu cahaya lampu senja', off: [0.13, -0.085, 0.174], note: 'Batang bening yang membagi cahaya satu LED menjadi garis panjang. Menyala di posisi TAIL dan HEAD.' },
    { nodes: ['lampReflLo'], name: 'Reflektor lampu dekat', off: [0.05, 0, 0.066], note: 'Mengarahkan cahaya ke depan-bawah dengan batas terang-gelap yang tegas supaya tidak menyilaukan lawan arah.' },
    { nodes: ['lampReflHi'], name: 'Reflektor lampu jauh', off: [0.05, 0, 0.066], note: 'Memusatkan cahaya lurus ke depan untuk jarak jauh.' },
    { nodes: ['lampLedLo'], name: 'Papan LED lampu dekat', off: [0.05, 0.11, 0.066], note: 'LED ditanam di papan logam (MCPCB). Menghadap reflektor, jadi cahaya yang keluar adalah cahaya pantul.' },
    { nodes: ['lampLedHi'], name: 'Papan LED lampu jauh', off: [0.05, 0.11, 0.066], note: 'Menyala saat jalur HU dibumikan sakelar. Pada LED terintegrasi, papan ini tidak dijual terpisah.' },
    { nodes: ['lampTurn'], name: 'Lampu sein', off: [0.05, -0.125, 0.066], note: 'Ruang lampu sein di bagian bawah. Sirkuitnya terpisah dari rangkaian headlamp, jadi tidak ikut diperagakan di sini.' },
    { nodes: ['lampHousing'], name: 'Rumah lampu', off: [-0.048, 0, -0.064], note: 'Badan kedap air dengan ventilasi berfilter. Ventilasi tersumbat menyebabkan embun di dalam lensa.' },
    { nodes: ['lampHeatsink'], name: 'Pendingin (heatsink)', off: [-0.14, 0.02, -0.186], note: 'Sirip aluminium pembuang panas. LED yang kepanasan cepat redup, jadi sirip tidak boleh tertutup kotoran.' },
    { nodes: ['lampDriver'], name: 'Driver LED', off: [-0.14, -0.05, -0.186], note: 'Mengatur arus LED tetap konstan walau tegangan aki naik-turun, dan membaca pin HL/HU untuk memilih LO atau HI.' },
    { nodes: ['lampConnector'], name: 'Konektor 5 pin', off: [-0.2, -0.02, -0.266], note: 'Pin pada model ini: +B, HL, HU, TAIL, dan E. Periksa pin mundur, longgar, atau berkarat.' },
  ],
};

export const partsOf = (id: ComponentId): PartInfo[] => PARTS[KIND[id] as keyof typeof PARTS];
