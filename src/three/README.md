# Rangkaian headlamp 3D

Model prosedural Toyota Avanza 1.5 G LED 2019 untuk pembelajaran SMK. Adegan memakai sumbu +Z ke arah depan. Lampu LH berada pada +X, di kanan layar saat kendaraan dilihat dari depan.

## API

`CircuitScene.tsx` menyediakan ekspor default dan bernama `CircuitScene`. Canvas mengisi lebar dan tinggi induk.

| Prop | Tipe | Fungsi |
| --- | --- | --- |
| `sim` | `SimOutput` | Memperbarui arus, tegangan, lampu, relay, sekring, sakelar, dan indikator. |
| `selected` | `ComponentId \| null` | Menyorot komponen dan mengarahkan kamera. Nilai `null` mengembalikan pandangan umum. |
| `onSelect` | `(id: ComponentId \| null) => void` | Menerima pilihan saat komponen diklik atau `null` saat area kosong diklik. |
| `showLabels` | `boolean` | Menampilkan label nama semua komponen. Tooltip tetap muncul saat komponen disorot penunjuk. |
| `showFlow` | `boolean` | Menampilkan partikel arus dari `from` ke `to` pada kabel yang membawa arus lebih dari 0,005 A. |
| `xray` | `boolean` | Membuat panel bodi tembus pandang. |
| `highlightFaults` | `boolean` | Menampilkan cincin merah berdenyut pada `sim.faultyComponents`. |

`ComponentViewer.tsx` menyediakan ekspor bernama `ComponentViewer` dengan prop `id: ComponentId` dan `sim: SimOutput`. Canvas menampilkan potongan komponen, berputar pelan, dan bisa diorbit. Beri elemen induk tinggi yang jelas, misalnya 260 px.

## File pendukung

- `layout.ts` menyimpan nama, ukuran, dan koordinat komponen.
- `Vehicle.tsx` merakit bodi, kaca, roda, dan kotak sekring ruang mesin.
- `Harness.tsx` membentuk semua jalur kabel dari topologi dan menganimasikan partikel dengan instancing.
- `models.tsx` menyediakan model komponen yang dipakai bersama oleh kedua Canvas, termasuk potongan komponen dan respons terhadap simulasi.
