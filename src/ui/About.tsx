const SOURCES: { label: string; url: string; note: string }[] = [
  { label: 'Kumparan: Spesifikasi Avanza 1.5 G M/T (2019)', url: 'https://kumparan.com/kumparanoto/fitur-spesifikasi-dan-harga-toyota-avanza-baru-tipe-1-5-g-m-t-1548667228395531851', note: 'Desain lampu bertumpuk dengan LED, harga 1.5 G M/T.' },
  { label: 'Kumparan: Fitur & harga Avanza dan Veloz baru', url: 'https://kumparan.com/kumparanoto/harga-tak-naik-ini-fitur-dan-spesifikasi-toyota-avanza-dan-veloz-baru-1547532306967542159', note: 'Lampu utama LED, terpisah dari lampu sein; peluncuran 15 Januari 2019.' },
  { label: 'Detik Oto: Detail perubahan Toyota Avanza 2019', url: 'https://oto.detik.com/mobil/d-4385597/detail-perubahan-toyota-avanza-2019', note: 'Lampu utama terbelah, garnish sewarna bodi.' },
  { label: 'Auto2000: Beda New Avanza dan New Veloz 2019', url: 'https://auto2000.co.id/berita-dan-tips/harga-tidak-naik-ini-beda-toyota-new-avanza-dan-new-veloz-2019', note: 'Headlamp LED pada semua varian.' },
  { label: 'Auto2000: Jenis soket lampu Avanza', url: 'https://auto2000.co.id/berita-dan-tips/jenis-soket-lampu-mobil-avanza', note: 'Kode bohlam umum Avanza (generasi sebelum LED).' },
  { label: 'Auto2000: Cara baca kode sekring mobil', url: 'https://auto2000.co.id/berita-dan-tips/cara-baca-kode-sekring-mobil', note: 'Kode H-LP LH / H-LP RH pada Avanza generasi kedua.' },
  { label: 'Auto2000: Fungsi lampu kabut di New Avanza', url: 'https://auto2000.co.id/berita-dan-tips/jangan-sepelekan-fungsi-lampu-kabut-di-new-avanza', note: 'New Avanza 2019 dilengkapi lampu kabut untuk hujan dan kabut.' },
  { label: 'Kumparan: Fungsi utama lampu kabut mobil', url: 'https://kumparan.com/kumparanoto/jangan-salah-kaprah-ini-fungsi-utama-lampu-kabut-mobil-1sBgQKiqjis', note: 'Kapan lampu kabut sebaiknya dipakai dan dimatikan.' },
  { label: 'fuseandrelay.com: Sekring Toyota Avanza', url: 'https://fuseandrelay.com/toyota/avanza.html', note: 'H-LP LH/RH 10 A, HEAD 10 A, TAIL 10 A (varian kotak sekring berbeda per tahun).' },
  { label: 'Otodriver: Harga lampu Xenia facelift (2019)', url: 'https://otodriver.com/berita/2019/harga-lampu-xenia-facelift-sentuh-jutaan-rupiah-harbggifiah', note: 'LED harus diganti satu set assy, ±Rp 2 juta per sisi.' },
  { label: 'Buku pedoman pemilik Toyota Avanza (ManualsLib)', url: 'https://www.manualslib.com/manual/1909668/Toyota-Avanza.html?page=293', note: 'Headlight tipe LED diganti oleh diler Toyota.' },
];

export function About() {
  return <main className="page"><div className="card lesson"><AboutBody /></div></main>;
}

export function AboutBody() {
  return (
    <>
      <h2>Tentang media pembelajaran ini</h2>
      <p>
        Website ini membantu siswa SMK Teknik Kendaraan Ringan memahami sistem kelistrikan lampu kepala (headlamp) Toyota Avanza 1.5 G facelift 2019
        yang memakai lampu utama LED. Siswa dapat mengikuti arus dari aki sampai kembali ke massa, membongkar tiap komponen dalam 3D, mengoperasikan
        sakelar, memberi kerusakan, dan berlatih diagnosis dengan multimeter virtual.
      </p>

      <h3>Batasan model (penting dibaca guru)</h3>
      <ul>
        <li>
          <b>Terverifikasi dari publikasi:</b> lampu utama LED pada Avanza facelift 2019 (semua varian), sekring headlamp kiri dan kanan terpisah
          (H-LP LH dan H-LP RH 10 A), sekring HEAD dan TAIL 10 A, adanya relay HEAD, serta penggantian LED per rakitan.
        </li>
        <li>
          <b>Disederhanakan untuk pembelajaran:</b> susunan pin konektor headlamp (model 5 pin), kode warna kabel, nilai arus LED, tegangan tarik relay,
          batas kerja driver LED, dan topologi sakelar sisi massa (ground-side switching) mengikuti arsitektur umum Toyota.
          Lampu kabut hanya disimulasikan sakelar, syarat menyala (pola umum Toyota), dan sorotnya; kabel, relay, dan sekringnya tidak digambar.
        </li>
        <li>
          <b>Tata letak 3D bersifat ilustrasi:</b> posisi aki, kotak sekring, jalur kabel, dan titik massa disederhanakan, dan beberapa komponen diperbesar
          supaya terlihat dari bangku belakang. Pola sorot di dinding uji menunjukkan bentuk batas terang dan gelap, bukan hasil ukur fotometri.
        </li>
        <li>Untuk pekerjaan nyata, rujuk diagram pin, nomor konektor, dan titik massa pada Electrical Wiring Diagram (EWD) resmi Toyota sesuai nomor rangka.</li>
      </ul>

      <h3>Cara memakai di kelas</h3>
      <ol>
        <li>Buka Mode TV pada layar kelas lewat tombol “Mode TV”. Tampilannya bisa dikendalikan dengan remote, papan ketik, tetikus, atau sentuhan.</li>
        <li>Mulai dari Tur arus (16 langkah). Hampir setiap langkah punya pertanyaan pemantik; diskusikan dulu, baru buka jawabannya.</li>
        <li>Pilih Komponen, lalu Bongkar, untuk memperlihatkan isi relay, sekring, aki, sakelar, dan headlamp.</li>
        <li>Buka Diagram untuk menelusuri jalur yang sama seperti membaca EWD.</li>
        <li>Beri gangguan dari menu Kerusakan. Minta siswa menebak gejalanya sebelum sakelar diputar.</li>
        <li>Selesaikan satu kasus Lab Diagnosis bersama-sama, lalu biarkan siswa mengerjakan kasus lain dari HP masing-masing.</li>
        <li>Tutup dengan Kuis.</li>
      </ol>

      <h3>Tombol di Mode TV</h3>
      <ul>
        <li><b>Panah</b> memindahkan pilihan, <b>OK</b> atau <b>Enter</b> memilih, <b>Kembali</b> atau <b>Esc</b> menutup panel.</li>
        <li>Pilih <b>Kamera</b> untuk memutar model dengan panah. OK mendekatkan gambar, Kembali mengakhiri.</li>
        <li>Bila gambar tersendat, buka Tampilan lalu pilih kualitas “Hemat”.</li>
        <li>Bila TV tidak punya peramban yang mendukung 3D (WebGL2), diagram rangkaian tampil sebagai gantinya. Menyambungkan laptop lewat HDMI memberi gambar terbaik.</li>
      </ul>

      <h3>Sumber</h3>
      <ul className="sources">
        {SOURCES.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
            <br />
            <span className="muted">{s.note}</span>
          </li>
        ))}
      </ul>
      <p className="small muted">
        Semua model 3D di situs ini dibuat sendiri lewat kode, tanpa model pihak ketiga. Bentuk bodi mendekati aslinya untuk keperluan belajar dan bukan
        replika resmi. Situs ini tidak berafiliasi dengan Toyota.
      </p>
    </>
  );
}
