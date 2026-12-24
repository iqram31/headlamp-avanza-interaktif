/** Kendali meja bongkar: rakit-urai, daftar bagian, dan catatan bagian yang dipilih. */
import { COMPONENTS } from '../content/components';
import { partsOf } from '../content/parts';
import { useLab } from '../lab';
import type { ComponentId, SimOutput } from '../sim/types';
import { Icon } from './icons';

export function BenchHead() {
  const { selected, closeBench } = useLab();
  if (!selected) return null;
  return (
    <div className="bench-head" data-cover>
      <button type="button" className="chip strong" onClick={closeBench}><Icon name="back" /> Kembali ke mobil</button>
      <b>{COMPONENTS[selected].name}</b>
    </div>
  );
}

/** Bagian yang bisa dipilih; kerak korosi hanya ada saat gangguannya dipasang. */
export const partList = (id: ComponentId, sim: SimOutput) => partsOf(id).map((p, i) => ({ ...p, i })).filter((p) => p.nodes[0] !== 'corrosion' || (id === 'groundLh' && sim.input.faults.includes('groundLhCorroded')));

export function BenchBar() {
  const { bench, selected, sim, patchBench } = useLab();
  if (!bench || !selected) return null;
  const parts = partList(selected, sim);
  const now = bench.part === null ? null : partsOf(selected)[bench.part];
  return (
    <section className="bench-bar" data-cover aria-label="Bagian komponen">
        <label className="bench-slide">
          <span>Rakit</span>
          <input type="range" min={0} max={1} step={0.01} value={bench.explode} onChange={(e) => patchBench({ explode: Number(e.target.value) })} aria-label="Rakit atau urai komponen" />
          <span>Urai</span>
        </label>
        <div className="bench-parts">
          {parts.map((p) => <button key={p.i} type="button" className={bench.part === p.i ? 'chip on' : 'chip'} aria-pressed={bench.part === p.i} onClick={() => patchBench({ part: bench.part === p.i ? null : p.i })}>{p.name}</button>)}
        </div>
        <p className="bench-note">{now ? <><b>{now.name}.</b> {now.note}</> : 'Pilih satu bagian untuk membaca fungsinya. Operasikan sakelar untuk melihat arus bergerak di dalam komponen.'}</p>
    </section>
  );
}
