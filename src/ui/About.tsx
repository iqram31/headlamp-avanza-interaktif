const SOURCES: { label: string; url: string; note: string }[] = [
  { label: 'Kumparan — Spesifikasi Avanza 1.5 G M/T (2019)', url: 'https://kumparan.com/kumparanoto/fitur-spesifikasi-dan-harga-toyota-avanza-baru-tipe-1-5-g-m-t-1548667228395531851', note: 'Desain lampu bertumpuk dengan LED, harga 1.5 G M/T.' },
  { label: 'Kumparan — Fitur & harga Avanza dan Veloz baru', url: 'https://kumparan.com/kumparanoto/harga-tak-naik-ini-fitur-dan-spesifikasi-toyota-avanza-dan-veloz-baru-1547532306967542159', note: 'Lampu utama LED, terpisah dari lampu sein; peluncuran 15 Januari 2019.' },
  { label: 'Detik Oto — Detail perubahan Toyota Avanza 2019', url: 'https://oto.detik.com/mobil/d-4385597/detail-perubahan-toyota-avanza-2019', note: 'Lampu utama terbelah, garnish sewarna bodi.' },
  { label: 'Auto2000 — Beda New Avanza dan New Veloz 2019', url: 'https://auto2000.co.id/berita-dan-tips/harga-tidak-naik-ini-beda-toyota-new-avanza-dan-new-veloz-2019', note: 'Headlamp LED pada semua varian.' },
  { label: 'Auto2000 — Jenis soket lampu Avanza', url: 'https://auto2000.co.id/berita-dan-tips/jenis-soket-lampu-mobil-avanza', note: 'Kode bohlam umum Avanza (generasi sebelum LED).' },
  { label: 'Auto2000 — Cara baca kode sekring mobil', url: 'https://auto2000.co.id/berita-dan-tips/cara-baca-kode-sekring-mobil', note: 'Kode H-LP LH / H-LP RH pada Avanza generasi kedua.' },
  { label: 'fuseandrelay.com — Sekring Toyota Avanza', url: 'https://fuseandrelay.com/toyota/avanza.html', note: 'H-LP LH/RH 10 A, HEAD 10 A, TAIL 10 A (varian kotak sekring berbeda per tahun).' },
  { label: 'Otodriver — Harga lampu Xenia facelift (2019)', url: 'https://otodriver.com/berita/2019/harga-lampu-xenia-facelift-sentuh-jutaan-rupiah-harbggifiah', note: 'LED harus diganti satu set assy, ±Rp 2 juta per sisi.' },
  { label: 'Buku pedoman pemilik Toyota Avanza (ManualsLib)', url: 'https://www.manualslib.com/manual/1909668/Toyota-Avanza.html?page=293', note: 'Headlight tipe LED diganti oleh diler Toyota.' },
];

export function About() {
  return (
    <main className="page">
      <div className="card lesson">
        <h2>ℹ️ Tentang Media Pembelajaran Ini</h2>
        <p>
          Website ini dibuat untuk membantu siswa SMK Teknik Kendaraan Ringan memahami sistem kelistrikan lampu kepala (headlamp) Toyota Avanza 1.5 G facelift
          2019 yang menggunakan lampu utama LED. Siswa dapat menjelajahi komponen dalam 3D, mengoperasikan sakelar, mengamati aliran arus, memberi kerusakan,
          dan berlatih diagnosis dengan multimeter virtual.
        </p>

        <h3>Batasan model (penting dibaca guru)</h3>
        <ul>
          <li>
            <b>Terverifikasi dari publikasi:</b> lampu utama LED pada Avanza facelift 2019 (semua varian), sekring headlamp kiri-kanan terpisah (H-LP LH & H-LP RH 10
            A), sekring HEAD dan TAIL 10 A, adanya relay HEAD, serta penggantian LED per rakitan.
          </li>
          <li>
            <b>Disederhanakan untuk pembelajaran:</b> susunan pin konektor headlamp (model 5 pin), kode warna kabel, nilai arus LED, tegangan tarik relay, batas kerja
            driver LED, dan topologi sakelar sisi massa (ground-side switching) mengikuti arsitektur umum Toyota.
          </li>
          <li>Diagram pin, nomor konektor, dan titik massa sebenarnya harus dirujuk ke Electrical Wiring Diagram (EWD) resmi Toyota sesuai nomor rangka.</li>
        </ul>

        <h3>Cara memakai di kelas</h3>
        <ol>
          <li>Pelajari tab Materi 1–4 sebagai pengantar.</li>
          <li>Eksplorasi tab Simulasi 3D: klik setiap komponen, operasikan sakelar, aktifkan animasi arus.</li>
          <li>Gunakan tab Diagram Rangkaian untuk menelusuri jalur arus seperti membaca EWD.</li>
          <li>Berikan gangguan dari panel "Simulasi kerusakan" dan diskusikan gejalanya.</li>
          <li>Tugaskan siswa menyelesaikan kasus di Lab Diagnosis dan mengisi lembar kerja.</li>
          <li>Tutup dengan Kuis.</li>
        </ol>

        <h3>Sumber</h3>
        <ul className="sources">
          {SOURCES.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.label}
              </a>
              <span className="muted"> — {s.note}</span>
            </li>
          ))}
        </ul>
        <p className="small muted">Aset 3D dibuat secara prosedural (tanpa model berlisensi pihak ketiga) dan bukan replika presisi bodi kendaraan.</p>
      </div>
    </main>
  );
}
