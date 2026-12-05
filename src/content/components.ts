import type { ComponentId } from '../sim/types';

/**
 * Materi per komponen. Penanda keyakinan data:
 *  - "Terverifikasi" : bersumber dari publikasi (lihat halaman Sumber).
 *  - "Ilustrasi"     : nilai/struktur khas mobil sekelas, dipakai untuk pembelajaran.
 *                      Selalu cocokkan dengan buku pedoman reparasi / EWD resmi Toyota.
 */
export interface SpecRow {
  label: string;
  value: string;
  basis: 'Terverifikasi' | 'Ilustrasi';
}

export interface ComponentInfo {
  id: ComponentId;
  name: string;
  short: string;
  category: 'Sumber daya' | 'Pengaman' | 'Pengendali' | 'Beban' | 'Massa' | 'Indikator';
  location: string;
  function: string;
  howItWorks: string[];
  specs: SpecRow[];
  symptoms: string[];
  inspection: string[];
  safety: string[];
  trivia?: string;
}

const fuseCommon = {
  howItWorks: [
    'Sekring adalah komponen pengaman yang dipasang SERI dengan beban. Di dalamnya ada elemen lebur (logam paduan seng/timah) yang dirancang meleleh bila arus melebihi rating.',
    'Saat arus normal, elemen hanya sedikit hangat. Saat terjadi hubung singkat (korsleting), arus melonjak puluhan ampere sehingga panas I²R meningkat drastis dan elemen meleleh dalam hitungan milidetik — rangkaian terputus sebelum kabel terbakar.',
    'Sekring tipe blade (mini) memiliki dua kaki terminal dan badan plastik transparan berwarna. Warna menunjukkan rating: 10 A = merah, 15 A = biru, 20 A = kuning, 7,5 A = cokelat, 5 A = oranye muda.',
    'Kedua kaki sekring blade punya celah uji kecil di bagian atas, sehingga sekring bisa diuji dengan test lamp atau multimeter tanpa dicabut.',
  ],
  safety: [
    'Matikan sakelar lampu dan kunci kontak sebelum mencabut/memasang sekring.',
    'Gunakan pinset/penjepit sekring yang tersedia di tutup kotak sekring, bukan obeng logam.',
    'JANGAN mengganti sekring dengan rating lebih besar atau menyambungnya dengan kawat. Kabel bisa terbakar sebelum sekring putus — risiko kebakaran mobil.',
    'Jika sekring baru langsung putus lagi, berarti ada korsleting. Cari penyebabnya dulu, jangan terus mengganti sekring.',
  ],
};

export const COMPONENTS: Record<ComponentId, ComponentInfo> = {
  battery: {
    id: 'battery',
    name: 'Aki (Baterai) 12 V',
    short: 'Sumber energi listrik seluruh sistem penerangan saat mesin mati, dan penyangga tegangan saat mesin hidup.',
    category: 'Sumber daya',
    location: 'Ruang mesin, sisi depan kiri, dekat kotak sekring & relay (Engine Room R/B).',
    function:
      'Menyimpan energi dalam bentuk kimia dan melepaskannya sebagai arus listrik searah (DC) 12 volt. Pada sistem headlamp, aki menjadi titik awal semua aliran arus: arus keluar dari terminal positif (+), melewati pengaman, pengendali, dan beban (lampu), lalu kembali ke terminal negatif (−) melalui bodi mobil (sistem massa/ground).',
    howItWorks: [
      'Aki timbal-asam terdiri dari 6 sel yang dihubungkan seri. Setiap sel menghasilkan ±2,1 V sehingga total ±12,6 V saat terisi penuh.',
      'Setiap sel berisi pelat positif (timbal dioksida, PbO₂) dan pelat negatif (timbal spons, Pb) yang terendam elektrolit asam sulfat (H₂SO₄). Reaksi kimia antara pelat dan elektrolit menghasilkan beda potensial.',
      'Saat mesin hidup, alternator mengisi aki dan menaikkan tegangan sistem menjadi 13,8–14,5 V. Inilah sebabnya lampu terlihat sedikit lebih terang saat mesin hidup.',
      'Aki punya tahanan dalam (internal resistance). Aki sehat ±0,01–0,03 Ω; aki tua/sulfasi bisa ratusan miliohm. Makin besar tahanan dalam, makin besar penurunan tegangan saat dibebani (V = E − I·r).',
    ],
    specs: [
      { label: 'Tegangan nominal', value: '12 V (6 sel × ±2,1 V)', basis: 'Terverifikasi' },
      { label: 'Tegangan istirahat penuh', value: '12,6–12,7 V', basis: 'Ilustrasi' },
      { label: 'Tegangan saat mesin hidup', value: '13,8–14,5 V', basis: 'Ilustrasi' },
      { label: 'Kapasitas tipikal mobil sekelas', value: '±35–45 Ah', basis: 'Ilustrasi' },
    ],
    symptoms: [
      'Semua lampu redup, terutama saat mesin mati → aki lemah atau tahanan dalam tinggi.',
      'Relay terdengar "klik-klik" berulang saat lampu dinyalakan → tegangan anjlok di bawah tegangan tarik relay.',
      'Headlamp LED berkedip atau mati sendiri saat starter → tegangan turun di bawah batas kerja driver LED.',
      'Terminal berkerak putih/kehijauan → korosi menambah tahanan kontak.',
    ],
    inspection: [
      'Ukur tegangan istirahat (mesin mati, lampu mati, ±30 menit setelah mesin dimatikan): 12,6 V = penuh, 12,4 V = ±75%, 12,2 V = ±50%, < 12,0 V = perlu diisi.',
      'Uji beban: nyalakan headlamp LO, ukur ulang. Penurunan wajar hanya 0,1–0,3 V. Penurunan besar (> 0,5 V) menandakan tahanan dalam tinggi.',
      'Ukur tegangan mesin hidup idle: 13,8–14,5 V berarti sistem pengisian normal.',
      'Periksa kekencangan dan kebersihan terminal; bersihkan kerak dengan air hangat + soda kue, keringkan, lapisi gemuk terminal.',
    ],
    safety: [
      'Lepas terminal NEGATIF (−) lebih dulu dan pasang paling akhir, agar kunci pas tidak menyebabkan korsleting ke bodi.',
      'Gas hidrogen dari aki mudah meledak: jauhkan api dan percikan.',
      'Elektrolit (asam sulfat) korosif: gunakan kacamata dan sarung tangan.',
      'Melepas aki dapat menghapus memori radio/ECU — catat pengaturan bila perlu.',
    ],
    trivia: 'Rumus praktis: tegangan aki saat dibebani = tegangan tanpa beban − (arus × tahanan dalam). Coba di simulasi: aktifkan gangguan "Aki lemah" lalu nyalakan lampu jauh.',
  },

  fusibleLink: {
    id: 'fusibleLink',
    name: 'Fusible Link MAIN',
    short: 'Pengaman utama berkapasitas besar antara aki dan seluruh kotak sekring.',
    category: 'Pengaman',
    location: 'Di kotak sekring & relay ruang mesin, paling dekat dengan kabel positif aki.',
    function:
      'Melindungi kabel utama (kabel besar dari aki ke kotak sekring) dari kebakaran bila terjadi hubung singkat besar. Fusible link membagi suplai ke banyak sirkuit, termasuk sirkuit lampu.',
    howItWorks: [
      'Prinsipnya sama dengan sekring, tetapi rating arusnya jauh lebih besar (puluhan ampere) dan elemennya lebih tebal sehingga tahan arus lonjakan (misalnya saat banyak beban menyala bersamaan).',
      'Pada Toyota modern bentuknya berupa cartridge (kotak) yang dipasang di kotak sekring; pada mobil lama berupa potongan kabel khusus yang lebih kecil dari kabel utamanya.',
      'Bila fusible link putus, banyak sistem mati sekaligus — ini petunjuk diagnosis penting: kerusakan tunggal pada headlamp biasanya BUKAN fusible link.',
    ],
    specs: [
      { label: 'Fungsi', value: 'Pengaman kabel utama / sirkuit gabungan', basis: 'Terverifikasi' },
      { label: 'Rating', value: 'Puluhan ampere; nilai pasti lihat label kotak sekring/EWD', basis: 'Ilustrasi' },
    ],
    symptoms: ['Banyak sistem kelistrikan mati bersamaan (lampu, klakson, dll.), padahal aki penuh.'],
    inspection: [
      'Ukur tegangan di sisi output fusible link terhadap massa: harus sama dengan tegangan aki.',
      'Atau ukur kontinuitas setelah dilepas (aki dilepas dahulu): tahanan ≈ 0 Ω berarti baik.',
    ],
    safety: [
      'Lepas terminal negatif aki sebelum melepas fusible link.',
      'Fusible link putus hampir selalu akibat korsleting berat — cari sumbernya sebelum mengganti.',
    ],
  },

  fuseHead: {
    id: 'fuseHead',
    name: 'Sekring HEAD 10 A (sirkuit kontrol)',
    short: 'Mengamankan sirkuit kontrol: suplai koil relay HEAD dan relay TAIL.',
    category: 'Pengaman',
    location: 'Kotak sekring & relay ruang mesin. Kode "HEAD" tercetak di tutup kotak.',
    function:
      'Memberi tegangan +12 V ke sisi positif koil relay HEAD dan relay TAIL. Arus di sini kecil (hanya arus koil, ±0,15 A per relay), sehingga sekring 10 A sangat cukup. Pada beberapa varian kotak sekring Avanza, sekring ini tercatat sebagai "HEAD 10A – Headlight control circuit".',
    howItWorks: [
      ...fuseCommon.howItWorks,
      'Bila sekring ini putus, KEDUA relay tidak bisa bekerja sehingga lampu senja dan headlamp mati semua walau sekring H-LP dan TAIL masih baik. Ini ciri khas yang membedakannya dari kerusakan lain.',
    ],
    specs: [
      { label: 'Rating', value: '10 A (merah)', basis: 'Terverifikasi' },
      { label: 'Arus kerja', value: '±0,15–0,3 A (koil relay)', basis: 'Ilustrasi' },
    ],
    symptoms: ['Lampu senja dan headlamp tidak menyala sama sekali; relay tidak berbunyi klik.'],
    inspection: [
      'Uji kedua celah uji sekring dengan test lamp/multimeter: kedua sisi harus ≈ tegangan aki.',
      'Jika sisi input ada tegangan tetapi sisi output 0 V → sekring putus.',
      'Cabut dan lihat elemennya: putus atau gosong menandakan harus diganti dengan rating sama (10 A).',
    ],
    safety: fuseCommon.safety,
  },

  fuseTail: {
    id: 'fuseTail',
    name: 'Sekring TAIL 10 A',
    short: 'Mengamankan sirkuit lampu senja (posisi) kiri dan kanan.',
    category: 'Pengaman',
    location: 'Kotak sekring ruang mesin, kode "TAIL".',
    function:
      'Dipasang setelah kontak relay TAIL. Mengalirkan arus ke lampu senja depan (light guide LED di dalam rakitan headlamp) dan, pada mobil sebenarnya, juga lampu belakang, lampu plat nomor, dan penerangan panel.',
    howItWorks: fuseCommon.howItWorks,
    specs: [
      { label: 'Rating', value: '10 A (merah)', basis: 'Terverifikasi' },
      { label: 'Arus lampu senja depan (model)', value: '±0,25 A per sisi', basis: 'Ilustrasi' },
    ],
    symptoms: [
      'Lampu senja kiri dan kanan padam, sementara headlamp LO/HI normal.',
      'Pada mobil sebenarnya, lampu belakang dan lampu plat ikut padam.',
    ],
    inspection: [
      'Sakelar di posisi TAIL: ukur kedua sisi sekring. Input ada tegangan tetapi output 0 V → sekring putus.',
      'Bila sekring putus, periksa kemungkinan kabel lampu belakang/plat nomor terjepit (sumber korsleting yang umum).',
    ],
    safety: fuseCommon.safety,
  },

  fuseHlpLh: {
    id: 'fuseHlpLh',
    name: 'Sekring H-LP LH 10 A',
    short: 'Pengaman khusus headlamp KIRI.',
    category: 'Pengaman',
    location: 'Kotak sekring ruang mesin, kode "H-LP LH".',
    function:
      'Headlamp kiri dan kanan diberi sekring TERPISAH. Tujuannya keselamatan: bila satu sisi korsleting, hanya sisi itu yang padam — pengemudi masih punya satu lampu untuk melihat jalan.',
    howItWorks: [
      ...fuseCommon.howItWorks,
      'Sekring ini dipasang setelah kontak relay HEAD, sehingga hanya bertegangan saat relay HEAD bekerja (sakelar HEAD atau FLASH).',
    ],
    specs: [
      { label: 'Rating', value: '10 A (merah)', basis: 'Terverifikasi' },
      { label: 'Kode di kotak sekring', value: 'H-LP LH', basis: 'Terverifikasi' },
      { label: 'Arus headlamp LED kiri (model)', value: 'LO ±1,6 A / HI ±2,1 A', basis: 'Ilustrasi' },
    ],
    symptoms: [
      'Headlamp kiri padam total (LO & HI), headlamp kanan normal, lampu senja kiri tetap menyala.',
      'Sekring putus lagi setelah diganti → ada korsleting di kabel antara sekring dan headlamp kiri (misalnya kabel terkelupas tergesek bodi).',
    ],
    inspection: [
      'Sakelar di HEAD: ukur kedua celah uji. Input ≈ 12 V, output 0 V → putus.',
      'Jika putus berulang: lepas aki, lepas sekring dan konektor headlamp kiri, ukur tahanan kabel +B ke massa bodi. Normalnya tak terhingga (OL). Bila mendekati 0 Ω → kabel korsleting ke bodi.',
    ],
    safety: fuseCommon.safety,
  },

  fuseHlpRh: {
    id: 'fuseHlpRh',
    name: 'Sekring H-LP RH 10 A',
    short: 'Pengaman khusus headlamp KANAN.',
    category: 'Pengaman',
    location: 'Kotak sekring ruang mesin, kode "H-LP RH".',
    function:
      'Pasangan dari sekring H-LP LH, khusus untuk headlamp kanan. Prinsip "satu sisi satu sekring" mencegah kedua lampu padam bersamaan akibat satu gangguan.',
    howItWorks: fuseCommon.howItWorks,
    specs: [
      { label: 'Rating', value: '10 A (merah)', basis: 'Terverifikasi' },
      { label: 'Kode di kotak sekring', value: 'H-LP RH', basis: 'Terverifikasi' },
    ],
    symptoms: ['Headlamp kanan padam total, headlamp kiri normal.'],
    inspection: [
      'Ukur output sekring saat sakelar HEAD. Bila output ≈ 12 V tetapi lampu tetap mati, lanjutkan ke pemeriksaan konektor dan massa headlamp kanan.',
    ],
    safety: fuseCommon.safety,
  },

  relayHead: {
    id: 'relayHead',
    name: 'Relay HEAD',
    short: 'Sakelar elektromagnetik yang menghubungkan arus besar ke headlamp atas perintah sakelar kecil di setir.',
    category: 'Pengendali',
    location: 'Kotak sekring & relay ruang mesin.',
    function:
      'Relay memisahkan sirkuit KONTROL (arus kecil melalui sakelar di kolom setir) dari sirkuit BEBAN (arus besar ke lampu). Tanpa relay, seluruh arus headlamp harus lewat sakelar dan kabel panjang ke dasbor — kontak sakelar cepat aus/terbakar dan tegangan di lampu turun karena kabel panjang.',
    howItWorks: [
      'Relay punya 4 terminal: 2 untuk KOIL (kumparan) dan 2 untuk KONTAK. Pada relay mini Toyota umumnya diberi nomor 1–2 (koil) dan 3–5 (kontak); pada standar ISO dikenal 85–86 (koil) dan 30–87 (kontak).',
      'Saat sakelar lampu di posisi HEAD (atau tuas ditarik ke FLASH), sakelar menghubungkan sisi (−) koil ke massa. Arus mengalir dari sekring HEAD → koil → sakelar → massa.',
      'Arus koil (±0,15 A) membangkitkan medan magnet pada inti besi. Medan magnet menarik armature (lempeng besi berengsel) melawan pegas, sehingga kontak menutup dan arus besar mengalir dari fusible link ke sekring H-LP LH & RH.',
      'Saat sakelar dimatikan, arus koil berhenti, medan magnet hilang, pegas mengembalikan armature dan kontak terbuka.',
      'Relay butuh tegangan minimum (tegangan tarik/pull-in) untuk bekerja. Pada model ini ±8 V. Aki yang sangat lemah dapat membuat relay gagal menarik.',
    ],
    specs: [
      { label: 'Tipe', value: 'Relay 4 terminal, normally open (NO)', basis: 'Ilustrasi' },
      { label: 'Tahanan koil', value: '±70–90 Ω (model: 85 Ω)', basis: 'Ilustrasi' },
      { label: 'Tegangan tarik', value: '±7–8 V (model: 8 V)', basis: 'Ilustrasi' },
    ],
    symptoms: [
      'Headlamp mati, tidak ada bunyi "klik" dari relay saat sakelar diputar → koil putus atau sirkuit kontrol terputus.',
      'Relay berbunyi klik tetapi lampu tetap mati → kontak relay aus/gosong, atau masalah di sisi beban.',
      'Headlamp tetap menyala walau sakelar OFF → kontak relay lengket (welded). Bahaya: aki tekor semalaman.',
    ],
    inspection: [
      'Uji bunyi: minta rekan memutar sakelar HEAD sambil Anda menyentuh relay — harus terasa/terdengar klik.',
      'Uji dinamis di mobil: ukur sisi (−) koil terhadap massa. Saat sakelar OFF ≈ 12 V (tegangan "tembus" lewat koil), saat HEAD ≈ 0 V. Bila 0 V terus di posisi OFF → koil putus atau suplai sekring HEAD hilang.',
      'Uji statis di meja: ukur tahanan koil (±70–90 Ω). Beri 12 V ke koil, lalu ukur kontinuitas kontak: harus ≈ 0 Ω saat diberi tegangan dan OL saat tidak.',
      'Cara cepat: tukar dengan relay lain yang sama tipenya (misalnya relay TAIL/klakson bila identik) untuk memastikan.',
    ],
    safety: [
      'Cabut relay saat sakelar lampu OFF.',
      'Saat uji di meja, gunakan kabel dengan sekring dan jangan hubungkan terminal kontak langsung ke aki tanpa beban.',
      'Koil relay menghasilkan tegangan induksi balik saat diputus — ini sebabnya modul elektronik tidak boleh disambung sembarangan ke sirkuit koil.',
    ],
    trivia: 'Coba di simulasi: pilih gangguan "Kontak relay HEAD lengket", lalu putar sakelar ke OFF. Lampu tetap menyala, karena suplai +B ke lampu tidak lagi diputus relay, sedangkan sakelar dimmer tetap membumikan jalur HL (LO) atau HU (HI). Pertanyaan: apa yang terjadi pada aki bila mobil diparkir semalaman dalam kondisi ini?',
  },

  relayTail: {
    id: 'relayTail',
    name: 'Relay TAIL',
    short: 'Relay untuk lampu senja (posisi), lampu belakang, dan lampu plat nomor.',
    category: 'Pengendali',
    location: 'Kotak sekring & relay ruang mesin (pada beberapa varian di kotak sekring kabin).',
    function:
      'Bekerja sama seperti relay HEAD, tetapi diaktifkan pada posisi sakelar TAIL maupun HEAD. Jadi setiap kali headlamp menyala, lampu senja juga menyala — sesuai aturan lalu lintas.',
    howItWorks: [
      'Sisi (+) koil mendapat suplai dari sekring HEAD (sirkuit kontrol).',
      'Sakelar membumikan sisi (−) koil melalui terminal T pada posisi TAIL dan HEAD.',
      'Kontak menutup dan meneruskan arus ke sekring TAIL lalu ke lampu senja kiri dan kanan.',
    ],
    specs: [{ label: 'Tipe', value: 'Relay 4 terminal, NO', basis: 'Ilustrasi' }],
    symptoms: ['Lampu senja padam di posisi TAIL dan HEAD, sekring TAIL baik.'],
    inspection: ['Sama seperti relay HEAD: uji bunyi klik, ukur sisi (−) koil, ukur tahanan koil, uji kontak.'],
    safety: ['Cabut/pasang relay dengan sakelar OFF.'],
  },

  comboSwitch: {
    id: 'comboSwitch',
    name: 'Sakelar Kombinasi Lampu (Light Control & Dimmer Switch)',
    short: 'Tuas di kolom setir untuk memilih OFF/TAIL/HEAD dan lampu dekat/jauh/passing.',
    category: 'Pengendali',
    location: 'Kolom kemudi, tuas sebelah kanan pada Avanza (setir kanan). Terhubung ke harness dasbor.',
    function:
      'Sakelar ini adalah "otak manual" sistem lampu. Ujung tuas yang diputar (light control switch) memilih OFF, TAIL (senja), atau HEAD (utama). Gerakan tuas maju/mundur (dimmer switch) memilih LO (dekat), HI (jauh), atau FLASH/passing (lampu jauh sesaat).',
    howItWorks: [
      'Pada model rangkaian ini, sakelar bekerja di SISI MASSA (ground-side switching): sakelar tidak mengalirkan arus lampu, hanya menghubungkan sirkuit ke massa. Ini umum pada Toyota dan membuat kontak sakelar awet karena arusnya kecil.',
      'Terminal T: dibumikan pada posisi TAIL dan HEAD → mengaktifkan relay TAIL.',
      'Terminal H: dibumikan pada posisi HEAD → mengaktifkan relay HEAD. Pada posisi FLASH terminal H juga dibumikan walau ujung tuas OFF — itulah sebabnya passing bisa dipakai siang hari tanpa menyalakan lampu.',
      'Terminal HL: dibumikan setiap kali tuas di posisi LO → memerintahkan modul LED menyalakan lampu dekat. Lampu baru benar-benar menyala bila modul mendapat +B dari relay HEAD.',
      'Terminal HU: dibumikan saat tuas HI atau FLASH → memerintahkan lampu jauh dan menyalakan indikator biru di meter (juga hanya bila relay HEAD bekerja).',
      'Jadi bagian dimmer hanya MEMILIH lampu mana (LO atau HI), sedangkan ujung tuas (melalui relay) menentukan ADA atau TIDAK suplai ke lampu.',
      'Terminal E: massa sakelar, disambungkan ke titik massa bodi di balik dasbor. Bila putus, SEMUA fungsi sakelar mati.',
    ],
    specs: [
      { label: 'Posisi ujung tuas', value: 'OFF – TAIL – HEAD', basis: 'Terverifikasi' },
      { label: 'Posisi tuas', value: 'LO (netral) – HI (dorong) – FLASH (tarik, kembali sendiri)', basis: 'Ilustrasi' },
      { label: 'Arus melalui kontak', value: 'Kecil: arus koil relay & sinyal (< 0,5 A)', basis: 'Ilustrasi' },
    ],
    symptoms: [
      'Lampu jauh tidak menyala di posisi HI tetapi FLASH bisa → kontak HI di dalam sakelar aus.',
      'Semua lampu tidak merespons sakelar → massa sakelar lepas atau konektor sakelar longgar.',
      'Lampu berkedip saat tuas disentuh → kontak sakelar kotor/aus.',
    ],
    inspection: [
      'Lepas konektor sakelar, ukur kontinuitas antar terminal di setiap posisi, cocokkan dengan tabel kontinuitas di buku pedoman reparasi.',
      'Di mobil: ukur terminal E terhadap massa bodi — harus ≈ 0 V / < 1 Ω.',
      'Ukur jalur HL/HU: ≈ 12 V saat tidak dipilih, turun ≈ 0 V saat dipilih. Bila tetap 12 V saat dipilih → kontak sakelar tidak menutup.',
    ],
    safety: [
      'Bongkar cover kolom setir dengan hati-hati: ada spiral cable dan konektor airbag di dekatnya. Lepas terminal negatif aki dan tunggu ±90 detik sebelum bekerja di sekitar airbag.',
    ],
  },

  headlampLh: {
    id: 'headlampLh',
    name: 'Headlamp LED Kiri (LH)',
    short: 'Rakitan lampu utama kiri: LED lampu dekat, LED lampu jauh, light guide lampu senja, dan driver elektronik.',
    category: 'Beban',
    location: 'Sudut depan kiri mobil. Konektor di bagian belakang rumah lampu, diakses dari ruang mesin.',
    function:
      'Mengubah energi listrik menjadi cahaya untuk menerangi jalan (LO dan HI) dan menandai posisi kendaraan (lampu senja). Avanza 1.5 G facelift 2019 sudah menggunakan lampu utama LED dari pabrik.',
    howItWorks: [
      'LED (Light Emitting Diode) adalah semikonduktor yang memancarkan cahaya saat arus mengalir arah maju. LED tidak bisa langsung diberi 12 V — perlu DRIVER yang mengatur arus agar konstan.',
      'Driver LED berada di dalam rakitan headlamp. Ia menerima +B dari sekring H-LP, massa dari pin E, dan perintah dari pin HL/HU. Driver menjaga arus LED tetap stabil meskipun tegangan aki berubah antara ±10–15 V.',
      'Di bawah tegangan minimum (model: 9 V) driver memutus LED untuk melindunginya — lampu mati atau berkedip bila tegangan naik-turun di sekitar batas ini.',
      'LED menghasilkan panas di bagian belakang chip, bukan di cahayanya. Karena itu ada heatsink (pendingin aluminium) di belakang modul. Heatsink yang tertutup kotoran memperpendek umur LED.',
      'Pin konektor (model pembelajaran): +B (suplai dari sekring H-LP), HL (perintah lampu dekat), HU (perintah lampu jauh), TAIL (suplai lampu senja), E (massa).',
    ],
    specs: [
      { label: 'Jenis lampu utama', value: 'LED (pabrikan) — Avanza facelift 2019', basis: 'Terverifikasi' },
      { label: 'Penggantian bila mati', value: 'Satu rakitan (assy), bukan per bohlam; disarankan di diler', basis: 'Terverifikasi' },
      { label: 'Kisaran harga assy (2019)', value: '±Rp 2 jutaan per sisi', basis: 'Terverifikasi' },
      { label: 'Arus LO / HI / senja (model)', value: '±1,6 A / ±2,1 A / ±0,25 A', basis: 'Ilustrasi' },
      { label: 'Jumlah & susunan pin', value: 'Model 5 pin; susunan pasti lihat EWD', basis: 'Ilustrasi' },
    ],
    symptoms: [
      'Satu sisi mati total → periksa sekring H-LP sisi itu, konektor, dan massa sebelum memvonis lampu rusak.',
      'Redup atau berkedip, makin parah saat mesin mati → massa berkarat/kendur atau tegangan aki rendah.',
      'Lampu jauh tidak menyala tetapi indikator biru menyala → kemungkinan modul HI di dalam lampu rusak.',
      'Embun di dalam lampu → seal/ventilasi rusak; kelembapan dapat merusak driver.',
    ],
    inspection: [
      'Ukur di soket (sisi kabel) dengan konektor tetap terpasang (back-probe): pin +B ≈ 12 V saat HEAD, pin E < 0,2 V terhadap massa saat lampu menyala (uji voltage drop).',
      'Bandingkan dengan sisi lainnya yang normal — teknik "bandingkan kiri-kanan" sangat efektif.',
      'Jangan menusuk isolasi kabel dengan jarum: lubang kecil memicu korosi di dalam kabel.',
      'Setel ulang arah sorot (aiming) setelah penggantian rakitan.',
    ],
    safety: [
      'Jangan menatap LED yang menyala dari dekat.',
      'Jangan memberi 12 V langsung ke pin LED tanpa melalui driver — LED bisa rusak permanen.',
      'Penggantian dengan lampu aftermarket berdaya besar dapat membebani kabel dan relay; gunakan suku cadang sesuai spesifikasi pabrik.',
    ],
  },

  headlampRh: {
    id: 'headlampRh',
    name: 'Headlamp LED Kanan (RH)',
    short: 'Rakitan lampu utama kanan, identik secara listrik dengan sisi kiri.',
    category: 'Beban',
    location: 'Sudut depan kanan mobil.',
    function:
      'Sama dengan headlamp kiri. Secara listrik kedua headlamp tersambung PARALEL: masing-masing mendapat tegangan penuh 12 V dari sekringnya sendiri, sehingga bila satu mati, yang lain tetap menyala.',
    howItWorks: [
      'Rangkaian paralel: tegangan pada setiap cabang sama, arus total = jumlah arus cabang. Inilah alasan semua lampu mobil dipasang paralel, bukan seri.',
      'Lihat penjelasan cara kerja LED dan driver pada Headlamp LED Kiri.',
    ],
    specs: [
      { label: 'Jenis lampu utama', value: 'LED (pabrikan)', basis: 'Terverifikasi' },
      { label: 'Hubungan dengan sisi kiri', value: 'Paralel, sekring terpisah', basis: 'Terverifikasi' },
    ],
    symptoms: [
      'Output sekring H-LP RH ≈ 12 V tetapi pin +B di lampu 0 V → kabel putus atau konektor longgar/korosi di antara keduanya.',
    ],
    inspection: [
      'Ukur tegangan di dua titik: output sekring dan pin +B pada soket lampu. Perbedaan menunjukkan masalah di jalur kabel/konektor.',
      'Periksa pin konektor: kendur, bengkok, hijau berkarat? Bersihkan dengan contact cleaner, pastikan pengunci konektor terkunci.',
    ],
    safety: ['Sama dengan headlamp kiri.'],
  },

  meter: {
    id: 'meter',
    name: 'Indikator Lampu Jauh (Meter Kombinasi)',
    short: 'Lampu biru di panel meter yang memberi tahu pengemudi bahwa lampu jauh aktif.',
    category: 'Indikator',
    location: 'Panel meter kombinasi di depan pengemudi.',
    function:
      'Memberi peringatan visual saat lampu jauh menyala agar pengemudi ingat menurunkannya ke lampu dekat ketika berpapasan dengan kendaraan lain.',
    howItWorks: [
      'Indikator mendapat +12 V dari output relay HEAD dan sisi (−)-nya tersambung ke jalur HU.',
      'Saat sakelar membumikan jalur HU (posisi HI atau FLASH), ada beda tegangan pada indikator sehingga LED biru menyala.',
      'Karena indikator tersambung ke jalur perintah HU, bukan ke lampunya, indikator tetap menyala walaupun LED lampu jauh di headlamp rusak. Jadi indikator menyala ≠ lampu jauh pasti menyala.',
    ],
    specs: [{ label: 'Warna', value: 'Biru (standar internasional lampu jauh)', basis: 'Terverifikasi' }],
    symptoms: ['Lampu jauh menyala tetapi indikator mati → LED indikator/meter atau kabel indikator bermasalah.'],
    inspection: ['Ukur tegangan pada konektor meter saat HI: sisi (+) ≈ 12 V, sisi HU ≈ 0 V.'],
    safety: ['Pelepasan panel meter memerlukan pelepasan trim dasbor — gunakan alat pencungkil plastik.'],
  },

  groundLh: {
    id: 'groundLh',
    name: 'Massa Bodi Kiri (Ground Point)',
    short: 'Titik sambungan kabel massa headlamp kiri ke bodi mobil.',
    category: 'Massa',
    location: 'Baut massa pada panel bodi depan kiri dekat headlamp.',
    function:
      'Mobil memakai sistem satu kabel (single wire system): bodi logam mobil menjadi jalur kembali arus ke terminal negatif aki. Titik massa adalah tempat kabel massa komponen dibaut ke bodi.',
    howItWorks: [
      'Arus kembali: pin E headlamp → kabel massa → baut massa → bodi → kabel massa aki → terminal (−) aki.',
      'Sambungan massa yang berkarat, catnya tidak dikerok, atau bautnya kendur menimbulkan TAHANAN tambahan. Sesuai hukum Ohm, tahanan ini menimbulkan penurunan tegangan (V = I × R), sehingga tegangan yang tersisa untuk lampu berkurang.',
      'Contoh: tahanan massa 2 Ω dan arus 1,85 A → drop 3,7 V. Dari 12,6 V hanya tersisa ±8,9 V untuk driver LED — di bawah batas kerjanya, sehingga lampu berkedip.',
      'Masalah massa adalah salah satu penyebab gangguan kelistrikan PALING sering, dan paling sering terlewat karena multimeter yang diukur tanpa beban tidak menunjukkan masalah.',
    ],
    specs: [{ label: 'Voltage drop normal sisi massa', value: '< 0,1–0,2 V saat berbeban', basis: 'Ilustrasi' }],
    symptoms: [
      'Lampu redup/berkedip, lebih parah saat mesin mati.',
      'Lampu senja ikut redup saat lampu utama menyala (berbagi massa).',
      'Fungsi lampu "aneh": satu lampu menyala samar saat lampu lain dinyalakan (arus mencari jalur massa lain).',
    ],
    inspection: [
      'UJI VOLTAGE DROP: probe merah di pin E (sisi lampu), probe hitam di terminal (−) aki, lampu MENYALA. Hasil > 0,2 V = sambungan massa buruk.',
      'Jangan hanya mengukur tahanan dengan ohmmeter tanpa beban — sambungan berkarat bisa terbaca baik saat arus kecil.',
      'Perbaikan: lepas baut, amplas/kerok permukaan sampai logam mengkilap, pasang kembali dengan kencang, lapisi anti-karat di luar sambungan.',
    ],
    safety: ['Lepas terminal negatif aki sebelum membuka baut massa.'],
  },

  groundRh: {
    id: 'groundRh',
    name: 'Massa Bodi Kanan (Ground Point)',
    short: 'Titik sambungan kabel massa headlamp kanan ke bodi.',
    category: 'Massa',
    location: 'Baut massa pada panel bodi depan kanan dekat headlamp.',
    function: 'Jalur kembali arus headlamp kanan ke aki melalui bodi. Penjelasan lengkap lihat Massa Bodi Kiri.',
    howItWorks: ['Lihat Massa Bodi Kiri — prinsipnya sama.'],
    specs: [{ label: 'Voltage drop normal', value: '< 0,1–0,2 V saat berbeban', basis: 'Ilustrasi' }],
    symptoms: ['Headlamp kanan redup/berkedip.'],
    inspection: ['Uji voltage drop seperti pada sisi kiri, lalu bandingkan hasil kiri dan kanan.'],
    safety: ['Lepas terminal negatif aki sebelum membuka baut massa.'],
  },

  groundSwitch: {
    id: 'groundSwitch',
    name: 'Massa Sakelar Kombinasi',
    short: 'Titik massa untuk terminal E sakelar lampu di balik dasbor.',
    category: 'Massa',
    location: 'Di balik panel instrumen / dekat kolom setir.',
    function:
      'Karena sakelar bekerja di sisi massa, terminal E adalah jalur kembali untuk SEMUA arus kontrol (koil relay HEAD, relay TAIL) dan sinyal HL/HU. Bila massa ini putus, sakelar tidak bisa mengendalikan apa pun.',
    howItWorks: [
      'Sakelar menghubungkan terminal T/H/HL/HU ke terminal E sesuai posisi tuas; terminal E tersambung ke bodi.',
      'Ciri khas massa sakelar putus: saat sakelar di posisi HEAD, terminal E terukur ≈ 12 V (tegangan "tembus" dari koil relay), padahal seharusnya ≈ 0 V.',
    ],
    specs: [{ label: 'Tegangan terminal E normal', value: '≈ 0 V', basis: 'Ilustrasi' }],
    symptoms: ['Tidak ada satu pun lampu yang menyala dari sakelar; relay tidak berbunyi.'],
    inspection: ['Ukur tegangan terminal E saat sakelar di HEAD. ≈ 0 V = baik, ≈ 12 V = massa terputus.'],
    safety: ['Hati-hati dengan konektor airbag di sekitar kolom setir.'],
  },

  groundBattery: {
    id: 'groundBattery',
    name: 'Kabel Massa Aki',
    short: 'Kabel tebal dari terminal (−) aki ke bodi/mesin — jalur kembali untuk SEMUA arus mobil.',
    category: 'Massa',
    location: 'Dari terminal negatif aki ke bodi dan blok mesin.',
    function:
      'Menutup rangkaian: semua arus yang keluar dari terminal (+) harus kembali ke terminal (−). Kabel ini menyatukan bodi, mesin, dan aki menjadi satu potensial massa.',
    howItWorks: [
      'Kabel massa yang kendur/berkarat memengaruhi seluruh sistem: lampu redup, starter lemah, ECU bisa error.',
      'Uji voltage drop: probe di terminal (−) aki dan di bodi, saat beban besar menyala. Normal < 0,2 V.',
    ],
    specs: [{ label: 'Voltage drop normal', value: '< 0,2 V', basis: 'Ilustrasi' }],
    symptoms: ['Banyak sistem bermasalah bersamaan; lampu redup saat starter.'],
    inspection: ['Periksa kekencangan, bersihkan terminal, lakukan uji voltage drop.'],
    safety: ['Terminal negatif dilepas pertama dan dipasang terakhir.'],
  },
};

export const COMPONENT_ORDER: ComponentId[] = [
  'battery',
  'groundBattery',
  'fusibleLink',
  'fuseHead',
  'relayHead',
  'relayTail',
  'fuseHlpLh',
  'fuseHlpRh',
  'fuseTail',
  'comboSwitch',
  'groundSwitch',
  'headlampLh',
  'headlampRh',
  'groundLh',
  'groundRh',
  'meter',
];
