import { SCENARIOS } from '../content/lessons';
import { num } from '../sim/describe';
import { FAULTS, TEST_POINTS } from '../sim/engine';
import type { FaultId } from '../sim/types';
import { ControlPanel } from './ControlPanel';
import { InfoPanel } from './InfoPanel';
import { Multimeter } from './Multimeter';
import { Schematic } from './Schematic';
import { StatusBar } from './StatusBar';
import { Icon } from './icons';
import { useDiagnosis } from './useDiagnosis';

const pointName = (id: string) => TEST_POINTS.find((t) => t.id === id)?.label ?? id;
const faultName = (id: FaultId) => FAULTS.find((f) => f.id === id)?.label ?? id;

export function DiagnosisLab() {
  const d = useDiagnosis();

  if (!d.scenario) {
    return (
      <main className="page">
        <div className="card lab-intro">
          <h2 className="card-title"><Icon name="lab" /> Lab Diagnosis Kerusakan</h2>
          <p>Anda berperan sebagai mekanik. Sebuah Avanza 1.5 G 2019 datang dengan keluhan pada lampu, dan kerusakannya <b>tersembunyi</b>. Langkah kerjanya:</p>
          <ol>
            <li>Baca keluhan pelanggan.</li>
            <li>Pastikan gejalanya dengan mengoperasikan sakelar lampu.</li>
            <li>Ukur titik uji dengan multimeter sambil membaca diagram, lalu catat hasilnya.</li>
            <li>Tentukan komponen yang rusak. Makin sedikit pengukuran yang tepat sasaran, makin baik.</li>
          </ol>
          <div className="preset-row">
            <button type="button" className="primary big" onClick={d.startRandom}><Icon name="dice" /> Mulai kasus acak</button>
          </div>
          <h3>Atau pilih kasus</h3>
          <div className="case-grid">
            {SCENARIOS.map((s, i) => (
              <button key={s.fault} type="button" className="case" onClick={() => d.start(s)}>
                <b>Kasus {i + 1}</b>
                <span>{s.complaint}</span>
              </button>
            ))}
          </div>
          {d.score.total > 0 && <p className="muted">Skor sesi ini: {d.score.correct}/{d.score.total}</p>}
        </div>
      </main>
    );
  }

  const s = d.scenario;
  return (
    <main className="layout-diagram">
      <section className="card diagram-card">
        <div className="complaint"><span className="complaint-tag"><Icon name="note" /> Keluhan</span> {s.complaint}</div>
        <Schematic sim={d.sim} selected={d.selected} onSelect={d.setSelected} />
        <StatusBar sim={d.sim} />
      </section>
      <aside className="sidebar">
        <ControlPanel input={d.input} setInput={d.setInput} sim={d.sim} hideFaults />
        <Multimeter sim={d.sim} onLocate={d.setSelected} onMeasure={d.record} />
        <div className="card">
          <h2 className="card-title"><Icon name="note" /> Lembar Kerja</h2>
          {d.log.length === 0 ? (
            <p className="small muted">Belum ada hasil ukur. Pilih titik uji pada multimeter lalu tekan “Catat hasil ukur”.</p>
          ) : (
            <table className="spec log">
              <thead><tr><th>#</th><th>Titik uji</th><th>Posisi</th><th>Hasil</th></tr></thead>
              <tbody>
                {d.log.map((r, i) => <tr key={i}><td>{i + 1}</td><td>{pointName(r.tp)}</td><td>{r.sw}</td><td><b>{num(r.value, 2)} V</b></td></tr>)}
              </tbody>
            </table>
          )}

          <div className="ctrl-group">
            <label className="ctrl-label" htmlFor="jawaban">Diagnosis saya</label>
            <select id="jawaban" value={d.answer} onChange={(e) => d.setAnswer(e.target.value as FaultId)} disabled={d.result !== null}>
              <option value="">Pilih kerusakan</option>
              {FAULTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>
          {d.result === null ? (
            <button type="button" className="primary" disabled={!d.answer} onClick={d.submit}>Kirim diagnosis</button>
          ) : (
            <div className={d.result ? 'verdict ok' : 'verdict'}>
              <b>{d.result ? 'Tepat.' : `Belum tepat. Jawabannya: ${faultName(s.fault)}`}</b>
              <p>{s.explanation}</p>
              <p className="small">Titik uji kunci yang Anda ukur: {d.keyHit} dari {s.keyTestPoints.length}. Total pengukuran: {d.log.length}.</p>
              <p className="small">Titik uji kunci: {s.keyTestPoints.map(pointName).join('; ')}</p>
            </div>
          )}
          <div className="preset-row">
            {d.result !== null && <button type="button" className="primary" onClick={d.startRandom}>Kasus berikutnya <Icon name="next" /></button>}
            <button type="button" className="mini" onClick={d.leave}>Kembali ke daftar kasus</button>
          </div>
          <p className="small muted">Skor: {d.score.correct}/{d.score.total}</p>
        </div>
        <InfoPanel id={d.selected} sim={d.sim} onClose={() => d.setSelected(null)} onSelect={d.setSelected} inline />
      </aside>
    </main>
  );
}
