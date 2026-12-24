/** Mode TV: antarmuka jarak pandang jauh untuk layar kelas, bisa dikendalikan remote, tetikus, atau sentuhan. */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { TABS, useLab } from '../lab';
import { Icon } from '../ui/icons';
import { useBack, useRemote } from './nav';
import { TvAbout, TvDiagram, TvLab, TvLessons, TvQuiz } from './TvPages';
import { TvSim } from './TvSim';
import './tv.css';

/** Kanvas rancangan 80 × 45 rem: pada 1920 × 1080, 1 rem = 24 px. */
function useScale() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const fit = () => { root.style.fontSize = `${Math.min(window.innerWidth / 80, window.innerHeight / 45).toFixed(3)}px`; };
    fit(); root.classList.add('tv-on'); window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); root.classList.remove('tv-on'); root.style.fontSize = ''; };
  }, []);
}

/** Cegah layar mati sendiri saat pelajaran berlangsung. */
function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, live = true;
    const take = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (live) lock = l; else l.release(); }, () => {}); };
    take(); document.addEventListener('visibilitychange', take);
    return () => { live = false; document.removeEventListener('visibilitychange', take); lock?.release(); };
  }, []);
}

export default function TvApp() {
  const { tab, setTab, setTv } = useLab();
  const seen = useRef(false);
  if (tab === 'sim') seen.current = true;
  useScale(); useAwake(); useRemote();
  useBack(() => { if (tab === 'sim') return false; setTab('sim'); });
  return (
    <div className="tv">
      {seen.current && <TvSim active={tab === 'sim'} />}
      {tab === 'diagram' && <TvDiagram />}
      {tab === 'lab' && <TvLab />}
      {tab === 'materi' && <TvLessons />}
      {tab === 'kuis' && <TvQuiz />}
      {tab === 'tentang' && <TvAbout />}
      <header className="tv-top">
        <div className="tv-brand"><Icon name="headlamp" /><b>Kelistrikan Headlamp</b><span>Avanza 1.5 G 2019</span></div>
        <nav data-group aria-label="Navigasi utama">
          {TABS.map((t) => <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} data-current={tab === t.id} onClick={() => setTab(t.id)}><Icon name={t.id} /> {t.brief}</button>)}
          <button type="button" onClick={() => setTv(false)}><Icon name="close" /> Mode TV</button>
        </nav>
      </header>
    </div>
  );
}
