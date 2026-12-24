import { num } from '../sim/describe';
import type { LampState, SimOutput } from '../sim/types';

export function lampText(l: LampState) {
  const parts: string[] = [];
  if (l.low > 0) parts.push(`LO ${Math.round(l.low * 100)}%`);
  if (l.high > 0) parts.push(`HI ${Math.round(l.high * 100)}%`);
  if (l.position > 0) parts.push(`Senja ${Math.round(l.position * 100)}%`);
  if (parts.length === 0) return 'Mati';
  return parts.join(' · ') + (l.flicker ? ' · berkedip' : '');
}

export function StatusBar({ sim }: { sim: SimOutput }) {
  return (
    <div className="statusbar">
      <Stat label="Relay HEAD" value={sim.relayHeadOn ? 'Menutup' : 'Terbuka'} on={sim.relayHeadOn} />
      <Stat label="Relay TAIL" value={sim.relayTailOn ? 'Menutup' : 'Terbuka'} on={sim.relayTailOn} />
      <Stat label="Headlamp kiri" value={lampText(sim.lamps.lh)} on={sim.lamps.lh.low + sim.lamps.lh.high + sim.lamps.lh.position > 0} warn={sim.lamps.lh.flicker} />
      <Stat label="Headlamp kanan" value={lampText(sim.lamps.rh)} on={sim.lamps.rh.low + sim.lamps.rh.high + sim.lamps.rh.position > 0} warn={sim.lamps.rh.flicker} />
      <Stat label="Indikator HI" value={sim.highIndicator ? 'Menyala' : 'Mati'} on={sim.highIndicator} blue />
      <Stat label="Arus total" value={`${num(sim.totalCurrent, 2)} A`} on={sim.totalCurrent > 0.01} />
    </div>
  );
}

function Stat({ label, value, on, warn, blue }: { label: string; value: string; on: boolean; warn?: boolean; blue?: boolean }) {
  return (
    <div className={`stat ${on ? (blue ? 'on-blue' : 'on') : ''} ${warn ? 'warn' : ''}`}>
      <span className="stat-dot" />
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}
