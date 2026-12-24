/** Isi materi satu komponen per bagian (fungsi, cara kerja, dan seterusnya). */
import { COMPONENTS } from '../content/components';
import type { ComponentId } from '../sim/types';
import { Icon } from './icons';

export type Section = 'fungsi' | 'kerja' | 'spek' | 'gejala' | 'periksa' | 'k3';
export const SECTIONS: { id: Section; label: string }[] = [
  { id: 'fungsi', label: 'Fungsi' },
  { id: 'kerja', label: 'Cara kerja' },
  { id: 'spek', label: 'Spesifikasi' },
  { id: 'gejala', label: 'Gejala rusak' },
  { id: 'periksa', label: 'Pemeriksaan' },
  { id: 'k3', label: 'K3' },
];

export function ComponentBody({ id, section }: { id: ComponentId; section: Section }) {
  const c = COMPONENTS[id];
  const lines = (list: string[]) => list.map((t) => <li key={t}>{t}</li>);
  if (section === 'fungsi') return (
    <>
      <p>{c.function}</p>
      <p className="where"><Icon name="pin" /> <span><b>Letak:</b> {c.location}</span></p>
      {c.trivia && <div className="note"><Icon name="bulb" /> <span>{c.trivia}</span></div>}
    </>
  );
  if (section === 'kerja') return <ol>{lines(c.howItWorks)}</ol>;
  if (section === 'periksa') return <ol>{lines(c.inspection)}</ol>;
  if (section === 'gejala') return <ul>{lines(c.symptoms)}</ul>;
  if (section === 'k3') return <ul className="warn-list">{lines(c.safety)}</ul>;
  return (
    <>
      <table className="spec">
        <tbody>
          {c.specs.map((s) => <tr key={s.label}><th>{s.label}</th><td>{s.value} <span className={s.basis === 'Terverifikasi' ? 'tag ok' : 'tag'}>{s.basis}</span></td></tr>)}
        </tbody>
      </table>
      <p className="small muted">“Terverifikasi” berasal dari sumber publikasi. “Ilustrasi” adalah nilai khas untuk pembelajaran; cocokkan dengan buku pedoman reparasi.</p>
    </>
  );
}
