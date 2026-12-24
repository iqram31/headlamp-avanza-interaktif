import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { COMPONENTS } from './content/components';
import { LabProvider, TABS, useLab } from './lab';
import { describe } from './sim/describe';
import type { Inset } from './three/world/rig';
import { About } from './ui/About';
import { BenchBar, BenchHead } from './ui/BenchBar';
import { ControlPanel } from './ui/ControlPanel';
import { DiagnosisLab } from './ui/DiagnosisLab';
import { InfoPanel } from './ui/InfoPanel';
import { Lessons } from './ui/Lessons';
import { Multimeter } from './ui/Multimeter';
import { Quiz } from './ui/Quiz';
import { Schematic } from './ui/Schematic';
import { CopyLink, LayerPicker, ViewPicker } from './ui/StageTools';
import { StageView } from './ui/StageView';
import { StatusBar } from './ui/StatusBar';
import { TourCard } from './ui/TourCard';
import { Icon } from './ui/icons';

const TvApp = lazy(() => import('./tv/TvApp'));

export default function App() {
  return <LabProvider><Shell /></LabProvider>;
}

function Shell() {
  const { tv } = useLab();
  return tv ? <Suspense fallback={null}><TvApp /></Suspense> : <Desk />;
}

function useMedia(query: string) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query), f = () => setOn(m.matches);
    f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

/** Tampilan laptop, tablet, dan HP. */
function Desk() {
  const lab = useLab();
  const { tab, setTab, input, setInput, sim, selected, select, bench, tour, goTour, canTv, setTv } = lab;
  const wide = useMedia('(min-width: 1001px)'), touch = useMedia('(pointer: coarse)');
  const seen = useRef(false);
  if (tab === 'sim') seen.current = true; // panggung baru dipasang saat pertama dibuka, lalu dipertahankan
  const story = useMemo(() => describe(sim), [sim]);
  const inset = useMemo<Inset>(() => ({ left: wide && tour !== null && !bench ? 0.3 : 0, right: 0, top: wide ? 0.07 : 0.08, bottom: wide && bench ? 0.31 : 0 }), [wide, tour, bench]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge"><Icon name="headlamp" /></div>
          <div>
            <h1>Kelistrikan Headlamp Avanza 1.5 G 2019</h1>
            <p>Media pembelajaran interaktif Teknik Kendaraan Ringan (SMK)</p>
          </div>
        </div>
        <nav className="tabs" aria-label="Navigasi utama">
          {TABS.map((t) => (
            <button key={t.id} type="button" className={tab === t.id ? 'tab active' : 'tab'} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
              <Icon name={t.id} /> {t.label}
            </button>
          ))}
          {canTv && <button type="button" className="tab tab-tv" onClick={() => setTv(true)} title="Tulisan besar dan kendali remote untuk layar kelas"><Icon name="tv" /> Mode TV</button>}
        </nav>
      </header>

      {seen.current && (
        <main className="layout-sim" hidden={tab !== 'sim'}>
          <section className="stage">
            <div className={tour !== null && !bench ? 'stage-main touring' : 'stage-main'}>
              <div className="stage-3d">
                <StageView active={tab === 'sim'} inset={inset} />
                {bench ? <BenchHead /> : <ViewPicker />}
                {!bench && tour === null && <div className="stage-hint">{touch ? 'Geser satu jari untuk memutar, cubit untuk zoom, ketuk komponen' : 'Seret untuk memutar, gulir untuk zoom, klik komponen'}</div>}
              </div>
              {bench ? <BenchBar /> : <LayerPicker />}
              {!bench && <TourCard />}
            </div>
            <div className="story" data-tone={story.tone} aria-live="polite">
              <div className="story-text"><h2>{story.title}</h2><p>{story.text}</p></div>
              <div className="story-act">
                {tour === null && <button type="button" className="primary" onClick={() => goTour(0)}><Icon name="tour" /> Mulai tur arus</button>}
                <CopyLink />
              </div>
            </div>
            <StatusBar sim={sim} />
            {selected && <button type="button" className="read-more" onClick={() => document.getElementById('info-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Baca penjelasan {COMPONENTS[selected].name} <Icon name="down" /></button>}
          </section>
          <aside className="sidebar">
            <ControlPanel input={input} setInput={setInput} sim={sim} fog />
            <InfoPanel id={selected} sim={sim} onClose={() => select(null)} onSelect={select} />
            <Multimeter sim={sim} onLocate={select} />
          </aside>
        </main>
      )}

      {tab === 'diagram' && (
        <main className="layout-diagram">
          <section className="card diagram-card">
            <Schematic sim={sim} selected={selected} onSelect={select} />
            <div className="story" data-tone={story.tone}><div className="story-text"><h2>{story.title}</h2><p>{story.text}</p></div></div>
            <StatusBar sim={sim} />
          </section>
          <aside className="sidebar">
            <ControlPanel input={input} setInput={setInput} sim={sim} />
            <InfoPanel id={selected} sim={sim} onClose={() => select(null)} onSelect={select} inline />
            <Multimeter sim={sim} onLocate={select} />
          </aside>
        </main>
      )}
      {tab === 'lab' && <DiagnosisLab />}
      {tab === 'materi' && <Lessons />}
      {tab === 'kuis' && <Quiz />}
      {tab === 'tentang' && <About />}

      <footer className="footer">
        Model rangkaian disederhanakan untuk pembelajaran. Untuk pekerjaan nyata gunakan buku pedoman reparasi &amp; EWD resmi Toyota sesuai nomor rangka.
      </footer>
    </div>
  );
}
