import type { FaultId } from '../sim/types';

export interface LessonBlock {
  type: 'p' | 'list' | 'formula' | 'note' | 'warn' | 'table';
  text?: string;
  items?: string[];
  rows?: string[][];
}

export interface Lesson {
  id: string;
  title: string;
  goal: string;
  blocks: LessonBlock[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'dasar',
    title: '1. Dasar Kelistrikan Otomotif',
    goal: 'Siswa memahami tegangan, arus, tahanan, daya, dan hukum Ohm serta penerapannya pada sistem lampu.',
    blocks: [
      { type: 'p', text: 'Sistem kelistrikan mobil bekerja dengan arus searah (DC) bertegangan nominal 12 V. Agar lampu menyala, harus ada RANGKAIAN TERTUTUP: sumber (aki) → pengaman (sekring) → pengendali (sakelar/relay) → beban (lampu) → massa → kembali ke aki. Bila satu bagian terputus, arus berhenti.' },
      {
        type: 'table',
        rows: [
          ['Besaran', 'Simbol', 'Satuan', 'Analogi air', 'Alat ukur'],
          ['Tegangan', 'V', 'volt (V)', 'Tekanan air', 'Voltmeter (paralel)'],
          ['Arus', 'I', 'ampere (A)', 'Debit aliran air', 'Amperemeter (seri) / tang ampere'],
          ['Tahanan', 'R', 'ohm (Ω)', 'Penyempitan pipa', 'Ohmmeter (rangkaian tanpa tegangan)'],
          ['Daya', 'P', 'watt (W)', 'Kerja yang dihasilkan air', 'Dihitung: P = V × I'],
        ],
      },
      { type: 'formula', text: 'Hukum Ohm:  V = I × R     I = V / R     R = V / I' },
      { type: 'formula', text: 'Daya:  P = V × I     P = I² × R' },
      { type: 'p', text: 'Contoh: headlamp LED lampu dekat ±20 W pada 12,6 V menarik arus I = P / V = 20 / 12,6 ≈ 1,6 A. Dua headlamp ≈ 3,2 A. Bandingkan dengan headlamp halogen H4 55 W yang menarik ±4,4 A per sisi — LED jauh lebih hemat.' },
      { type: 'p', text: 'Arus konvensional dianggap mengalir dari kutub (+) ke (−). Aliran elektron sebenarnya berlawanan arah. Diagram kelistrikan dan animasi di website ini memakai arah arus konvensional.' },
      { type: 'note', text: 'Ingat: tegangan diukur ANTARA dua titik (paralel), arus diukur DENGAN memutus rangkaian (seri), tahanan diukur saat rangkaian TIDAK bertegangan.' },
    ],
  },
  {
    id: 'seri-paralel',
    title: '2. Rangkaian Seri, Paralel, dan Sistem Massa',
    goal: 'Siswa dapat menjelaskan mengapa lampu dipasang paralel dan bagaimana bodi menjadi jalur kembali arus.',
    blocks: [
      { type: 'p', text: 'Pada rangkaian SERI, komponen tersusun satu jalur: arus sama di semua titik, tegangan terbagi. Bila satu putus, semua mati. Sekring dan sakelar sengaja dipasang seri dengan beban yang dilindungi/dikendalikannya.' },
      { type: 'p', text: 'Pada rangkaian PARALEL, setiap cabang mendapat tegangan penuh; arus total adalah jumlah arus cabang. Headlamp kiri dan kanan dipasang paralel, masing-masing dengan sekring sendiri (H-LP LH dan H-LP RH), sehingga satu sisi rusak tidak memadamkan sisi lain.' },
      { type: 'formula', text: 'Paralel:  I total = I₁ + I₂ + …     V sama di semua cabang' },
      { type: 'p', text: 'Mobil memakai SISTEM SATU KABEL: hanya kabel positif yang ditarik ke komponen, sedangkan jalur kembali memakai bodi dan rangka logam yang tersambung ke terminal (−) aki. Titik sambungan kabel ke bodi disebut titik massa (ground point).' },
      { type: 'warn', text: 'Sambungan massa yang buruk adalah penyebab gangguan kelistrikan yang paling sering. Tahanan kecil saja (misal 2 Ω) dapat "memakan" beberapa volt saat dialiri arus.' },
    ],
  },
  {
    id: 'komponen',
    title: '3. Komponen Sistem Headlamp Avanza 1.5 G 2019',
    goal: 'Siswa mengenal setiap komponen, fungsi, dan letaknya.',
    blocks: [
      { type: 'p', text: 'Avanza 1.5 G facelift (diluncurkan 15 Januari 2019) sudah memakai lampu utama LED dari pabrik pada semua varian. Lampu utama tampil terbelah dengan garnish sewarna bodi, terpisah dari lampu sein.' },
      {
        type: 'table',
        rows: [
          ['Komponen', 'Kelompok', 'Fungsi singkat'],
          ['Aki 12 V', 'Sumber', 'Menyediakan energi listrik'],
          ['Fusible link MAIN', 'Pengaman', 'Melindungi kabel utama'],
          ['Sekring HEAD 10 A', 'Pengaman', 'Melindungi sirkuit kontrol koil relay'],
          ['Relay HEAD & TAIL', 'Pengendali', 'Menyambung arus besar atas perintah sakelar'],
          ['Sekring H-LP LH/RH 10 A', 'Pengaman', 'Melindungi headlamp kiri/kanan secara terpisah'],
          ['Sekring TAIL 10 A', 'Pengaman', 'Melindungi lampu senja'],
          ['Sakelar kombinasi', 'Pengendali', 'Memilih OFF/TAIL/HEAD dan LO/HI/FLASH'],
          ['Headlamp LED (LH/RH)', 'Beban', 'Menghasilkan cahaya; driver LED terintegrasi'],
          ['Indikator lampu jauh', 'Indikator', 'Memberi tahu pengemudi bahwa HI aktif'],
          ['Titik massa', 'Massa', 'Jalur kembali arus ke aki melalui bodi'],
        ],
      },
      { type: 'note', text: 'Klik setiap komponen di tab "Simulasi 3D" atau "Diagram Rangkaian" untuk membaca penjelasan lengkapnya.' },
    ],
  },
  {
    id: 'cara-kerja',
    title: '4. Cara Kerja Rangkaian Langkah demi Langkah',
    goal: 'Siswa dapat menelusuri aliran arus pada setiap posisi sakelar.',
    blocks: [
      { type: 'p', text: 'Rangkaian dibagi menjadi DUA bagian: sirkuit KONTROL (arus kecil, melewati sakelar di setir) dan sirkuit BEBAN (arus besar, langsung dari kotak sekring ke lampu). Relay adalah jembatan di antara keduanya.' },
      {
        type: 'list',
        items: [
          'Posisi OFF: koil kedua relay tidak terhubung ke massa → kontak terbuka → tidak ada tegangan ke lampu.',
          'Posisi TAIL: sakelar membumikan terminal T → arus mengalir: sekring HEAD → koil relay TAIL → sakelar T → E → massa. Relay TAIL menarik → arus beban: fusible link → kontak relay TAIL → sekring TAIL → lampu senja kiri & kanan → massa bodi.',
          'Posisi HEAD + tuas LO: terminal T dan H dibumikan → kedua relay bekerja. Arus beban: fusible link → kontak relay HEAD → sekring H-LP LH/RH → pin +B headlamp. Sakelar dimmer membumikan jalur HL → driver LED menyalakan lampu dekat.',
          'Posisi HEAD + tuas HI: jalur HU yang dibumikan → lampu jauh menyala, indikator biru di meter menyala (indikator tersambung antara output relay HEAD dan jalur HU).',
          'FLASH (tuas ditarik): terminal H DAN jalur HU dibumikan sekaligus, walau ujung tuas OFF → relay HEAD bekerja sesaat dan lampu jauh menyala selama tuas ditahan. Dipakai untuk memberi isyarat (passing).',
        ],
      },
      { type: 'p', text: 'Lampu kabut (fog lamp) di bemper BUKAN bagian dari rangkaian headlamp. Lampu ini punya sakelar dan sekring sendiri, jadi tidak menyala hanya karena sakelar lampu diputar ke HEAD. Pada umumnya mobil Toyota, relay lampu kabut mengambil sinyal dari jalur lampu senja, sehingga lampu kabut baru bisa menyala bila sakelar lampu di posisi TAIL atau HEAD. Simulasi ini memakai pola umum tersebut.' },
      { type: 'p', text: 'Sorot lampu kabut dipasang rendah, lebar, pendek, dan terpotong rata di bagian atas. Tujuannya supaya cahaya menerangi permukaan dan tepi jalan tanpa memantul balik dari kabut atau hujan ke mata pengemudi. Coba nyalakan di tab Simulasi, lalu bandingkan dengan lampu dekat pada sudut pandang "Pola sorot".' },
      { type: 'warn', text: 'Pakai lampu kabut saat kabut, asap, atau hujan lebat, dan matikan kembali saat jarak pandang normal supaya tidak menyilaukan pengemudi lain.' },
      { type: 'note', text: 'Rangkaian lampu kabut di sini disederhanakan dan tidak digambar di diagram. Letak sakelar, relay, dan ukuran sekringnya bisa berbeda menurut tahun dan tipe, jadi rujuk buku pedoman pemilik dan EWD.' },
      { type: 'note', text: 'Praktikkan di tab Simulasi: aktifkan "Animasi arus" lalu ubah posisi sakelar satu per satu. Perhatikan kabel mana yang dialiri arus pada tiap posisi.' },
    ],
  },
  {
    id: 'led',
    title: '5. Teknologi Lampu LED vs Halogen',
    goal: 'Siswa memahami kelebihan, kekurangan, dan konsekuensi servis lampu LED.',
    blocks: [
      {
        type: 'table',
        rows: [
          ['Aspek', 'Halogen (mis. H4)', 'LED (Avanza 2019)'],
          ['Prinsip', 'Filamen tungsten berpijar dalam gas halogen', 'Semikonduktor memancarkan cahaya'],
          ['Daya per sisi (tipikal)', '55 W (LO) / 60 W (HI)', '±20–30 W'],
          ['Panas', 'Panas di bola lampu', 'Panas di belakang chip → perlu heatsink'],
          ['Umur', '±500–1.000 jam', 'Puluhan ribu jam (bila pendinginan baik)'],
          ['Respons', 'Butuh waktu memanas', 'Instan'],
          ['Penggantian', 'Cukup ganti bohlam', 'Umumnya ganti satu rakitan headlamp'],
          ['Kebutuhan listrik', 'Langsung 12 V', 'Perlu driver arus konstan'],
        ],
      },
      { type: 'p', text: 'Menurut pemberitaan saat peluncuran, bila LED Avanza/Xenia facelift rusak, komponen tidak bisa dibeli bohlamnya saja, melainkan satu set headlamp assy (±Rp 2 juta per sisi pada 2019). Buku pedoman pemilik juga menyarankan penggantian headlamp tipe LED dilakukan di diler Toyota.' },
      { type: 'warn', text: 'Memasang lampu aftermarket berdaya lebih besar dari standar dapat membuat relay dan kabel panas berlebih. Gunakan suku cadang sesuai spesifikasi pabrik.' },
    ],
  },
  {
    id: 'wiring',
    title: '6. Membaca Wiring Diagram (EWD) & Kode Warna Kabel',
    goal: 'Siswa dapat membaca diagram kelistrikan gaya Toyota.',
    blocks: [
      { type: 'p', text: 'Toyota menerbitkan Electrical Wiring Diagram (EWD) yang memuat diagram setiap sistem, letak konektor, titik massa, dan kode warna kabel. Diagram selalu digambar dari ATAS (sumber/+B) ke BAWAH (massa).' },
      {
        type: 'table',
        rows: [
          ['Kode', 'Warna', 'Kode', 'Warna'],
          ['B', 'Hitam (Black)', 'L', 'Biru (bLue)'],
          ['W', 'Putih (White)', 'R', 'Merah (Red)'],
          ['G', 'Hijau (Green)', 'Y', 'Kuning (Yellow)'],
          ['BR', 'Cokelat (Brown)', 'O', 'Oranye'],
          ['GR', 'Abu-abu (Gray)', 'P', 'Merah muda (Pink)'],
          ['LG', 'Hijau muda', 'V', 'Ungu (Violet)'],
        ],
      },
      { type: 'p', text: 'Kabel dua warna ditulis "warna dasar–warna garis", contoh R-B = merah bergaris hitam. W-B (putih bergaris hitam) umumnya dipakai untuk kabel massa pada Toyota.' },
      { type: 'note', text: 'Kode warna kabel pada diagram di website ini adalah ilustrasi gaya Toyota untuk latihan membaca diagram. Untuk pekerjaan nyata, selalu gunakan EWD resmi sesuai nomor rangka kendaraan.' },
    ],
  },
  {
    id: 'troubleshooting',
    title: '7. Prosedur Diagnosis (Troubleshooting) Sistematis',
    goal: 'Siswa mampu mendiagnosis gangguan dengan langkah logis, bukan menebak.',
    blocks: [
      {
        type: 'list',
        items: [
          '1. KONFIRMASI KELUHAN: nyalakan sendiri dan amati. Lampu mana yang mati? Pada posisi apa? Selalu atau kadang-kadang?',
          '2. ANALISIS GEJALA: gunakan diagram. Komponen apa yang DIPAKAI BERSAMA oleh bagian yang mati? Bila kedua headlamp mati tetapi lampu senja hidup, curigai bagian yang hanya dipakai headlamp (relay HEAD, terminal H) — bukan sekring H-LP, karena keduanya jarang putus bersamaan.',
          '3. PERIKSA YANG MUDAH DULU: sekring, konektor, bunyi relay.',
          '4. UKUR, JANGAN MENEBAK: gunakan multimeter. Telusuri dari sumber ke beban (atau sebaliknya), cari titik di mana tegangan "hilang".',
          '5. UJI VOLTAGE DROP untuk gejala redup/berkedip, dengan rangkaian BERBEBAN.',
          '6. PERBAIKI penyebab, bukan hanya gejalanya (sekring putus berulang = ada korsleting).',
          '7. VERIFIKASI: ulangi semua fungsi (TAIL, LO, HI, FLASH) setelah perbaikan.',
        ],
      },
      {
        type: 'table',
        rows: [
          ['Gejala', 'Kemungkinan utama'],
          ['Satu headlamp mati total', 'Sekring H-LP sisi itu, konektor, massa, rakitan lampu'],
          ['Kedua headlamp mati, senja hidup', 'Relay HEAD, terminal H sakelar'],
          ['Semua lampu mati', 'Sekring HEAD, massa sakelar, fusible link'],
          ['HI mati, FLASH bisa', 'Kontak HI sakelar dimmer'],
          ['Redup/berkedip satu sisi', 'Massa sisi itu berkarat/kendur'],
          ['Semua redup', 'Aki lemah / sistem pengisian / massa aki'],
          ['Lampu tidak bisa dimatikan', 'Kontak relay HEAD lengket'],
        ],
      },
    ],
  },
  {
    id: 'multimeter',
    title: '8. Teknik Pengukuran dengan Multimeter',
    goal: 'Siswa terampil dan aman menggunakan multimeter pada sistem lampu.',
    blocks: [
      {
        type: 'list',
        items: [
          'Pengukuran tegangan: selektor ke V DC (rentang 20 V). Probe hitam ke massa yang baik (terminal − aki atau bodi bersih), probe merah ke titik uji.',
          'Back-probing: tusukkan ujung probe tipis dari belakang konektor di sepanjang kabel, tanpa melepas konektor dan tanpa menusuk isolasi.',
          'Uji voltage drop sisi positif: probe merah di terminal (+) aki, probe hitam di pin +B lampu, lampu menyala. Normal < 0,3 V.',
          'Uji voltage drop sisi massa: probe merah di pin E lampu, probe hitam di terminal (−) aki, lampu menyala. Normal < 0,2 V.',
          'Pengukuran tahanan/kontinuitas: lepas terminal negatif aki atau cabut komponen terlebih dulu. Mengukur ohm pada rangkaian bertegangan dapat merusak multimeter.',
          'Pengukuran arus: gunakan tang ampere (clamp meter) untuk keamanan; jika memakai multimeter, pindahkan probe merah ke soket 10 A dan pasang SERI.',
        ],
      },
      { type: 'warn', text: 'Jangan mengukur arus dengan probe di soket 10 A lalu menempelkannya paralel ke aki — itu korsleting langsung dan dapat merusak multimeter.' },
    ],
  },
  {
    id: 'k3',
    title: '9. Keselamatan & Kesehatan Kerja (K3)',
    goal: 'Siswa menerapkan prosedur kerja aman saat menangani kelistrikan bodi.',
    blocks: [
      {
        type: 'list',
        items: [
          'Gunakan pakaian kerja, kacamata pengaman, dan sarung tangan saat bekerja dekat aki.',
          'Lepas terminal NEGATIF aki dahulu sebelum melepas komponen kelistrikan; pasang kembali paling akhir.',
          'Tunggu ±90 detik setelah melepas aki sebelum bekerja di sekitar kolom setir (sistem airbag).',
          'Gunakan fender cover agar cat bodi tidak tergores.',
          'Jangan memakai cincin/jam tangan logam saat bekerja dengan aki.',
          'Gunakan sekring dengan rating yang benar; jangan pernah menjumper sekring dengan kawat.',
          'Setelah mengganti headlamp, lakukan penyetelan arah sorot agar tidak menyilaukan pengguna jalan lain.',
        ],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Kuis                                                                */
/* ------------------------------------------------------------------ */

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    q: 'Mengapa headlamp kiri dan kanan diberi sekring terpisah (H-LP LH dan H-LP RH)?',
    options: ['Agar lebih murah', 'Agar satu sisi korsleting tidak memadamkan kedua lampu', 'Karena arusnya terlalu besar untuk satu sekring apa pun', 'Karena kiri halogen, kanan LED'],
    answer: 1,
    explain: 'Prinsip keselamatan: bila satu sisi bermasalah, pengemudi masih punya satu lampu untuk melihat jalan.',
  },
  {
    q: 'Fungsi utama relay HEAD adalah…',
    options: ['Mengubah 12 V menjadi 24 V', 'Menyimpan energi listrik', 'Mengalirkan arus besar ke lampu atas perintah arus kecil dari sakelar', 'Mengatur kecerahan LED'],
    answer: 2,
    explain: 'Relay memisahkan sirkuit kontrol (arus kecil lewat sakelar) dan sirkuit beban (arus besar ke lampu).',
  },
  {
    q: 'Headlamp LED 20 W bekerja pada 12,5 V. Berapa arus yang ditarik?',
    options: ['±0,6 A', '±1,6 A', '±2,5 A', '±250 A'],
    answer: 1,
    explain: 'I = P / V = 20 / 12,5 = 1,6 A.',
  },
  {
    q: 'Kedua headlamp mati, lampu senja menyala normal, relay HEAD tidak berbunyi klik. Penyebab paling mungkin?',
    options: ['Sekring H-LP LH dan RH putus bersamaan', 'Koil relay HEAD putus', 'Sekring TAIL putus', 'Aki soak total'],
    answer: 1,
    explain: 'Lampu senja normal berarti sekring HEAD (suplai koil) dan massa sakelar baik. Komponen yang hanya dipakai headlamp dan tidak berbunyi adalah relay HEAD (koil).',
  },
  {
    q: 'Pada uji voltage drop sisi massa headlamp yang menyala, terukur 3,5 V. Artinya…',
    options: ['Normal', 'Sambungan massa buruk (berkarat/kendur)', 'Aki terlalu penuh', 'LED terlalu terang'],
    answer: 1,
    explain: 'Voltage drop massa normal < 0,2 V. 3,5 V berarti ada tahanan besar di jalur massa.',
  },
  {
    q: 'Lampu jauh tidak menyala pada posisi HI, tetapi menyala saat FLASH. Komponen yang dicurigai?',
    options: ['Relay HEAD', 'Kontak HI pada sakelar dimmer', 'Sekring H-LP', 'Driver LED kedua lampu'],
    answer: 1,
    explain: 'FLASH memakai kontak yang berbeda. Karena FLASH berfungsi, relay, sekring, dan lampu baik — tersisa kontak HI sakelar.',
  },
  {
    q: 'Sekring H-LP LH putus lagi setiap diganti. Langkah yang benar?',
    options: ['Ganti dengan sekring 20 A', 'Sambung dengan kawat', 'Cari korsleting pada kabel antara sekring dan headlamp kiri', 'Ganti aki'],
    answer: 2,
    explain: 'Sekring putus berulang = ada hubung singkat. Ukur tahanan kabel +B ke massa (harus OL) setelah aki dilepas.',
  },
  {
    q: 'Saat mengukur sisi (−) koil relay HEAD dengan sakelar OFF, hasil normalnya adalah…',
    options: ['≈ 0 V', '≈ 12 V (tegangan sampai lewat koil)', '≈ 24 V', 'Tidak bisa diukur'],
    answer: 1,
    explain: 'Koil seperti kabel bertahanan: tegangan dari sekring HEAD "tembus" ke sisi (−) selama tidak ada arus. Saat sakelar HEAD, sisi (−) dibumikan sehingga ≈ 0 V.',
  },
  {
    q: 'Terminal aki yang dilepas PERTAMA saat akan memperbaiki kelistrikan adalah…',
    options: ['Positif (+)', 'Negatif (−)', 'Bebas', 'Tidak perlu dilepas'],
    answer: 1,
    explain: 'Melepas negatif dulu mencegah korsleting bila kunci menyentuh bodi saat melepas terminal positif.',
  },
  {
    q: 'Mengapa indikator lampu jauh bisa menyala padahal LED lampu jauh di headlamp rusak?',
    options: ['Karena indikator tersambung ke jalur perintah HU, bukan ke LED-nya', 'Karena indikator memakai aki terpisah', 'Itu tidak mungkin terjadi', 'Karena relay TAIL'],
    answer: 0,
    explain: 'Indikator menyala bila jalur HU dibumikan sakelar dan relay HEAD bekerja, terlepas dari kondisi LED HI di dalam headlamp.',
  },
  {
    q: 'Lampu utama Avanza 1.5 G facelift 2019 bawaan pabrik menggunakan teknologi…',
    options: ['Halogen H4', 'HID/Xenon', 'LED', 'Bohlam pijar biasa'],
    answer: 2,
    explain: 'Facelift Januari 2019 memperkenalkan lampu utama LED pada Avanza.',
  },
  {
    q: 'Mengukur tahanan (ohm) sebuah kabel harus dilakukan saat…',
    options: ['Lampu menyala', 'Mesin hidup', 'Rangkaian tidak bertegangan (aki/komponen dilepas)', 'Kapan saja'],
    answer: 2,
    explain: 'Ohmmeter memakai baterai internalnya sendiri; tegangan dari luar membuat hasil salah dan dapat merusak alat.',
  },
];

/* ------------------------------------------------------------------ */
/* Skenario Lab Diagnosis                                              */
/* ------------------------------------------------------------------ */

export interface Scenario {
  fault: FaultId;
  complaint: string;
  batteryVoltage?: number;
  /** Penjelasan setelah siswa menjawab. */
  explanation: string;
  /** Titik ukur kunci yang membuktikan diagnosis. */
  keyTestPoints: string[];
}

export const SCENARIOS: Scenario[] = [
  {
    fault: 'fuseHlpRhBlown',
    complaint: 'Pelanggan: "Lampu depan kanan mati, Pak. Kiri masih nyala, lampu senja juga nyala."',
    explanation: 'Sekring H-LP RH putus. Output relay HEAD ≈ 12 V, tetapi output sekring RH 0 V. Karena hanya satu sisi, relay dan sakelar terbukti baik.',
    keyTestPoints: ['tp_relayHeadOut', 'tp_fuseRhOut'],
  },
  {
    fault: 'relayHeadCoilOpen',
    complaint: 'Pelanggan: "Lampu utama dua-duanya tidak bisa nyala, tapi lampu kecil (senja) nyala."',
    explanation: 'Koil relay HEAD putus. Sekring HEAD baik (relay TAIL bekerja), tetapi sisi (−) koil relay HEAD terukur 0 V saat sakelar OFF — seharusnya ≈ 12 V lewat koil. Output relay 0 V saat HEAD.',
    keyTestPoints: ['tp_fuseHead', 'tp_headCoilMinus', 'tp_relayHeadOut'],
  },
  {
    fault: 'groundLhCorroded',
    complaint: 'Pelanggan: "Lampu kiri redup dan kadang kedip-kedip, apalagi kalau mesin mati."',
    batteryVoltage: 12.4,
    explanation: 'Massa headlamp kiri berkarat. Tegangan +B kiri normal, tetapi uji voltage drop di massa kiri saat lampu menyala jauh di atas 0,2 V. Bandingkan dengan massa kanan.',
    keyTestPoints: ['tp_lampLhPin', 'tp_groundLh', 'tp_groundRh'],
  },
  {
    fault: 'dimmerHiWorn',
    complaint: 'Pelanggan: "Lampu jauh tidak mau nyala, tapi kalau dikedipkan (passing) bisa."',
    explanation: 'Kontak HI di sakelar dimmer aus. Pada posisi HI jalur HU tetap ≈ 12 V (tidak dibumikan); pada FLASH jalur HU turun ≈ 0 V. Relay, sekring, dan lampu terbukti baik.',
    keyTestPoints: ['tp_hu'],
  },
  {
    fault: 'connectorRhLoose',
    complaint: 'Pelanggan: "Lampu kanan mati total. Sekringnya sudah saya cek, bagus kok."',
    explanation: 'Konektor headlamp kanan longgar. Output sekring RH ≈ 12 V tetapi pin +B pada sisi lampu 0 V — tegangan hilang di antara keduanya.',
    keyTestPoints: ['tp_fuseRhOut', 'tp_lampRhPin'],
  },
  {
    fault: 'fuseHeadBlown',
    complaint: 'Pelanggan: "Semua lampu depan mati, lampu kecil juga mati. Relay tidak bunyi."',
    explanation: 'Sekring HEAD (suplai koil) putus. Output sekring HEAD 0 V sehingga kedua relay tidak bisa bekerja.',
    keyTestPoints: ['tp_fl', 'tp_fuseHead'],
  },
  {
    fault: 'switchGroundOpen',
    complaint: 'Pelanggan: "Sakelar lampu diputar ke mana pun tidak ada yang nyala. Klakson normal."',
    explanation: 'Massa sakelar kombinasi lepas. Sekring HEAD normal, tetapi terminal E sakelar terukur ≈ 12 V saat posisi HEAD — seharusnya ≈ 0 V.',
    keyTestPoints: ['tp_fuseHead', 'tp_switchE'],
  },
  {
    fault: 'relayHeadContactStuck',
    complaint: 'Pelanggan: "Aki saya tekor tiap pagi. Satpam bilang lampu depan nyala terus waktu parkir."',
    explanation: 'Kontak relay HEAD lengket. Saat sakelar OFF, sisi (−) koil ≈ 12 V (koil tidak dialiri arus = normal), tetapi output relay tetap ≈ 12 V.',
    keyTestPoints: ['tp_headCoilMinus', 'tp_relayHeadOut'],
  },
  {
    fault: 'fuseTailBlown',
    complaint: 'Pelanggan: "Lampu senja depan mati semua, lampu utama normal."',
    explanation: 'Sekring TAIL putus. Relay TAIL bekerja tetapi output sekring TAIL 0 V.',
    keyTestPoints: ['tp_tailOut'],
  },
  {
    fault: 'batteryWeak',
    complaint: 'Pelanggan: "Lampu depan dua-duanya redup, kadang relay bunyi tek-tek."',
    batteryVoltage: 11.6,
    explanation: 'Aki lemah dengan tahanan dalam tinggi. Tegangan aki turun drastis saat lampu menyala. Massa kiri-kanan normal (voltage drop kecil).',
    keyTestPoints: ['tp_bat', 'tp_groundLh'],
  },
];
