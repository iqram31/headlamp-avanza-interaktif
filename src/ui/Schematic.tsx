import type { ComponentId, SimOutput, WireId } from '../sim/types';
import { WIRES, WIRE_KIND_COLOR, WIRE_KIND_LABEL, type WireKind } from '../sim/topology';
import { COMPONENTS } from '../content/components';
import { num } from '../sim/describe';

interface Props {
  sim: SimOutput;
  selected: ComponentId | null;
  onSelect: (id: ComponentId | null) => void;
}

type Pt = [number, number];

/** Jalur kabel pada diagram (koordinat viewBox 1000 × 660). */
const PATHS: Record<WireId, Pt[]> = {
  bat_fl: [[120, 90], [170, 90]],
  bat_ground: [[75, 120], [75, 172]],
  fl_relayHead: [[240, 90], [416, 90], [416, 70], [450, 70]],
  fl_relayTail: [[240, 90], [428, 90], [428, 336], [450, 336]],
  fl_fuseHead: [[240, 90], [270, 90], [270, 168], [300, 168]],
  fuseHead_headCoil: [[380, 168], [480, 168], [480, 140]],
  fuseHead_tailCoil: [[380, 168], [402, 168], [402, 418], [480, 418], [480, 406]],
  headCoil_switch: [[530, 140], [530, 200], [240, 200], [240, 472]],
  tailCoil_switch: [[530, 406], [530, 430], [190, 430], [190, 472]],
  switch_ground: [[280, 582], [280, 618]],
  relayHead_fuseHlpLh: [[560, 70], [584, 70], [584, 56], [612, 56]],
  relayHead_fuseHlpRh: [[560, 70], [584, 70], [584, 126], [612, 126]],
  fuseHlpLh_lampLh: [[692, 56], [800, 56]],
  fuseHlpRh_lampRh: [[692, 126], [732, 126], [732, 256], [800, 256]],
  lampLh_hl: [[800, 101], [746, 101], [746, 448]],
  lampRh_hl: [[800, 301], [758, 301], [758, 448], [746, 448]],
  hl_switch: [[746, 448], [300, 448], [300, 472]],
  lampLh_hu: [[800, 121], [772, 121], [772, 460]],
  lampRh_hu: [[800, 321], [784, 321], [784, 460], [772, 460]],
  hu_switch: [[772, 460], [360, 460], [360, 472]],
  relayHead_meter: [[560, 70], [596, 70], [596, 215], [607, 215]],
  meter_hu: [[652, 240], [652, 284], [704, 284], [704, 474], [772, 474], [772, 460]],
  relayTail_fuseTail: [[560, 336], [612, 336]],
  fuseTail_posLh: [[692, 336], [718, 336], [718, 81], [800, 81]],
  fuseTail_posRh: [[718, 281], [800, 281]],
  lampLh_ground: [[875, 146], [875, 174]],
  lampRh_ground: [[875, 346], [875, 374]],
};

/** Titik cabang: tempat satu kabel terbagi ke beberapa tujuan. */
const JOINTS: Pt[] = [[270, 90], [416, 90], [402, 168], [584, 70], [596, 70], [718, 281], [746, 448], [772, 460]];

const toD = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');

function flowDuration(current: number) {
  // Arus besar → animasi cepat. Skala log agar arus sinyal kecil tetap terlihat bergerak.
  const s = Math.log10(current * 1000 + 1); // 0.02 A → 1.3, 2 A → 3.3
  return Math.max(0.25, 3.2 - s * 0.85);
}

export function Schematic({ sim, selected, onSelect }: Props) {
  const sel = (id: ComponentId) => ({
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelect(id);
    },
    className: `sch-comp ${selected === id ? 'selected' : ''} ${sim.faultyComponents.includes(id) ? 'faulty' : ''}`,
    role: 'button',
    tabIndex: 0,
    'aria-label': COMPONENTS[id].name,
    onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && onSelect(id),
  });

  const lamp = sim.lamps;

  return (
    <>
    <div className="swipe-hint">↔ Geser diagram ke samping untuk melihat seluruh rangkaian</div>
    <div className="schematic-wrap">
      <svg viewBox="0 0 1000 660" className="schematic" onClick={() => onSelect(null)}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="#1b2636" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1000" height="660" fill="url(#grid)" />

        {/* Area */}
        <rect x="150" y="8" width="560" height="431" rx="10" className="sch-zone-box" />
        <text x="164" y="30" className="sch-zone">KOTAK SEKRING &amp; RELAY</text>
        <text x="150" y="650" className="sch-zone">KABIN (KOLOM SETIR)</text>
        <text x="893" y="420" className="sch-zone">DEPAN MOBIL</text>

        {/* Kabel */}
        {WIRES.map((w) => {
          const st = sim.wires[w.id];
          const color = WIRE_KIND_COLOR[w.kind];
          const d = toD(PATHS[w.id]);
          const flowing = st.current > 0.005;
          return (
            <g key={w.id} className="sch-wire">
              <title>
                {w.label}, warna {w.color}: {num(st.voltage, 2)} V, {num(st.current, 2)} A
              </title>
              <path d={d} stroke={color} strokeWidth={st.live || flowing ? 4 : 3} opacity={st.live || flowing ? 1 : 0.28} fill="none" strokeLinejoin="round" />
              {flowing && (
                <path
                  d={d}
                  stroke="#fff"
                  strokeWidth={2}
                  fill="none"
                  strokeDasharray="3 14"
                  className="flow"
                  style={{ animationDuration: `${flowDuration(st.current)}s` }}
                  opacity={0.9}
                />
              )}
            </g>
          );
        })}
        {/* Titik sambungan */}
        {JOINTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} fill="#e6edf6" />)}

        {/* Aki */}
        <g {...sel('battery')}>
          <rect x="30" y="60" width="90" height="60" rx="6" className="sch-box" />
          <line x1="58" y1="76" x2="58" y2="104" stroke="#e6edf6" strokeWidth="3" />
          <line x1="68" y1="82" x2="68" y2="98" stroke="#e6edf6" strokeWidth="6" />
          <line x1="80" y1="76" x2="80" y2="104" stroke="#e6edf6" strokeWidth="3" />
          <line x1="90" y1="82" x2="90" y2="98" stroke="#e6edf6" strokeWidth="6" />
          <text x="75" y="54" className="sch-label">AKI {num(sim.batteryLoaded)} V</text>
          <text x="108" y="78" className="sch-pin">+</text>
          <text x="38" y="78" className="sch-pin">−</text>
        </g>
        <GroundSym x={75} y={172} id="groundBattery" sel={sel} label="Massa aki" />

        {/* Fusible link */}
        <g {...sel('fusibleLink')}>
          <rect x="170" y="72" width="70" height="36" rx="6" className="sch-box" />
          <path d="M180 90 q10 -12 20 0 t20 0 t10 0" stroke="#e6edf6" fill="none" strokeWidth="2.5" />
          <text x="205" y="64" className="sch-label">FL MAIN</text>
        </g>

        <Fuse x={300} y={150} id="fuseHead" label="HEAD 10 A" blown={sim.fuses.fuseHead === 'blown'} sel={sel} />
        <Fuse x={612} y={38} id="fuseHlpLh" label="H-LP LH 10 A" blown={sim.fuses.fuseHlpLh === 'blown'} sel={sel} />
        <Fuse x={612} y={108} id="fuseHlpRh" label="H-LP RH 10 A" blown={sim.fuses.fuseHlpRh === 'blown'} sel={sel} />
        <Fuse x={612} y={318} id="fuseTail" label="TAIL 10 A" blown={sim.fuses.fuseTail === 'blown'} sel={sel} />

        <Relay x={450} y={50} id="relayHead" label="RELAY HEAD" on={sim.relayHeadOn} coil={sim.wires.headCoil_switch.current > 0} sel={sel} />
        <Relay x={450} y={316} id="relayTail" label="RELAY TAIL" on={sim.relayTailOn} coil={sim.wires.tailCoil_switch.current > 0} sel={sel} />

        {/* Indikator meter */}
        <g {...sel('meter')}>
          <rect x="607" y="190" width="90" height="50" rx="6" className="sch-box" />
          <circle cx="652" cy="215" r="15" fill={sim.highIndicator ? '#2f7bff' : '#1a2433'} filter={sim.highIndicator ? 'url(#glow)' : undefined} stroke="#5b6b80" />
          <text x="652" y="220" className="sch-pin" textAnchor="middle">≡D</text>
          <text x="652" y="183" className="sch-label">METER (HI)</text>
        </g>

        {/* Headlamp */}
        <Headlamp x={800} y={36} id="headlampLh" label="HEADLAMP KIRI (LH)" l={lamp.lh} sel={sel} />
        <Headlamp x={800} y={236} id="headlampRh" label="HEADLAMP KANAN (RH)" l={lamp.rh} sel={sel} />
        <GroundSym x={875} y={174} id="groundLh" sel={sel} label="Massa kiri" />
        <GroundSym x={875} y={374} id="groundRh" sel={sel} label="Massa kanan" />

        {/* Sakelar kombinasi */}
        <g {...sel('comboSwitch')}>
          <rect x="150" y="472" width="260" height="110" rx="10" className="sch-box" />
          <text x="426" y="512" className="sch-label left">SAKELAR KOMBINASI LAMPU</text>
          {[
            ['T', 190],
            ['H', 240],
            ['HL', 300],
            ['HU', 360],
          ].map(([t, x]) => (
            <text key={t} x={Number(x) + 7} y={492} className="sch-pin">{t}</text>
          ))}
          <text x="288" y="572" className="sch-pin">E</text>
          <text x="426" y="535" className="sch-small">Sakelar lampu: {sim.input.lightSwitch}</text>
          <text x="426" y="556" className="sch-small">Dimmer: {sim.input.dimmer}</text>
          {/* Kontak yang menutup */}
          <SwitchContact x={190} closed={sim.input.lightSwitch !== 'OFF'} />
          <SwitchContact x={240} closed={sim.input.lightSwitch === 'HEAD' || sim.input.dimmer === 'FLASH'} />
          <SwitchContact x={300} closed={sim.input.dimmer === 'LO'} />
          <SwitchContact x={360} closed={sim.input.dimmer === 'HI' ? !sim.input.faults.includes('dimmerHiWorn') : sim.input.dimmer === 'FLASH'} />
          <line x1="180" y1="547" x2="380" y2="547" stroke="#5b6b80" strokeWidth="2" />
          <line x1="280" y1="547" x2="280" y2="582" stroke="#5b6b80" strokeWidth="2" />
        </g>
        <GroundSym x={280} y={618} id="groundSwitch" sel={sel} label="Massa sakelar" />
      </svg>

      <div className="legend">
        {(Object.keys(WIRE_KIND_COLOR) as WireKind[]).map((k) => (
          <span key={k}>
            <i style={{ background: WIRE_KIND_COLOR[k] }} />
            {WIRE_KIND_LABEL[k]}
          </span>
        ))}
        <span>
          <i className="legend-flow" />
          Titik putih bergerak = arus mengalir (+ → −)
        </span>
      </div>
    </div>
    </>
  );
}

type SelFn = (id: ComponentId) => Record<string, unknown>;

function Fuse({ x, y, id, label, blown, sel }: { x: number; y: number; id: ComponentId; label: string; blown: boolean; sel: SelFn }) {
  return (
    <g {...sel(id)}>
      <rect x={x} y={y} width="80" height="36" rx="6" className="sch-box" />
      <rect x={x + 18} y={y + 11} width="44" height="14" rx="3" fill="#c62828" opacity="0.85" />
      {blown ? (
        <>
          <path d={`M${x + 22} ${y + 18} l10 0`} stroke="#fff" strokeWidth="2" />
          <path d={`M${x + 48} ${y + 18} l10 0`} stroke="#fff" strokeWidth="2" />
          <circle cx={x + 40} cy={y + 18} r="5" fill="#222" />
        </>
      ) : (
        <path d={`M${x + 22} ${y + 18} q9 -7 18 0 t18 0`} stroke="#fff" strokeWidth="2" fill="none" />
      )}
      <text x={x + 40} y={y - 6} className="sch-label">
        {label}
        {blown ? ' PUTUS' : ''}
      </text>
    </g>
  );
}

function Relay({ x, y, id, label, on, coil, sel }: { x: number; y: number; id: ComponentId; label: string; on: boolean; coil: boolean; sel: SelFn }) {
  return (
    <g {...sel(id)}>
      <rect x={x} y={y} width="110" height="90" rx="8" className="sch-box" />
      <text x={x + 55} y={y - 6} className="sch-label">
        {label}
      </text>
      {/* Kontak */}
      <line x1={x} y1={y + 20} x2={x + 35} y2={y + 20} stroke="#e6edf6" strokeWidth="2" />
      <line x1={x + 75} y1={y + 20} x2={x + 110} y2={y + 20} stroke="#e6edf6" strokeWidth="2" />
      <circle cx={x + 35} cy={y + 20} r="3" fill="#e6edf6" />
      <circle cx={x + 75} cy={y + 20} r="3" fill="#e6edf6" />
      <line x1={x + 35} y1={y + 20} x2={x + 75} y2={on ? y + 20 : y + 6} stroke={on ? '#ffd54f' : '#e6edf6'} strokeWidth="3" className="relay-arm" />
      {/* Koil */}
      <rect x={x + 28} y={y + 45} width="54" height="22" rx="4" fill={coil ? '#fb8c00' : 'none'} stroke="#fb8c00" strokeWidth="2" opacity={coil ? 0.9 : 0.7} />
      <path d={`M${x + 32} ${y + 56} q4 -8 8 0 t8 0 t8 0 t8 0 t8 0 t8 0`} stroke={coil ? '#111' : '#fb8c00'} fill="none" strokeWidth="1.5" />
      <line x1={x + 30} y1={y + 67} x2={x + 30} y2={y + 90} stroke="#e6edf6" strokeWidth="2" />
      <line x1={x + 80} y1={y + 67} x2={x + 80} y2={y + 90} stroke="#e6edf6" strokeWidth="2" />
      <line x1={x + 55} y1={y + 45} x2={x + 55} y2={y + 26} stroke="#5b6b80" strokeDasharray="3 3" />
      <text x={x + 14} y={y + 84} className="sch-pin">
        +
      </text>
      <text x={x + 87} y={y + 84} className="sch-pin">
        −
      </text>
    </g>
  );
}

function Headlamp({ x, y, id, label, l, sel }: { x: number; y: number; id: ComponentId; label: string; l: SimOutput['lamps']['lh']; sel: SelFn }) {
  const glow = (v: number, c: string) => (v > 0 ? c : '#1a2433');
  return (
    <g {...sel(id)} className={`${(sel(id) as { className: string }).className} ${l.flicker ? 'flicker' : ''}`}>
      <rect x={x} y={y} width="150" height="110" rx="10" className="sch-box" />
      <text x={x + 75} y={y - 6} className="sch-label">
        {label}
      </text>
      {['+B', 'TAIL', 'HL', 'HU'].map((p, i) => (
        <text key={p} x={x + 6} y={y + 24 + [0, 25, 45, 65][i]} className="sch-pin">
          {p}
        </text>
      ))}
      <text x={x + 66} y={y + 105} className="sch-pin" textAnchor="end">
        E
      </text>
      <rect x={x + 46} y={y + 11} width="97" height="20" rx="4" fill="#0b1119" stroke="#3a4a5e" />
      <text x={x + 94.5} y={y + 26} className="sch-small" textAnchor="middle">
        DRIVER LED
      </text>
      <circle cx={x + 71} cy={y + 56} r="16" fill={glow(l.low, '#fff7c2')} opacity={0.3 + l.low * 0.7} filter={l.low > 0 ? 'url(#glow)' : undefined} stroke="#5b6b80" />
      <text x={x + 71} y={y + 61} className="sch-small" textAnchor="middle">
        LO
      </text>
      <circle cx={x + 116} cy={y + 56} r="16" fill={glow(l.high, '#e3f2ff')} opacity={0.3 + l.high * 0.7} filter={l.high > 0 ? 'url(#glow)' : undefined} stroke="#5b6b80" />
      <text x={x + 116} y={y + 61} className="sch-small" textAnchor="middle">
        HI
      </text>
      <rect x={x + 48} y={y + 81} width="94" height="6" rx="3" fill={glow(l.position, '#ffffff')} opacity={0.3 + l.position * 0.7} />
      <text x={x + 114} y={y + 102} className="sch-small" textAnchor="middle">
        senja
      </text>
    </g>
  );
}

function GroundSym({ x, y, id, sel, label }: { x: number; y: number; id: ComponentId; sel: SelFn; label: string }) {
  return (
    <g {...sel(id)}>
      <rect x={x - 22} y={y - 4} width="44" height="30" fill="transparent" />
      <line x1={x - 14} y1={y} x2={x + 14} y2={y} stroke="#9e9e9e" strokeWidth="3" />
      <line x1={x - 9} y1={y + 6} x2={x + 9} y2={y + 6} stroke="#9e9e9e" strokeWidth="3" />
      <line x1={x - 4} y1={y + 12} x2={x + 4} y2={y + 12} stroke="#9e9e9e" strokeWidth="3" />
      <text x={x + 18} y={y + 10} className="sch-small">
        {label}
      </text>
    </g>
  );
}

function SwitchContact({ x, closed }: { x: number; closed: boolean }) {
  return (
    <g>
      <line x1={x} y1={472} x2={x} y2={507} stroke="#e6edf6" strokeWidth="2" />
      <circle cx={x} cy={507} r="3" fill="#e6edf6" />
      <line x1={x} y1={507} x2={closed ? x : x + 14} y2={closed ? 547 : 537} stroke={closed ? '#ffd54f' : '#e6edf6'} strokeWidth="3" />
    </g>
  );
}
