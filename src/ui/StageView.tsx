/** Panggung 3D beserta pemuatnya. Bila WebGL2 tidak tersedia, diagram rangkaian menggantikannya. */
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';
import { useLab } from '../lab';
import { hasWebGL2 } from '../three/kit/quality';
import type { CameraHandle } from '../three/CircuitScene';
import type { Inset } from '../three/world/rig';
import { ErrorBoundary } from './ErrorBoundary';
import { Schematic } from './Schematic';

const CircuitScene = lazy(() => import('../three/CircuitScene'));

interface Props { active?: boolean; inset?: Inset; drift?: boolean; handle?: RefObject<CameraHandle | null> }

export function StageView({ active = true, inset, drift, handle }: Props) {
  const lab = useLab();
  const { bench, selected, step, roaming, sim, patchBench } = lab;
  const [ready, setReady] = useState(false);
  const led = step && !roaming ? step : null; // tur sedang memimpin kamera
  const wires = useMemo(() => (led?.wires?.length ? new Set(led.wires) : null), [led]);
  const flat = (why: string) => (
    <div className="stage-flat">
      <p>{why}</p>
      <Schematic sim={sim} selected={selected} onSelect={lab.select} />
    </div>
  );
  if (!hasWebGL2()) return flat('Peramban ini belum mendukung WebGL2, jadi rangkaian ditampilkan sebagai diagram. Simulasi, multimeter, dan materi tetap berfungsi penuh.');
  return (
    <ErrorBoundary fallback={flat('Tampilan 3D gagal dimuat. Periksa koneksi lalu muat ulang halaman; sementara itu diagram di bawah tetap bisa dipakai.')}>
      <Suspense fallback={null}>
        <CircuitScene
          sim={sim} selected={selected} onSelect={lab.select}
          showLabels={lab.show.labels} showFlow={lab.show.flow} xray={lab.show.xray} hood={lab.show.hood} highlightFaults={lab.show.faults}
          view={lab.view} shot={led?.shot ?? null} focusWires={wires} wall={led ? !!led.wall : undefined}
          quality={lab.quality} active={active} inset={inset} drift={drift} handle={handle} onReady={() => setReady(true)}
          bench={bench && selected ? { id: selected, sim, explode: bench.explode, active: bench.part, onActive: (part) => patchBench({ part }), labels: lab.show.labels, flow: lab.show.flow } : null}
        />
      </Suspense>
      <Loader done={ready} />
    </ErrorBoundary>
  );
}

/** Bilah kemajuan unduhan model; memudar setelah gambar pertama siap. */
function Loader({ done }: { done: boolean }) {
  const [part, setPart] = useState(0), [gone, setGone] = useState(false);
  useEffect(() => {
    let stop = () => {}, alive = true;
    import('../three/kit/assets').then((m) => { if (alive) stop = m.watchProgress(setPart); }, () => {});
    return () => { alive = false; stop(); };
  }, []);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(t);
  }, [done]);
  if (gone) return null;
  const pct = Math.round(part * 100);
  return (
    <div className={done ? 'loader done' : 'loader'} role="status">
      <div className="loader-box">
        <div className="loader-lamp" />
        <b>{pct < 100 ? 'Memuat model 3D' : 'Menyiapkan cahaya'}</b>
        <div className="loader-bar"><i style={{ width: `${Math.max(4, pct)}%` }} /></div>
        <small>{pct < 100 ? `${pct}%` : 'Sebentar lagi'}</small>
      </div>
    </div>
  );
}
