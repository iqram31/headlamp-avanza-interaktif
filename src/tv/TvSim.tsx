/** Layar simulasi untuk TV: panggung penuh, keterangan besar, dan bilah kendali di bawah. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { COMPONENTS, COMPONENT_ORDER } from '../content/components';
import { partsOf } from '../content/parts';
import { TOUR } from '../content/tour';
import { useLab } from '../lab';
import { describe } from '../sim/describe';
import { FAULTS, TEST_POINTS, measure } from '../sim/engine';
import type { CameraHandle } from '../three/CircuitScene';
import { QUALITY_LABEL } from '../three/kit/quality';
import type { QualityPref } from '../three/kit/quality';
import { VIEWS } from '../three/layout';
import type { ViewName } from '../three/layout';
import type { Inset } from '../three/world/rig';
import { partList } from '../ui/BenchBar';
import { ComponentBody, SECTIONS } from '../ui/ComponentBody';
import type { Section } from '../ui/ComponentBody';
import { LAYERS, layerOn } from '../ui/StageTools';
import { StageView } from '../ui/StageView';
import { useTourPlayer } from '../ui/TourCard';
import { Icon } from '../ui/icons';
import { focusFirst, useBack, useCapture, useFocusHome } from './nav';
import { DockButton, Meter, Reader, Stats, SwitchPad, useIdle } from './pieces';

type Panel = 'komponen' | 'rusak' | 'ukur' | 'tampilan';

export function TvSim({ active }: { active: boolean }) {
  const lab = useLab();
  const { sim, input, setInput, flash, bench, patchBench, closeBench, openBench, tour, step, goTour, selected, select, roaming, setTab, view, setView } = lab;
  const [panel, setPanel] = useState<Panel | null>(null);
  const [cam, setCam] = useState(false);
  const zoom = useRef(0), handle = useRef<CameraHandle | null>(null), dock = useRef<HTMLDivElement>(null);
  const player = useTourPlayer();
  const [answer, setAnswer] = useState<string | null>(null);
  const story = useMemo(() => describe(sim), [sim]);
  const idle = useIdle(45000);
  const touring = tour !== null && !bench && !!step;
  const side = panel !== null && !bench && !touring;

  // komponen yang disentuh langsung di model membuka penjelasannya
  useEffect(() => { if (selected && roaming && !bench) setPanel((p) => p ?? 'komponen'); }, [selected, roaming, bench]);
  useEffect(() => { if (touring) setPanel(null); }, [touring]);
  // bilah bawah berganti isi: fokus pindah ke tombol utamanya
  const mode = bench ? 'bench' : touring ? 'tour' : 'main';
  useEffect(() => { if (active) focusFirst(dock.current); }, [mode, active]);

  useBack(() => {
    if (cam) { setCam(false); return; }
    if (bench) { closeBench(); return; }
    if (touring) { goTour(null); return; }
    if (panel) { setPanel(null); if (selected) select(null); return; }
    if (selected) { select(null); return; }
    return false;
  }, active);
  useCapture((k) => {
    const h = handle.current;
    if (!h) return;
    if (k === 'left') h.nudge(-0.2, 0, 1);
    else if (k === 'right') h.nudge(0.2, 0, 1);
    else if (k === 'up') h.nudge(0, -0.12, 1);
    else if (k === 'down') h.nudge(0, 0.12, 1);
    else { zoom.current = (zoom.current + 1) % 4; if (zoom.current) h.nudge(0, 0, 0.76); else h.home(); }
  }, cam && active);

  const inset = useMemo<Inset>(() => ({ top: 0.11, bottom: bench ? 0.2 : side ? 0.26 : 0.22, right: side ? 0.355 : touring || bench ? 0 : 0.1, left: touring ? 0.38 : bench ? 0.3 : 0 }), [bench, side, touring]);
  // di sudut pandang awal lampu kabut tertutup keterangan, jadi kamera pindah ke depan mobil
  const toggleFog = () => { if (!input.fog && view === 'rangkaian' && !selected) setView('depan'); setInput((p) => ({ ...p, fog: !p.fog })); };
  const open = (p: Panel) => { setPanel(panel === p ? null : p); };
  const parts = bench && selected ? partList(selected, sim) : [];
  const part = bench && selected && bench.part !== null ? partsOf(selected)[bench.part] : null;
  const turn = (d: 1 | -1) => { if (!parts.length) return; const at = parts.findIndex((p) => p.i === bench?.part); patchBench({ part: parts[at < 0 ? (d > 0 ? 0 : parts.length - 1) : (at + d + parts.length) % parts.length].i, explode: 1 }); };
  const orbit = <DockButton icon="orbit" label="Kamera" on={cam} onClick={() => { zoom.current = 0; setCam(true); }} />;

  return (
    <main className="tv-sim" hidden={!active}>
      <div className="tv-stage"><StageView active={active} inset={inset} handle={handle} drift={idle && !panel && !touring} /></div>
      <div className="tv-shade" />

      {touring && step ? (
        <section className="tv-cap tall" data-cover aria-live="polite">
          <small>Langkah {tour! + 1} dari {TOUR.length}</small>
          <h2>{step.title}</h2>
          <p>{step.text}</p>
          {step.ask && <div className="tv-ask"><Icon name="ask" /><div><b>{step.ask.q}</b>{answer === step.id && <p>{step.ask.a}</p>}</div></div>}
        </section>
      ) : bench && selected ? (
        <section className="tv-cap tall" data-cover aria-live="polite">
          <small>{COMPONENTS[selected].name}{part ? `, bagian ${parts.findIndex((p) => p.i === bench.part) + 1} dari ${parts.length}` : ''}</small>
          <h2>{part ? part.name : 'Isi komponen'}</h2>
          <p>{part ? part.note : `${COMPONENTS[selected].short} Pilih “Berikutnya” untuk mengenali isinya satu per satu, atau operasikan sakelar untuk melihat arus di dalamnya.`}</p>
        </section>
      ) : (
        <section className={side ? 'tv-cap slim' : 'tv-cap'} data-tone={story.tone} aria-live="polite"><h2>{story.title}</h2><p>{story.text}</p></section>
      )}
      {!side && !touring && <Stats sim={sim} left={!!bench} />}
      {cam && <div className="tv-hint">Panah untuk memutar, OK untuk mendekat, Kembali bila selesai</div>}

      <div className={touring ? 'tv-dock solo' : bench ? 'tv-dock' : 'tv-dock wide'} ref={dock}>
        {touring ? (
          <div className="tv-acts" data-group>
            <DockButton icon="prev" label="Sebelumnya" disabled={tour === 0} onClick={() => goTour(tour! - 1)} />
            {player.last ? <DockButton icon="lab" label="Ke Lab" start onClick={() => { goTour(null); setTab('lab'); }} /> : <DockButton icon="next" label="Berikutnya" start onClick={() => goTour(tour! + 1)} />}
            <DockButton icon={player.playing ? 'pause' : 'play'} label={player.playing ? 'Jeda' : 'Otomatis'} on={player.playing} onClick={() => player.setPlaying(!player.playing)} />
            <DockButton icon="ask" label="Jawaban" disabled={!step?.ask} on={!!step && answer === step.id} onClick={() => setAnswer(step && answer !== step.id ? step.id : null)} />
            {orbit}
            <DockButton icon="close" label="Akhiri tur" onClick={() => goTour(null)} />
          </div>
        ) : (
          <>
            <SwitchPad input={input} setInput={setInput} flash={flash} fog={bench ? undefined : { level: sim.fog, toggle: toggleFog }} />
            {bench ? (
              <div className="tv-acts" data-group>
                <DockButton icon="prev" label="Sebelumnya" onClick={() => turn(-1)} />
                <DockButton icon="next" label="Berikutnya" start onClick={() => turn(1)} />
                <DockButton icon="explode" label={bench.explode > 0.5 ? 'Rakit' : 'Urai'} on={bench.explode > 0.5} onClick={() => patchBench({ explode: bench.explode > 0.5 ? 0 : 1 })} />
                {orbit}
                <DockButton icon="back" label="Ke mobil" onClick={closeBench} />
              </div>
            ) : (
              <div className="tv-acts" data-group>
                <DockButton icon="tour" label="Tur arus" start onClick={() => goTour(0)} />
                <DockButton icon="list" label="Komponen" on={panel === 'komponen'} onClick={() => open('komponen')} />
                <DockButton icon="fault" label="Kerusakan" on={panel === 'rusak'} badge={input.faults.length} onClick={() => open('rusak')} />
                <DockButton icon="meter" label="Multimeter" on={panel === 'ukur'} onClick={() => open('ukur')} />
                <DockButton icon="tune" label="Tampilan" on={panel === 'tampilan'} onClick={() => open('tampilan')} />
                {orbit}
              </div>
            )}
          </>
        )}
      </div>

      {side && panel === 'komponen' && <ComponentPanel onClose={() => { setPanel(null); select(null); }} onBench={openBench} />}
      {side && panel === 'rusak' && <FaultPanel onClose={() => setPanel(null)} />}
      {side && panel === 'ukur' && <MeterPanel onClose={() => setPanel(null)} />}
      {side && panel === 'tampilan' && <ViewPanel onClose={() => setPanel(null)} />}
    </main>
  );
}

function Shell({ title, focusKey, onClose, children }: { title: string; focusKey: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusHome(ref, focusKey);
  return (
    <aside className="tv-panel">
      <header><h2>{title}</h2><button type="button" className="tv-x" onClick={onClose} aria-label="Tutup panel"><Icon name="close" /></button></header>
      <div className="tv-panel-body" ref={ref}>{children}</div>
    </aside>
  );
}

function ComponentPanel({ onClose, onBench }: { onClose: () => void; onBench: (id: NonNullable<ReturnType<typeof useLab>['selected']>) => void }) {
  const { selected, select, sim } = useLab();
  const [section, setSection] = useState<Section>('fungsi');
  if (!selected) return (
    <Shell title="Komponen" focusKey="daftar" onClose={onClose}>
      <div className="tv-list" data-scroll data-group>
        {COMPONENT_ORDER.map((c) => <button key={c} type="button" onClick={() => select(c)}><i className={`cat cat-${COMPONENTS[c].category.replace(/\s/g, '')}`} /><span>{COMPONENTS[c].name}</span></button>)}
      </div>
    </Shell>
  );
  const info = COMPONENTS[selected];
  return (
    <Shell title={info.name} focusKey={selected} onClose={onClose}>
      <div className="tv-row two" data-group>
        <button type="button" className="tv-btn main" data-start onClick={() => onBench(selected)}><Icon name="explode" /> Bongkar</button>
        <button type="button" className="tv-btn" onClick={() => select(null)}><Icon name="list" /> Daftar</button>
      </div>
      <div className="tv-row three" data-group>
        {SECTIONS.map((s) => <button key={s.id} type="button" className="tv-btn small" aria-pressed={section === s.id} data-current={section === s.id} onClick={() => setSection(s.id)}>{s.label}</button>)}
      </div>
      <Reader id={`${selected}-${section}`}>
        {sim.faultyComponents.includes(selected) && <div className="alert"><Icon name="fault" /> <span>Komponen ini sedang diberi gangguan.</span></div>}
        {section === 'fungsi' && <p className="tv-lead">{info.short}</p>}
        <ComponentBody id={selected} section={section} />
      </Reader>
    </Shell>
  );
}

const AKI: [string, number][] = [['Mesin mati 12,6\u00a0V', 12.6], ['Mesin hidup 14,2\u00a0V', 14.2], ['Aki tekor 11\u00a0V', 11]];

function FaultPanel({ onClose }: { onClose: () => void }) {
  const { input, setInput, toggleFault } = useLab();
  return (
    <Shell title="Simulasi kerusakan" focusKey="rusak" onClose={onClose}>
      <div className="tv-row three" data-group>
        {AKI.map(([label, v]) => <button key={v} type="button" className="tv-btn small" aria-pressed={input.batteryVoltage === v} data-current={input.batteryVoltage === v} onClick={() => setInput((p) => ({ ...p, batteryVoltage: v }))}>{label}</button>)}
      </div>
      <div className="tv-list tick" data-scroll data-group>
        {FAULTS.map((f, i) => (
          <button key={f.id} type="button" aria-pressed={input.faults.includes(f.id)} data-start={i === 0 || undefined} onClick={() => toggleFault(f.id)}>
            <u>{input.faults.includes(f.id) && <Icon name="check" />}</u><span>{f.label}<small>{f.hint}</small></span>
          </button>
        ))}
      </div>
      <button type="button" className="tv-btn" disabled={!input.faults.length} onClick={() => setInput((p) => ({ ...p, faults: [] }))}>Perbaiki semua</button>
    </Shell>
  );
}

function MeterPanel({ onClose }: { onClose: () => void }) {
  const { sim, select } = useLab();
  const [tp, setTp] = useState(TEST_POINTS[0].id);
  const at = TEST_POINTS.find((t) => t.id === tp)!;
  return (
    <Shell title="Multimeter" focusKey="ukur" onClose={onClose}>
      <Meter value={measure(sim, tp)} label={at.label} note={at.description} />
      <div className="tv-list" data-scroll data-group>
        {TEST_POINTS.map((t) => <button key={t.id} type="button" aria-pressed={t.id === tp} data-current={t.id === tp} onClick={() => setTp(t.id)}><span>{t.label}</span></button>)}
      </div>
      <button type="button" className="tv-btn" onClick={() => select(at.componentId)}><Icon name="pin" /> Tunjukkan di model</button>
    </Shell>
  );
}

function ViewPanel({ onClose }: { onClose: () => void }) {
  const { view, selected, setView, show, toggle, quality, setQuality } = useLab();
  const [full, setFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  const swap = () => { const p = full ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.(); p?.catch(() => {}); };
  return (
    <Shell title="Tampilan" focusKey="tampilan" onClose={onClose}>
      <div className="tv-scroll" data-scroll>
        <h3>Sudut pandang</h3>
        <div className="tv-row two" data-group>
          {(Object.keys(VIEWS) as ViewName[]).map((v) => <button key={v} type="button" className="tv-btn small" aria-pressed={!selected && view === v} data-current={!selected && view === v} onClick={() => setView(v)}>{VIEWS[v].label}</button>)}
        </div>
        <h3>Lapisan</h3>
        <div className="tv-row two" data-group>
          {LAYERS.map((l) => <button key={l.id} type="button" className="tv-btn small" aria-pressed={layerOn(show, l.id)} onClick={() => toggle(l.id)}><Icon name={l.icon} /> {l.label}</button>)}
          {!!document.documentElement.requestFullscreen && <button type="button" className="tv-btn small" aria-pressed={full} onClick={swap}><Icon name="full" /> Layar penuh</button>}
        </div>
        <h3>Kualitas gambar</h3>
        <div className="tv-row two" data-group>
          {(Object.keys(QUALITY_LABEL) as QualityPref[]).map((q) => <button key={q} type="button" className="tv-btn small" aria-pressed={quality === q} data-current={quality === q} onClick={() => setQuality(q)}>{QUALITY_LABEL[q]}</button>)}
        </div>
        <p className="tv-tip">Pilih “Hemat” bila gambar tersendat.</p>
      </div>
    </Shell>
  );
}
