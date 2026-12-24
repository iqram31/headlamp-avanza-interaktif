# Kelistrikan Headlamp Avanza 1.5 G 2019

Media pembelajaran interaktif untuk siswa **SMK Teknik Kendaraan Ringan (TKR)** tentang rangkaian kelistrikan
lampu kepala (headlamp) **Toyota Avanza 1.5 G facelift 2019** dengan lampu utama LED.

**Buka situsnya: <https://iqram31.github.io/headlamp-avanza-interaktif/>** (HP, laptop, atau TV)

## Isi

| Bagian | Isi |
| --- | --- |
| **Simulasi 3D** | Mobil dengan sinar-X, kabel yang dialiri arus, relay yang menutup, sekring yang putus, dan pola sorot LO/HI. Enam sudut pandang. |
| **Tur arus** | 16 langkah yang mengikuti arus dari aki sampai kembali ke massa, lengkap dengan pertanyaan untuk diskusi kelas. |
| **Bongkar komponen** | Aki, fusible link, sekring, relay, sakelar kombinasi, meter, headlamp, dan titik massa diurai bagian per bagian, dengan arus yang bergerak di dalamnya. |
| **Diagram rangkaian** | Skematik bergaya EWD yang ikut menyala sesuai posisi sakelar. |
| **Simulasi kerusakan** | 13 gangguan: sekring putus, koil relay putus, kontak lengket, massa berkarat, konektor longgar, korsleting, aki lemah, dan lainnya. |
| **Multimeter virtual** | 15 titik uji beserta nilai normal dan cara membacanya. |
| **Lab Diagnosis** | 10 keluhan pelanggan dengan kerusakan tersembunyi, lembar kerja pengukuran, dan pembahasan. |
| **Materi dan Kuis** | 9 bab dari dasar kelistrikan sampai K3, lalu 12 soal dengan pembahasan. |

## Mode TV

Pilih **Mode TV** di kanan atas, atau tambahkan `?tv=1` di alamat. Peramban TV langsung memakainya secara otomatis.
Tulisan dan tombolnya dirancang untuk dibaca dari bangku belakang, dan semuanya bisa dikendalikan dengan remote.

| Tombol | Fungsi |
| --- | --- |
| Panah | Memindahkan pilihan atau menggulir bacaan |
| OK / Enter | Memilih |
| Kembali / Esc | Menutup panel, mengakhiri tur, atau kembali ke simulasi |
| Panah dan OK di menu Kamera | Memutar dan mendekatkan model |

Tampilan 3D membutuhkan WebGL2. Bila peramban TV belum mendukungnya, diagram rangkaian tampil sebagai gantinya.
Laptop yang disambungkan lewat HDMI memberi gambar terbaik.

## Alamat yang bisa dibagikan

Tombol **Salin tautan** menyimpan keadaan simulasi di alamat halaman, misalnya
`?ls=HEAD&dim=HI&v=12.4&f=groundLhCorroded&sel=headlampLh`.

| Parameter | Nilai |
| --- | --- |
| `tab` | `sim`, `diagram`, `lab`, `materi`, `kuis`, `tentang` |
| `ls`, `dim` | Sakelar lampu `OFF`/`TAIL`/`HEAD`, dimmer `LO`/`HI`/`FLASH` |
| `fog` | `1` menyalakan sakelar lampu kabut (menyala di posisi `TAIL` atau `HEAD`) |
| `v`, `f` | Tegangan aki, daftar gangguan dipisah koma |
| `sel`, `urai` | Komponen terpilih; `urai=1` membongkarnya |
| `view` | `rangkaian`, `depan`, `mesin`, `kotak`, `kabin`, `sorot` |
| `xray`, `hood` | `xray=0` mematikan sinar-X, `hood=1` membuka kap |
| `tur` | Langkah tur, misalnya `tur=relay` |
| `q` | Kualitas gambar `hemat`, `seimbang`, `maksimal` |
| `tv` | `1` atau `0` |

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil di dist/
npm run cek:tv   # periksa hasil build terhadap peramban TV lama (Chromium 68)
npm run aset     # buat ulang model 3D di public/models/
```

Setiap push ke `main` dipasang otomatis ke GitHub Pages.

Dibuat dengan React, Vite, TypeScript, dan Three.js (`@react-three/fiber`, `@react-three/drei`).

## Struktur

```
src/sim/       mesin simulasi rangkaian dan penerjemah hasilnya
src/content/   komponen, bagian-bagiannya, tur, materi, kuis, skenario diagnosis
src/three/     adegan 3D (lihat src/three/README.md)
src/ui/        antarmuka laptop dan HP, serta bagian yang dipakai bersama
src/tv/        antarmuka Mode TV dan navigasi remote
tools/assets/  pembuat model 3D: bentuk ditulis sebagai kode, hasilnya berkas GLB
```

## Batasan model

- **Terverifikasi dari publikasi:** lampu utama LED pada Avanza facelift 2019, sekring H-LP LH dan H-LP RH 10 A
  terpisah, sekring HEAD dan TAIL 10 A, relay HEAD, serta penggantian LED per rakitan (assy).
- **Disederhanakan untuk pembelajaran:** susunan pin konektor (model 5 pin), kode warna kabel, nilai arus LED,
  tegangan tarik relay, batas kerja driver LED, dan topologi sakelar sisi massa yang mengikuti arsitektur umum Toyota.
  Lampu kabut hanya disimulasikan sakelar, syarat menyala (pola umum Toyota), dan sorotnya; rangkaiannya tidak digambar di diagram.
- **Ilustrasi:** posisi komponen dan jalur kabel di model 3D disederhanakan, beberapa komponen diperbesar, dan pola sorot
  bukan hasil ukur fotometri. Bentuk bodi bukan replika resmi. Proyek ini tidak berafiliasi dengan Toyota.
- Untuk pekerjaan nyata, gunakan buku pedoman reparasi dan **EWD resmi Toyota** sesuai nomor rangka.

Daftar sumber ada di bagian **Tentang**.
