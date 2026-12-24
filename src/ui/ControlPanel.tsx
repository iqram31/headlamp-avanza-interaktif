import { useRef } from 'react';
import type { DimmerPos, FaultId, LightSwitchPos, SimInput, SimOutput } from '../sim/types';
import { FAULTS } from '../sim/engine';
import { num } from '../sim/describe';
import { Icon } from './icons';

interface Props {
  input: SimInput;
  setInput: (fn: SimInput | ((prev: SimInput) => SimInput)) => void;
  sim: SimOutput;
  /** Sembunyikan panel gangguan (dipakai di Lab Diagnosis). */
  hideFaults?: boolean;
  /** Tampilkan sakelar lampu kabut (hanya berguna bila model 3D terlihat). */
  fog?: boolean;
}

const SWITCH_POS: { id: LightSwitchPos; label: string; desc: string }[] = [
  { id: 'OFF', label: 'OFF', desc: 'Semua lampu mati' },
  { id: 'TAIL', label: 'TAIL', desc: 'Lampu senja' },
  { id: 'HEAD', label: 'HEAD', desc: 'Lampu utama + senja' },
];

export function ControlPanel({ input, setInput, sim, hideFaults, fog }: Props) {
  const beforeFlash = useRef<DimmerPos>('LO');
  const fogNote = sim.fog > 0 ? 'Menyala' : !input.fog ? 'Lampu kabut' : input.lightSwitch === 'OFF' ? 'Menunggu TAIL/HEAD' : 'Sinyal TAIL tidak ada';
  const setFog = (on: boolean) => setInput((p) => ({ ...p, fog: on }));

  const setSwitch = (lightSwitch: LightSwitchPos) => setInput((p) => ({ ...p, lightSwitch }));
  const setDimmer = (dimmer: DimmerPos) => setInput((p) => ({ ...p, dimmer }));
  const startFlash = () => {
    if (input.dimmer !== 'FLASH') beforeFlash.current = input.dimmer;
    setDimmer('FLASH');
  };
  const endFlash = () => setInput((p) => (p.dimmer === 'FLASH' ? { ...p, dimmer: beforeFlash.current } : p));
  const toggleFault = (f: FaultId) =>
    setInput((p) => ({ ...p, faults: p.faults.includes(f) ? p.faults.filter((x) => x !== f) : [...p.faults, f] }));

  return (
    <div className="card">
      <h2 className="card-title"><Icon name="switch" /> Panel Kendali</h2>

      <div className="ctrl-group">
        <div className="ctrl-label">Sakelar lampu (ujung tuas diputar)</div>
        <div className="seg">
          {SWITCH_POS.map((s) => (
            <button key={s.id} className={input.lightSwitch === s.id ? 'seg-btn active' : 'seg-btn'} onClick={() => setSwitch(s.id)} title={s.desc}>
              {s.label}
              <small>{s.desc}</small>
            </button>
          ))}
        </div>
      </div>

      {fog && (
        <div className="ctrl-group">
          <div className="ctrl-label">Sakelar lampu kabut (menyala di posisi TAIL atau HEAD)</div>
          <div className="seg two">
            <button className={input.fog ? 'seg-btn' : 'seg-btn active'} aria-pressed={!input.fog} onClick={() => setFog(false)}>OFF<small>Mati</small></button>
            <button className={input.fog ? 'seg-btn active' : 'seg-btn'} aria-pressed={input.fog} onClick={() => setFog(true)}>ON<small>{fogNote}</small></button>
          </div>
        </div>
      )}

      <div className="ctrl-group">
        <div className="ctrl-label">Sakelar dimmer (tuas maju/mundur)</div>
        <div className="seg">
          <button className={input.dimmer === 'LO' ? 'seg-btn active' : 'seg-btn'} onClick={() => setDimmer('LO')}>
            LO<small>Lampu dekat</small>
          </button>
          <button className={input.dimmer === 'HI' ? 'seg-btn active hi' : 'seg-btn'} onClick={() => setDimmer('HI')}>
            HI<small>Lampu jauh</small>
          </button>
          <button
            className={input.dimmer === 'FLASH' ? 'seg-btn active hi' : 'seg-btn'}
            onPointerDown={startFlash}
            onPointerUp={endFlash}
            onPointerLeave={endFlash}
            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && startFlash()}
            onKeyUp={endFlash}
            title="Tahan untuk passing"
          >
            FLASH<small>Tahan = passing</small>
          </button>
        </div>
      </div>

      <div className="ctrl-group">
        <div className="ctrl-label">
          Tegangan aki tanpa beban: <b>{num(input.batteryVoltage)} V</b>
          <span className="muted"> · berbeban {num(sim.batteryLoaded, 2)} V</span>
        </div>
        <input
          type="range"
          min={10}
          max={14.5}
          step={0.1}
          value={input.batteryVoltage}
          onChange={(e) => setInput((p) => ({ ...p, batteryVoltage: Number(e.target.value) }))}
          aria-label="Tegangan aki"
        />
        <div className="preset-row">
          <button className={input.batteryVoltage === 12.6 ? 'mini on' : 'mini'} onClick={() => setInput((p) => ({ ...p, batteryVoltage: 12.6 }))}>Mesin mati (12,6 V)</button>
          <button className={input.batteryVoltage === 14.2 ? 'mini on' : 'mini'} onClick={() => setInput((p) => ({ ...p, batteryVoltage: 14.2 }))}>Mesin hidup (14,2 V)</button>
          <button className={input.batteryVoltage === 11 ? 'mini on' : 'mini'} onClick={() => setInput((p) => ({ ...p, batteryVoltage: 11.0 }))}>Aki tekor (11 V)</button>
        </div>
      </div>

      {!hideFaults && (
        <details className="ctrl-group faults">
          <summary>
            <Icon name="fault" /> Simulasi kerusakan {input.faults.length > 0 && <span className="badge">{input.faults.length} aktif</span>}
          </summary>
          <p className="muted small">Aktifkan satu gangguan, amati gejalanya, lalu lacak dengan multimeter. Bisa dikombinasikan.</p>
          <ul className="fault-list">
            {FAULTS.map((f) => (
              <li key={f.id}>
                <label>
                  <input type="checkbox" checked={input.faults.includes(f.id)} onChange={() => toggleFault(f.id)} />
                  <span>
                    <b>{f.label}</b>
                    <small>{f.hint}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {input.faults.length > 0 && (
            <button className="mini" onClick={() => setInput((p) => ({ ...p, faults: [] }))}>
              Perbaiki semua
            </button>
          )}
        </details>
      )}
    </div>
  );
}
