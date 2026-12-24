import { useState } from 'react';
import { num } from '../sim/describe';
import { Icon } from './icons';
import { TEST_POINTS, measure } from '../sim/engine';
import type { ComponentId, SimOutput } from '../sim/types';

interface Props {
  sim: SimOutput;
  onLocate?: (id: ComponentId) => void;
  onMeasure?: (tpId: string, value: number) => void;
}

export function Multimeter({ sim, onLocate, onMeasure }: Props) {
  const [tp, setTp] = useState(TEST_POINTS[0].id);
  const point = TEST_POINTS.find((t) => t.id === tp)!;
  const value = measure(sim, tp);

  return (
    <div className="card">
      <h2 className="card-title"><Icon name="meter" /> Multimeter Digital</h2>
      <div className="dmm">
        <div className="dmm-screen" aria-live="polite">
          <span className="dmm-mode">V DC</span>
          <span className="dmm-value">{num(value, 2)}</span>
          <span className="dmm-unit">V</span>
        </div>
        <div className="dmm-probes">
          <div>
            <span className="probe red" /> Probe merah:
            <select
              value={tp}
              onChange={(e) => {
                setTp(e.target.value);
              }}
            >
              {TEST_POINTS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="probe black" /> Probe hitam: massa bodi / terminal (−) aki
          </div>
        </div>
        <p className="small muted">{point.description}</p>
        <div className="preset-row">
          {onLocate && (
            <button className="mini" onClick={() => onLocate(point.componentId)}>
              <Icon name="pin" /> Tunjukkan komponen
            </button>
          )}
          {onMeasure && (
            <button className="mini primary" onClick={() => onMeasure(tp, value)}>
              <Icon name="note" /> Catat hasil ukur
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
