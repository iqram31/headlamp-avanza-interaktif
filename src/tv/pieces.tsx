/** Potongan antarmuka TV yang dipakai beberapa layar. */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { num } from '../sim/describe';
import type { DimmerPos, LightSwitchPos, SimInput, SimOutput } from '../sim/types';
import { Icon } from '../ui/icons';
import type { IconName } from '../ui/icons';

const SWITCH: [LightSwitchPos, string][] = [['OFF', 'Mati'], ['TAIL', 'Senja'], ['HEAD', 'Utama']];
const DIMMER: [DimmerPos, string][] = [['LO', 'Dekat'], ['HI', 'Jauh'], ['FLASH', 'Isyarat']];

/** `fog`: sakelar lampu kabut; diisi hanya di layar yang menampilkan modelnya. */
export function SwitchPad({ input, setInput, flash, fog }: { input: SimInput; setInput: (fn: (p: SimInput) => SimInput) => void; flash: () => void; fog?: { level: number; toggle: () => void } }) {
  return (
    <>
      <div className="tv-pad">
        <span>Sakelar lampu</span>
        <div data-group>
          {SWITCH.map(([id, note]) => <button key={id} type="button" aria-pressed={input.lightSwitch === id} data-current={input.lightSwitch === id} onClick={() => setInput((p) => ({ ...p, lightSwitch: id }))}><b>{id}</b><small>{note}</small></button>)}
        </div>
      </div>
      {fog && (
        <div className="tv-pad one">
          <span>Lampu kabut</span>
          <div data-group>
            <button type="button" aria-pressed={input.fog} onClick={fog.toggle}><b>FOG</b><small>{fog.level > 0 ? 'Menyala' : input.fog ? 'Menunggu' : 'Mati'}</small></button>
          </div>
        </div>
      )}
      <div className="tv-pad blue">
        <span>Dimmer</span>
        <div data-group>
          {DIMMER.map(([id, note]) => <button key={id} type="button" aria-pressed={input.dimmer === id} data-current={input.dimmer === id} onClick={() => (id === 'FLASH' ? flash() : setInput((p) => ({ ...p, dimmer: id })))}><b>{id}</b><small>{note}</small></button>)}
        </div>
      </div>
    </>
  );
}

export function DockButton({ icon, label, on, badge, start, disabled, onClick }: { icon: IconName; label: string; on?: boolean; badge?: number; start?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="tv-act" aria-pressed={on} disabled={disabled} data-start={start || undefined} onClick={onClick}>
      <Icon name={icon} /><span>{label}</span>{!!badge && <em>{badge}</em>}
    </button>
  );
}

export function Stats({ sim, left }: { sim: SimOutput; left?: boolean }) {
  const row = (label: string, value: string, on: boolean, blue = false) => <li key={label} data-on={on ? (blue ? 'blue' : 'yes') : undefined}><i /><span>{label}</span><b>{value}</b></li>;
  return (
    <ul className={left ? 'tv-stats left' : 'tv-stats'} data-cover>
      {row('Relay HEAD', sim.relayHeadOn ? 'Menutup' : 'Terbuka', sim.relayHeadOn)}
      {row('Relay TAIL', sim.relayTailOn ? 'Menutup' : 'Terbuka', sim.relayTailOn)}
      {row('Indikator HI', sim.highIndicator ? 'Menyala' : 'Mati', sim.highIndicator, true)}
      {sim.input.fog && row('Lampu kabut', sim.fog > 0 ? 'Menyala' : 'Menunggu', sim.fog > 0)}
      {row('Arus total', `${num(sim.totalCurrent, 1)} A`, sim.totalCurrent > 0.01)}
      {row('Tegangan aki', `${num(sim.batteryLoaded, 1)} V`, sim.batteryLoaded > 11.9)}
    </ul>
  );
}

export function Meter({ value, label, note }: { value: number; label: string; note: string }) {
  return (
    <div className="tv-dmm">
      <div className="tv-dmm-screen"><small>V DC</small><b>{num(value, 2)}</b><small>V</small></div>
      <p><b>{label}</b><br />{note}</p>
    </div>
  );
}

export function Reader({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return <div className={`tv-read ${className}`} data-scroll tabIndex={0} key={id}>{children}</div>;
}

/** true setelah tidak ada masukan selama `ms`. */
export function useIdle(ms: number): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let t = 0;
    const wake = () => { setIdle(false); clearTimeout(t); t = window.setTimeout(() => setIdle(true), ms); };
    const list = ['keydown', 'pointerdown', 'pointermove', 'wheel'] as const;
    wake(); list.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => { clearTimeout(t); list.forEach((e) => window.removeEventListener(e, wake)); };
  }, [ms]);
  return idle;
}
