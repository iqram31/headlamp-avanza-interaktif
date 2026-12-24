# Adegan 3D

Sumbu +Z ke depan mobil, +X ke sisi kiri pengemudi (LH), satuan meter. Titik nol berada di tanah, di antara roda depan.

## Alur

1. `tools/assets/*.ts` membentuk model lewat kode dan menulis `public/models/{car,wheel,headlamp,components}.glb`. Jalankan `npm run aset`
   setelah mengubahnya (`--draft` untuk versi cepat tanpa bayangan sudut, atau sebut satu nama, misalnya `components`).
2. `kit/assets.ts` memuat berkas itu sekali. `kit/materials.ts` memasangkan nama material dengan bahannya.
3. `world/` berisi kelas yang diperbarui sekali per gambar dari hasil simulasi (`SimOutput`). React hanya mengirim keadaan.
4. `Stage.tsx` mengurus cahaya studio, efek pendar, penyiapan shader, dan resolusi yang menyesuaikan kemampuan perangkat.

## Berkas

| Berkas | Tugas |
| --- | --- |
| `CircuitScene.tsx` | Mobil: kamera, klik, label. Menampilkan `BenchScene` bila `bench` diisi. |
| `Bench.tsx`, `world/bench.ts` | Meja bongkar: mengurai komponen dan menggerakkan arus di dalamnya. |
| `world/world.ts` | Merakit mobil, komponen, kabel, dan cahaya. |
| `world/units.ts`, `world/lamp.ts` | Perilaku tiap komponen: jangkar relay, elemen sekring, tuas, jarum, LED. |
| `world/harness.ts` | Semua kabel dalam satu mesh; arus digambar oleh shader. |
| `world/ghost.ts`, `world/light.ts` | Sinar-X, berkas lampu, lantai, dan dinding pola sorot. |
| `world/labels.ts`, `world/rig.ts` | Label HTML yang menghindari tumpukan; perpindahan kamera. |
| `layout.ts`, `kit/anchors.json` | Posisi komponen, rute kabel, dan sudut pandang. |
| `kit/quality.ts` | Tingkat kualitas dan pengenalan peramban TV. |

Untuk memeriksa satu keadaan tanpa antarmuka, jalankan `npm run dev` lalu buka
`/tools/preview/scene.html?ls=HEAD&view=kotak` atau `...?bench=relayHead&ex=1`.
