import { useMemo, useState } from 'react';
import { SCENARIOS, type Scenario } from '../content/lessons';
import { FAULTS, TEST_POINTS, simulate } from '../sim/engine';
import type { ComponentId, FaultId, SimInput } from '../sim/types';
import { ControlPanel } from './ControlPanel';
import { Multimeter } from './Multimeter';
import { Schematic } from './Schematic';
import { StatusBar } from './StatusBar';
import { InfoPanel } from './InfoPanel';

interface LogRow {
  tp: string;
  value: number;
  sw: string;
}

function pickRandom(exclude?: FaultId): Scenario {
  const pool = SCENARIOS.filter((s) => s.fault !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function DiagnosisLab() {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [input, setInput] = useState<SimInput>({ lightSwitch: 'OFF', dimmer: 'LO', batteryVoltage: 12.6, faults: [] });
  const [log, setLog] = useState<LogRow[]>([]);
  const [answer, setAnswer] = useState<FaultId | ''>('');
  const [result, setResult] = useState<null | boolean>(null);
  const [selected, setSelected] = useState<ComponentId | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const sim = useMemo(() => {
    const s = simulate(input);
    // Sembunyikan penanda kerusakan selama diagnosis
    return result === null ? { ...s, faultyComponents: [] } : s;
  }, [input, result]);

  const start = (s: Scenario) => {
    setScenario(s);
    setInput({ lightSwitch: 'OFF', dimmer: 'LO', batteryVoltage: s.batteryVoltage ?? 12.6, faults: [s.fault] });
    setLog([]);
    setAnswer('');
    setResult(null);
    setSelected(null);
  };

  const submit = () => {
    if (!scenario || !answer) return;
    const ok = answer === scenario.fault;
    setResult(ok);
    setScore((p) => ({ correct: p.correct + (ok ? 1 : 0), total: p.total + 1 }));
  };

  if (!scenario) {
    return (
      <main className="page">
        <div className="card lab-intro">
          <h2 className="card-title">🔧 Lab Diagnosis Kerusakan</h2>
          <p>
            Anda berperan sebagai mekanik. Sebuah Avanza 1.5 G 2019 datang dengan keluhan pada lampu. Kerusakannya <b>tersembunyi</b>. Tugas Anda:
          </p>
          <ol>
            <li>Baca keluhan pelanggan.</li>
            <li>Konfirmasi gejala dengan mengoperasikan sakelar lampu.</li>
            <li>Gunakan diagram dan multimeter untuk mengukur titik-titik uji. Catat hasilnya.</li>
            <li>Tentukan komponen yang rusak. Semakin sedikit pengukuran yang tepat sasaran, semakin baik!</li>
          </ol>
          <div className="preset-row">
            <button className="primary big" onClick={() => start(pickRandom())}>
              🎲 Mulai kasus acak
            </button>
          </div>
          <h3>Atau pilih kasus:</h3>
          <div className="case-grid">
            {SCENARIOS.map((s, i) => (
              <button key={s.fault} className="case" onClick={() => start(s)}>
                <b>Kasus {i + 1}</b>
                <span>{s.complaint}</span>
              </button>
            ))}
          </div>
          {score.total > 0 && (
            <p className="muted">
              Skor sesi ini: {score.correct}/{score.total}
            </p>
          )}
        </div>
      </main>
    );
  }

  const keyHit = scenario.keyTestPoints.filter((k) => log.some((l) => l.tp === k)).length;

  return (
    <main className="layout-diagram">
      <section className="card diagram-card">
        <div className="complaint">
          <span className="complaint-tag">📋 Keluhan</span> {scenario.complaint}
        </div>
        <Schematic sim={sim} selected={selected} onSelect={setSelected} />
        <StatusBar sim={sim} />
      </section>
      <aside className="sidebar">
        <ControlPanel input={input} setInput={setInput} sim={sim} hideFaults />
        <Multimeter
          sim={sim}
          onLocate={setSelected}
          onMeasure={(tp, value) => setLog((l) => [...l, { tp, value, sw: `${input.lightSwitch}/${input.dimmer}` }])}
        />
        <div className="card">
          <h2 className="card-title">📝 Lembar Kerja</h2>
          {log.length === 0 ? (
            <p className="small muted">Belum ada hasil ukur. Pilih titik uji pada multimeter lalu klik "Catat hasil ukur".</p>
          ) : (
            <table className="spec log">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Titik uji</th>
                  <th>Posisi</th>
                  <th>Hasil</th>
                </tr>
              </thead>
              <tbody>
                {log.map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{TEST_POINTS.find((t) => t.id === r.tp)?.label}</td>
                    <td>{r.sw}</td>
                    <td>
                      <b>{r.value.toFixed(2)} V</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="ctrl-group">
            <div className="ctrl-label">Diagnosis saya: komponen/kerusakan</div>
            <select value={answer} onChange={(e) => setAnswer(e.target.value as FaultId)} disabled={result !== null}>
              <option value="">— pilih —</option>
              {FAULTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          {result === null ? (
            <button className="primary" disabled={!answer} onClick={submit}>
              Kirim diagnosis
            </button>
          ) : (
            <div className={result ? 'alert ok' : 'alert'}>
              <b>{result ? '✅ Tepat!' : `❌ Belum tepat. Jawaban: ${FAULTS.find((f) => f.id === scenario.fault)?.label}`}</b>
              <p>{scenario.explanation}</p>
              <p className="small">
                Titik uji kunci yang Anda ukur: {keyHit}/{scenario.keyTestPoints.length} · total pengukuran: {log.length}
              </p>
              <p className="small">
                Titik uji kunci: {scenario.keyTestPoints.map((k) => TEST_POINTS.find((t) => t.id === k)?.label).join('; ')}
              </p>
            </div>
          )}
          <div className="preset-row">
            {result !== null && (
              <button className="primary" onClick={() => start(pickRandom(scenario.fault))}>
                Kasus berikutnya →
              </button>
            )}
            <button className="mini" onClick={() => setScenario(null)}>
              Kembali ke daftar kasus
            </button>
          </div>
          <p className="small muted">
            Skor: {score.correct}/{score.total}
          </p>
        </div>
        <InfoPanel id={selected} sim={sim} onClose={() => setSelected(null)} onSelect={setSelected} />
      </aside>
    </main>
  );
}
