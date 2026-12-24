/** Kartu tur arus: penjelasan langkah, pertanyaan pemantik, dan tombol maju-mundur. Dipakai di laptop, HP, dan TV. */
import { useEffect, useState } from 'react';
import { TOUR } from '../content/tour';
import { useLab } from '../lab';
import { Icon } from './icons';

/** Lama tampil tiap langkah saat diputar otomatis, mengikuti panjang teks. */
export const stepTime = (text: string) => Math.max(9000, 4000 + text.length * 62);

export function useTourPlayer() {
  const { tour, step, goTour } = useLab();
  const [playing, setPlaying] = useState(false);
  const last = tour === TOUR.length - 1;
  useEffect(() => {
    if (!playing || tour === null || !step) return;
    if (last) { setPlaying(false); return; }
    const t = setTimeout(() => goTour(tour + 1), stepTime(step.text));
    return () => clearTimeout(t);
  }, [playing, tour, step, last, goTour]);
  useEffect(() => { if (tour === null) setPlaying(false); }, [tour]);
  return { playing, setPlaying, last };
}

export function TourDots() {
  const { tour, goTour } = useLab();
  return (
    <div className="tour-dots">
      {TOUR.map((s, i) => <button key={s.id} type="button" className={i === tour ? 'on' : i < (tour ?? 0) ? 'past' : ''} onClick={() => goTour(i)} aria-label={`Langkah ${i + 1}: ${s.title}`} title={s.title} />)}
    </div>
  );
}

export function TourAsk() {
  const { step } = useLab();
  const [open, setOpen] = useState<string | null>(null);
  if (!step?.ask) return null;
  const shown = open === step.id;
  return (
    <div className="ask">
      <p className="ask-q"><Icon name="ask" /> <span>{step.ask.q}</span></p>
      {shown ? <p className="ask-a">{step.ask.a}</p> : <button type="button" className="mini" onClick={() => setOpen(step.id)}>Lihat jawaban</button>}
    </div>
  );
}

export function TourCard() {
  const { tour, step, goTour, setTab } = useLab();
  const { playing, setPlaying, last } = useTourPlayer();
  if (tour === null || !step) return null;
  return (
    <section className="tour-card" data-cover aria-label="Tur arus">
      <header>
        <span className="tour-no">Langkah {tour + 1} dari {TOUR.length}</span>
        <button type="button" className="icon-btn" onClick={() => goTour(null)} aria-label="Akhiri tur"><Icon name="close" /></button>
      </header>
      <h2>{step.title}</h2>
      <p>{step.text}</p>
      <TourAsk />
      <TourDots />
      <footer>
        <button type="button" className="mini" disabled={tour === 0} onClick={() => goTour(tour - 1)}><Icon name="prev" /> Sebelumnya</button>
        <button type="button" className={playing ? 'mini on' : 'mini'} onClick={() => setPlaying(!playing)} aria-pressed={playing} aria-label="Putar otomatis" title="Putar otomatis"><Icon name={playing ? 'pause' : 'play'} /></button>
        {last
          ? <button type="button" className="mini primary" onClick={() => { goTour(null); setTab('lab'); }}>Ke Lab Diagnosis</button>
          : <button type="button" className="mini primary" onClick={() => goTour(tour + 1)}>Berikutnya <Icon name="next" /></button>}
      </footer>
    </section>
  );
}
