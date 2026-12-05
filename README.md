# Kelistrikan Headlamp Avanza 1.5 G 2019 — Media Pembelajaran Interaktif

Website interaktif untuk siswa **SMK Teknik Kendaraan Ringan (TKR)** yang membahas rangkaian
kelistrikan lampu kepala (headlamp) **Toyota Avanza 1.5 G facelift 2019** dengan lampu utama LED.

## Fitur

| Tab | Isi |
| --- | --- |
| **Simulasi 3D** | Model 3D interaktif ruang mesin & kabin (aki, kotak sekring/relay, sakelar kombinasi, headlamp LED, titik massa, harness). Animasi arus di kabel, relay menarik, sekring putus, sorot lampu LO/HI, mode X-ray. Klik komponen untuk penjelasan + model potongan (cutaway). |
| **Diagram Rangkaian** | Skematik gaya EWD yang hidup: kabel menyala dan arus bergerak sesuai posisi sakelar. |
| **Simulasi kerusakan** | 13 jenis gangguan (sekring putus, koil relay putus, kontak lengket, massa berkarat, konektor longgar, korsleting, aki lemah, dll.). |
| **Multimeter virtual** | 15 titik uji dengan nilai normal dan cara membaca hasilnya. |
| **Lab Diagnosis** | 10 kasus keluhan pelanggan dengan kerusakan tersembunyi, lembar kerja pengukuran, penilaian, dan pembahasan. |
| **Materi** | 9 bab: dasar kelistrikan, seri/paralel & massa, komponen, cara kerja, LED vs halogen, membaca EWD & kode warna kabel, troubleshooting, multimeter, K3. |
| **Kuis** | 12 soal pilihan ganda beserta pembahasan. |

Kondisi simulasi bisa dibagikan lewat URL, misalnya
`?tab=diagram&ls=HEAD&dim=HI&v=12.4&f=groundLhCorroded&sel=headlampLh`
(`ls` = OFF/TAIL/HEAD, `dim` = LO/HI/FLASH, `v` = tegangan aki, `f` = daftar gangguan dipisah koma, `sel` = komponen terpilih).

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil di dist/
```

Stack: React 19 + Vite + TypeScript, Three.js via `@react-three/fiber` & `@react-three/drei`.
Aset 3D dibuat secara prosedural (tanpa file model eksternal).

## Struktur

```
src/sim/       model data & mesin simulasi rangkaian (types, topology, engine)
src/content/   materi komponen, bab pelajaran, kuis, skenario diagnosis
src/ui/        panel kendali, multimeter, diagram SVG, lab, materi, kuis
src/three/     scene 3D & penampil potongan komponen
```

## Batasan model

- **Terverifikasi dari publikasi:** lampu utama LED pada Avanza facelift 2019, sekring H-LP LH & H-LP RH 10 A
  terpisah, sekring HEAD dan TAIL 10 A, relay HEAD, serta penggantian LED per rakitan (assy).
- **Disederhanakan untuk pembelajaran:** susunan pin konektor (model 5 pin), kode warna kabel, nilai arus LED,
  tegangan tarik relay, batas kerja driver LED, dan topologi sakelar sisi massa yang mengikuti arsitektur umum Toyota.
- Untuk pekerjaan nyata, selalu gunakan buku pedoman reparasi dan **EWD resmi Toyota** sesuai nomor rangka.

Daftar sumber ada di tab **Tentang & Sumber**.
