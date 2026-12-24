/** Pratinjau adegan utama tanpa antarmuka: ?ls=HEAD&dim=LO&view=rangkaian&sel=relayHead&xray=1&f=...&q=maksimal; bench=relayHead&ex=1&part=2 membuka meja bongkar; window.set({...}) mengubah keadaan. */
import { Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { simulate } from '../../src/sim/engine';
import type { ComponentId, SimInput } from '../../src/sim/types';
import { CircuitScene } from '../../src/three/CircuitScene';
import type { ViewName } from '../../src/three/layout';
import type { QualityPref } from '../../src/three/kit/quality';
import '../../src/index.css';

const w = window as unknown as { ready?: boolean; set: (p: Record<string, string>) => void };
const first = Object.fromEntries(new URLSearchParams(location.search));

function App() {
  const [q, setQ] = useState<Record<string, string | undefined>>(first);
  w.set = (p) => setQ((o) => ({ ...o, ...p }));
  const input = { lightSwitch: q.ls ?? 'OFF', dimmer: q.dim ?? 'LO', batteryVoltage: Number(q.v ?? 12.6), faults: q.f ? q.f.split(',') : [] } as SimInput;
  const cam = q.cam ? q.cam.split(',').map(Number) : null;
  const sim = simulate(input);
  return (
    <CircuitScene
      sim={sim} selected={(q.sel as ComponentId) || null} onSelect={(s) => setQ((o) => ({ ...o, sel: s ?? '' }))} showLabels={q.lab !== '0'} showFlow
      xray={q.xray !== '0'} hood={q.hood === '1'} highlightFaults view={(q.view as ViewName) ?? 'rangkaian'} quality={(q.q as QualityPref) ?? 'maksimal'}
      shot={cam ? { eye: [cam[0], cam[1], cam[2]], aim: [cam[3], cam[4], cam[5]] } : null}
      bench={q.bench ? { id: q.bench as ComponentId, sim, explode: Number(q.ex ?? 1), active: q.part ? Number(q.part) : null, onActive: (i) => setQ((o) => ({ ...o, part: i === null ? '' : String(i) })), labels: q.lab !== '0', flow: true } : null}
      onReady={() => { setTimeout(() => { w.ready = true; }, 2600); }}
    />
  );
}
createRoot(document.getElementById('root')!).render(<Suspense fallback={null}><App /></Suspense>);
