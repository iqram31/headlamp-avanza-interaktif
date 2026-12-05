import { Suspense, lazy, useState } from 'react';
import { COMPONENTS, COMPONENT_ORDER } from '../content/components';
import type { ComponentId, SimOutput } from '../sim/types';
import { ErrorBoundary } from './ErrorBoundary';

const ComponentViewer = lazy(() => import('../three/ComponentViewer').then((m) => ({ default: m.ComponentViewer })));

interface Props {
  id: ComponentId | null;
  sim: SimOutput;
  onClose: () => void;
  onSelect: (id: ComponentId) => void;
}

type Section = 'fungsi' | 'kerja' | 'spek' | 'gejala' | 'periksa' | 'k3';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'fungsi', label: 'Fungsi' },
  { id: 'kerja', label: 'Cara kerja' },
  { id: 'spek', label: 'Spesifikasi' },
  { id: 'gejala', label: 'Gejala rusak' },
  { id: 'periksa', label: 'Pemeriksaan' },
  { id: 'k3', label: 'K3' },
];

export function InfoPanel({ id, sim, onClose, onSelect }: Props) {
  const [section, setSection] = useState<Section>('fungsi');

  if (!id) {
    return (
      <div className="card">
        <h2 className="card-title">📚 Komponen</h2>
        <p className="small muted">Klik komponen pada model 3D/diagram, atau pilih dari daftar:</p>
        <div className="comp-grid">
          {COMPONENT_ORDER.map((c) => (
            <button key={c} className="comp-chip" onClick={() => onSelect(c)}>
              <span className={`cat cat-${COMPONENTS[c].category.replace(/\s/g, '')}`} />
              {COMPONENTS[c].name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const info = COMPONENTS[id];
  const faulty = sim.faultyComponents.includes(id);

  return (
    <div className="card info" id="info-panel">
      <div className="info-head">
        <div>
          <div className="info-cat">{info.category}</div>
          <h2 className="card-title">{info.name}</h2>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Tutup">
          ✕
        </button>
      </div>
      {faulty && <div className="alert">Komponen ini sedang diberi gangguan pada simulasi.</div>}
      <p className="lead">{info.short}</p>

      <div className="viewer">
        <ErrorBoundary fallback={<div className="viewer-fallback">Model close-up tidak tersedia.</div>}>
          <Suspense fallback={<div className="viewer-fallback">Memuat model…</div>}>
            <ComponentViewer id={id} sim={sim} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <p className="small">
        <b>📍 Letak:</b> {info.location}
      </p>

      <div className="subtabs">
        {SECTIONS.map((s) => (
          <button key={s.id} className={section === s.id ? 'subtab active' : 'subtab'} onClick={() => setSection(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="info-body">
        {section === 'fungsi' && (
          <>
            <p>{info.function}</p>
            {info.trivia && <div className="note">💡 {info.trivia}</div>}
          </>
        )}
        {section === 'kerja' && (
          <ol>
            {info.howItWorks.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        )}
        {section === 'spek' && (
          <table className="spec">
            <tbody>
              {info.specs.map((s, i) => (
                <tr key={i}>
                  <th>{s.label}</th>
                  <td>
                    {s.value} <span className={s.basis === 'Terverifikasi' ? 'tag ok' : 'tag'}>{s.basis}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {section === 'gejala' && (
          <ul>
            {info.symptoms.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        )}
        {section === 'periksa' && (
          <ol>
            {info.inspection.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        )}
        {section === 'k3' && (
          <ul className="warn-list">
            {info.safety.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        )}
      </div>
      {section === 'spek' && (
        <p className="small muted">
          <span className="tag ok">Terverifikasi</span> = dari sumber publikasi. <span className="tag">Ilustrasi</span> = nilai khas untuk pembelajaran; cocokkan dengan
          buku pedoman reparasi.
        </p>
      )}
    </div>
  );
}
