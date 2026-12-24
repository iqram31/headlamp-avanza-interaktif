/** Kendali di atas panggung 3D untuk laptop dan HP: sudut pandang, lapisan tampilan, dan tombol tur. */
import { useState } from 'react';
import type { Show } from '../lab';
import { useLab } from '../lab';
import { QUALITY_LABEL } from '../three/kit/quality';
import type { QualityPref } from '../three/kit/quality';
import { VIEWS } from '../three/layout';
import type { ViewName } from '../three/layout';
import { Icon } from './icons';
import type { IconName } from './icons';

export const LAYERS: { id: keyof Show; label: string; icon: IconName; hint: string }[] = [
  { id: 'xray', label: 'Sinar-X', icon: 'xray', hint: 'Bodi dibuat tembus pandang supaya kabel terlihat' },
  { id: 'hood', label: 'Buka kap', icon: 'hood', hint: 'Lihat ruang mesin dengan bodi utuh; sinar-X dimatikan' },
  { id: 'flow', label: 'Animasi arus', icon: 'flow', hint: 'Denyut cahaya mengikuti arah arus (+) ke (−)' },
  { id: 'labels', label: 'Label', icon: 'label', hint: 'Nama komponen pada model' },
  { id: 'faults', label: 'Tandai rusak', icon: 'fault', hint: 'Sorot merah komponen yang diberi gangguan' },
];

export const layerOn = (show: Show, id: keyof Show) => (id === 'hood' ? show.hood && !show.xray : show[id]);

export function CopyLink({ className = 'mini' }: { className?: string }) {
  const { link } = useLab();
  const [note, setNote] = useState('');
  const copy = async () => {
    const url = link();
    try { await navigator.clipboard.writeText(url); setNote('Tautan tersalin'); } catch { window.history.replaceState(window.history.state, '', url); setNote('Salin dari bilah alamat'); }
    setTimeout(() => setNote(''), 2400);
  };
  return <button type="button" className={className} onClick={copy} title="Tautan membuka kondisi simulasi yang sama persis"><Icon name="link" /> {note || 'Salin tautan'}</button>;
}

export function ViewPicker() {
  const { view, selected, step, roaming, setView } = useLab();
  const now = selected || (step?.shot && !roaming) ? null : view;
  return (
    <div className="view-row" role="group" aria-label="Sudut pandang">
      {(Object.keys(VIEWS) as ViewName[]).map((v) => <button key={v} type="button" className={now === v ? 'chip on' : 'chip'} aria-pressed={now === v} onClick={() => setView(v)}>{VIEWS[v].label}</button>)}
    </div>
  );
}

export function LayerPicker() {
  const { show, toggle, quality, setQuality } = useLab();
  return (
    <div className="layer-row" data-cover role="group" aria-label="Lapisan tampilan">
      {LAYERS.map((l) => {
        const on = layerOn(show, l.id);
        return <button key={l.id} type="button" className={on ? 'chip tool on' : 'chip tool'} aria-pressed={on} title={l.hint} onClick={() => toggle(l.id)}><Icon name={l.icon} /> <span>{l.label}</span></button>;
      })}
      <label className="chip tool pick" title="Turunkan bila gambar tersendat">
        <Icon name="tune" />
        <select value={quality} onChange={(e) => setQuality(e.target.value as QualityPref)} aria-label="Kualitas gambar">
          {(Object.keys(QUALITY_LABEL) as QualityPref[]).map((q) => <option key={q} value={q}>Kualitas: {QUALITY_LABEL[q]}</option>)}
        </select>
      </label>
    </div>
  );
}
