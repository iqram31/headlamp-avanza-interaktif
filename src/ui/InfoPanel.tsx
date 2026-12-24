import { Suspense, lazy, useState } from 'react';
import { COMPONENTS, COMPONENT_ORDER } from '../content/components';
import { partsOf } from '../content/parts';
import { useLab } from '../lab';
import type { ComponentId, SimOutput } from '../sim/types';
import { hasWebGL2 } from '../three/kit/quality';
import { ComponentBody, SECTIONS } from './ComponentBody';
import type { Section } from './ComponentBody';
import { ErrorBoundary } from './ErrorBoundary';
import { Icon } from './icons';

const BenchStage = lazy(() => import('../three/Bench'));

interface Props {
  id: ComponentId | null;
  sim: SimOutput;
  onClose: () => void;
  onSelect: (id: ComponentId) => void;
  /** Tampilkan model kecil di dalam panel (tab yang tidak menampilkan mobil). */
  inline?: boolean;
}

export function InfoPanel({ id, sim, onClose, onSelect, inline }: Props) {
  const { bench, openBench, closeBench } = useLab();
  const [section, setSection] = useState<Section>('fungsi');

  if (!id) {
    return (
      <div className="card">
        <h2 className="card-title"><Icon name="list" /> Komponen</h2>
        <p className="small muted">Klik komponen pada model atau diagram, atau pilih dari daftar:</p>
        <div className="comp-grid">
          {COMPONENT_ORDER.map((c) => (
            <button key={c} type="button" className="comp-chip" onClick={() => onSelect(c)}>
              <span className={`cat cat-${COMPONENTS[c].category.replace(/\s/g, '')}`} />
              {COMPONENTS[c].name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const info = COMPONENTS[id];
  return (
    <div className="card info" id="info-panel">
      <div className="info-head">
        <div>
          <div className="info-cat">{info.category}</div>
          <h2 className="card-title">{info.name}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="close" /></button>
      </div>
      {sim.faultyComponents.includes(id) && <div className="alert"><Icon name="fault" /> <span>Komponen ini sedang diberi gangguan pada simulasi.</span></div>}
      <p className="lead">{info.short}</p>

      {inline ? <MiniBench key={id} id={id} sim={sim} /> : bench
        ? <button type="button" className="wide" onClick={closeBench}><Icon name="back" /> Kembali ke mobil</button>
        : <button type="button" className="wide primary" onClick={() => openBench(id)}><Icon name="explode" /> Bongkar komponen ini</button>}

      <div className="subtabs" role="tablist">
        {SECTIONS.map((s) => <button key={s.id} type="button" role="tab" aria-selected={section === s.id} className={section === s.id ? 'subtab active' : 'subtab'} onClick={() => setSection(s.id)}>{s.label}</button>)}
      </div>
      <div className="info-body"><ComponentBody id={id} section={section} /></div>
    </div>
  );
}

function MiniBench({ id, sim }: { id: ComponentId; sim: SimOutput }) {
  const [open, setOpen] = useState(false), [part, setPart] = useState<number | null>(null);
  if (!hasWebGL2()) return null;
  const now = part === null ? null : partsOf(id)[part];
  return (
    <>
      <div className="viewer">
        <ErrorBoundary fallback={<div className="viewer-fallback">Model 3D tidak tersedia di perangkat ini.</div>}>
          <Suspense fallback={<div className="viewer-fallback">Memuat model…</div>}>
            <BenchStage id={id} sim={sim} explode={open ? 1 : 0} active={part} onActive={setPart} labels={false} flow spin={part === null} calm quality="seimbang" />
          </Suspense>
        </ErrorBoundary>
        <button type="button" className="chip viewer-btn" onClick={() => setOpen(!open)}><Icon name="explode" /> {open ? 'Rakit' : 'Urai'}</button>
      </div>
      <p className="small viewer-note">{now ? <><b>{now.name}.</b> {now.note}</> : <span className="muted">Seret untuk memutar, klik bagian untuk membaca fungsinya.</span>}</p>
    </>
  );
}
