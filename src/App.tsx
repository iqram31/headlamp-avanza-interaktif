import { Suspense, lazy, useMemo, useState } from 'react';
import { simulate, DEFAULT_INPUT } from './sim/engine';
import type { ComponentId, SimInput } from './sim/types';
import { ControlPanel } from './ui/ControlPanel';
import { InfoPanel } from './ui/InfoPanel';
import { Schematic } from './ui/Schematic';
import { Multimeter } from './ui/Multimeter';
import { DiagnosisLab } from './ui/DiagnosisLab';
import { Lessons } from './ui/Lessons';
import { Quiz } from './ui/Quiz';
import { About } from './ui/About';
import { StatusBar } from './ui/StatusBar';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { COMPONENTS } from './content/components';

const CircuitScene = lazy(() => import('./three/CircuitScene').then((m) => ({ default: m.CircuitScene })));

type Tab = 'sim' | 'diagram' | 'lab' | 'materi' | 'kuis' | 'tentang';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'sim', label: 'Simulasi 3D', icon: '🧊' },
  { id: 'diagram', label: 'Diagram Rangkaian', icon: '📐' },
  { id: 'lab', label: 'Lab Diagnosis', icon: '🔧' },
  { id: 'materi', label: 'Materi', icon: '📘' },
  { id: 'kuis', label: 'Kuis', icon: '✅' },
  { id: 'tentang', label: 'Tentang & Sumber', icon: 'ℹ️' },
];

/**
 * Kondisi awal dari URL, mis. ?tab=diagram&ls=HEAD&dim=HI&v=12.4&f=groundLhCorroded&sel=relayHead
 * Guru dapat membagikan tautan yang langsung membuka kondisi tertentu.
 */
function fromUrl() {
  const q = new URLSearchParams(window.location.search);
  const ls = q.get('ls');
  const dim = q.get('dim');
  const v = Number(q.get('v'));
  const input: SimInput = {
    lightSwitch: ls === 'TAIL' || ls === 'HEAD' ? ls : 'OFF',
    dimmer: dim === 'HI' || dim === 'FLASH' ? dim : 'LO',
    batteryVoltage: v >= 10 && v <= 14.5 ? v : DEFAULT_INPUT.batteryVoltage,
    faults: (q.get('f')?.split(',').filter(Boolean) ?? []) as SimInput['faults'],
  };
  const tab = (TABS.find((t) => t.id === q.get('tab'))?.id ?? 'sim') as Tab;
  const sel = q.get('sel') as ComponentId | null;
  return { input, tab, sel };
}

export default function App() {
  const init = useMemo(fromUrl, []);
  const [tab, setTab] = useState<Tab>(init.tab);
  const [input, setInput] = useState<SimInput>(init.input);
  const [selected, setSelected] = useState<ComponentId | null>(init.sel);
  // Di layar sempit label 3D default dimatikan agar tidak menutupi model.
  const [view, setView] = useState(() => ({ showLabels: window.innerWidth > 760, showFlow: true, xray: true, highlightFaults: true }));
  const isTouch = useMemo(() => window.matchMedia('(pointer: coarse)').matches, []);

  const sim = useMemo(() => simulate(input), [input]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge">💡</div>
          <div>
            <h1>Kelistrikan Headlamp Avanza 1.5 G 2019</h1>
            <p>Media pembelajaran interaktif · Teknik Kendaraan Ringan (SMK)</p>
          </div>
        </div>
        <nav className="tabs" aria-label="Navigasi utama">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
              <span aria-hidden>{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>
      </header>

      {tab === 'sim' && (
        <main className="layout-sim">
          <section className="stage">
            <div className="stage-3d">
              <ErrorBoundary fallback={<div className="stage-fallback">Tampilan 3D gagal dimuat di perangkat ini. Gunakan tab "Diagram Rangkaian".</div>}>
                <Suspense fallback={<div className="stage-fallback">Memuat model 3D…</div>}>
                  <CircuitScene
                    sim={sim}
                    selected={selected}
                    onSelect={setSelected}
                    showLabels={view.showLabels}
                    showFlow={view.showFlow}
                    xray={view.xray}
                    highlightFaults={view.highlightFaults}
                  />
                </Suspense>
              </ErrorBoundary>
              <div className="stage-toolbar">
                <Toggle label="Label" on={view.showLabels} set={(v) => setView({ ...view, showLabels: v })} />
                <Toggle label="Animasi arus" on={view.showFlow} set={(v) => setView({ ...view, showFlow: v })} />
                <Toggle label="X-ray" on={view.xray} set={(v) => setView({ ...view, xray: v })} />
                <Toggle label="Tandai rusak" on={view.highlightFaults} set={(v) => setView({ ...view, highlightFaults: v })} />
              </div>
              <div className="stage-hint">
                {isTouch ? 'Geser 1 jari = putar · cubit = zoom · ketuk komponen' : 'Seret untuk memutar · scroll untuk zoom · klik komponen untuk penjelasan'}
              </div>
              {selected && (
                <button className="read-more" onClick={() => document.getElementById('info-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  📖 Baca penjelasan: {COMPONENTS[selected].name} ↓
                </button>
              )}
            </div>
            <StatusBar sim={sim} />
          </section>
          <aside className="sidebar">
            <ControlPanel input={input} setInput={setInput} sim={sim} />
            <Multimeter sim={sim} onLocate={setSelected} />
            <InfoPanel id={selected} sim={sim} onClose={() => setSelected(null)} onSelect={setSelected} />
          </aside>
        </main>
      )}

      {tab === 'diagram' && (
        <main className="layout-diagram">
          <section className="card diagram-card">
            <Schematic sim={sim} selected={selected} onSelect={setSelected} />
            <StatusBar sim={sim} />
          </section>
          <aside className="sidebar">
            <ControlPanel input={input} setInput={setInput} sim={sim} />
            <Multimeter sim={sim} onLocate={setSelected} />
            <InfoPanel id={selected} sim={sim} onClose={() => setSelected(null)} onSelect={setSelected} />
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

function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button className={on ? 'chip on' : 'chip'} onClick={() => set(!on)} aria-pressed={on}>
      {label}
    </button>
  );
}
