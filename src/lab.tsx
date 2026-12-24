/** Keadaan bersama seluruh halaman: sakelar, simulasi, komponen terpilih, sudut pandang, tur, meja bongkar, dan mode TV. */
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { COMPONENTS } from './content/components';
import { TOUR } from './content/tour';
import type { TourStep } from './content/tour';
import { DEFAULT_INPUT, FAULTS, simulate } from './sim/engine';
import type { ComponentId, DimmerPos, FaultId, SimInput, SimOutput } from './sim/types';
import { isTvAgent } from './three/kit/quality';
import type { QualityPref } from './three/kit/quality';
import { VIEWS } from './three/layout';
import type { ViewName } from './three/layout';

export const TABS = [
  { id: 'sim', label: 'Simulasi 3D', brief: 'Simulasi' },
  { id: 'diagram', label: 'Diagram Rangkaian', brief: 'Diagram' },
  { id: 'lab', label: 'Lab Diagnosis', brief: 'Lab' },
  { id: 'materi', label: 'Materi', brief: 'Materi' },
  { id: 'kuis', label: 'Kuis', brief: 'Kuis' },
  { id: 'tentang', label: 'Tentang & Sumber', brief: 'Tentang' },
] as const;
export type Tab = (typeof TABS)[number]['id'];
export interface Show { labels: boolean; flow: boolean; xray: boolean; hood: boolean; faults: boolean }
export interface Bench { explode: number; part: number | null }

export interface Lab {
  tab: Tab; setTab: (t: Tab) => void;
  input: SimInput; setInput: (v: SimInput | ((p: SimInput) => SimInput)) => void;
  sim: SimOutput;
  toggleFault: (f: FaultId) => void;
  /** Kedip lampu jauh sesaat, untuk tombol yang tidak bisa ditahan (remote TV). */
  flash: () => void;
  selected: ComponentId | null; select: (id: ComponentId | null) => void;
  view: ViewName; setView: (v: ViewName) => void;
  show: Show; toggle: (k: keyof Show) => void;
  quality: QualityPref; setQuality: (q: QualityPref) => void;
  bench: Bench | null; openBench: (id: ComponentId) => void; patchBench: (p: Partial<Bench>) => void; closeBench: () => void;
  tour: number | null; step: TourStep | null; goTour: (i: number | null) => void;
  /** Pengguna menjelajah sendiri di tengah tur: kamera dan sorotan kabel tidak lagi dipaksa. */
  roaming: boolean;
  tv: boolean; setTv: (on: boolean) => void; canTv: boolean;
  link: () => string;
}

type SetInput = Lab['setInput'];
/** Kedip lampu jauh sesaat, lalu dimmer kembali ke posisi semula. */
export function useFlash(setInput: SetInput) {
  const pulse = useRef<{ timer: number; back: DimmerPos } | null>(null);
  return useCallback(() => {
    setInput((p) => {
      if (pulse.current) clearTimeout(pulse.current.timer);
      const back = p.dimmer === 'FLASH' ? pulse.current?.back ?? 'LO' : p.dimmer;
      pulse.current = { back, timer: window.setTimeout(() => { pulse.current = null; setInput((q) => (q.dimmer === 'FLASH' ? { ...q, dimmer: back } : q)); }, 1500) };
      return { ...p, dimmer: 'FLASH' };
    });
  }, [setInput]);
}

const Ctx = createContext<Lab | null>(null);
export const useLab = (): Lab => use(Ctx)!;

/**
 * Kondisi awal dari alamat halaman, mis. ?tab=sim&ls=HEAD&dim=HI&v=12.4&f=groundLhCorroded&sel=relayHead&urai=1
 * Guru dapat membagikan tautan yang langsung membuka kondisi tertentu.
 */
function fromUrl() {
  const q = new URLSearchParams(window.location.search);
  const ls = q.get('ls'), dim = q.get('dim'), v = Number(q.get('v')), sel = q.get('sel') ?? '', view = q.get('view') ?? '', quality = q.get('q') ?? '';
  const input: SimInput = {
    lightSwitch: ls === 'TAIL' || ls === 'HEAD' ? ls : 'OFF',
    dimmer: dim === 'HI' || dim === 'FLASH' ? dim : 'LO',
    fog: q.get('fog') === '1',
    batteryVoltage: v >= 10 && v <= 14.5 ? v : DEFAULT_INPUT.batteryVoltage,
    faults: (q.get('f') ?? '').split(',').filter((f): f is FaultId => FAULTS.some((x) => x.id === f)),
  };
  const selected = sel in COMPONENTS ? (sel as ComponentId) : null;
  const tour = TOUR.findIndex((s) => s.id === q.get('tur'));
  return {
    input, selected, tour: tour >= 0 ? tour : null,
    tab: TABS.find((t) => t.id === q.get('tab'))?.id ?? 'sim',
    view: view in VIEWS ? (view as ViewName) : 'rangkaian',
    // Di layar sempit label 3D dimatikan dulu supaya tidak menutupi model.
    show: { labels: window.innerWidth > 760, flow: true, xray: q.get('xray') !== '0', hood: q.get('hood') === '1', faults: true } as Show,
    quality: (['hemat', 'seimbang', 'maksimal'].includes(quality) ? quality : 'auto') as QualityPref,
    bench: selected && q.get('urai') ? { explode: q.get('urai') === '0' ? 0 : 1, part: null } : null,
    tv: q.get('tv') === '1' ? true : q.get('tv') === '0' ? false : null,
  };
}

const TV_KEY = 'mode-tv';
const stored = (): boolean | null => { try { const v = localStorage.getItem(TV_KEY); return v === null ? null : v === '1'; } catch { return null; } };
const roomy = () => window.innerWidth >= 900 && window.innerWidth > window.innerHeight * 1.2;

const stepInput = (s: TourStep): SimInput => ({ ...DEFAULT_INPUT, ...s.input, faults: s.input.faults ?? [] });

export function LabProvider({ children }: { children: ReactNode }) {
  const [init] = useState(fromUrl);
  const first = init.tour === null ? null : TOUR[init.tour];
  const [tab, setTab] = useState<Tab>(init.tab);
  const [input, setInput] = useState<SimInput>(first ? stepInput(first) : init.input);
  const [selected, setSelected] = useState<ComponentId | null>(first ? first.selected ?? null : init.selected);
  const [view, setViewRaw] = useState<ViewName>(first?.view ?? init.view);
  const [show, setShow] = useState<Show>(init.show);
  const [quality, setQuality] = useState<QualityPref>(init.quality);
  const [bench, setBench] = useState<Bench | null>(init.bench);
  const [tour, setTour] = useState<number | null>(init.tour);
  const [roaming, setRoaming] = useState(false);
  const [wantTv, setWantTv] = useState<boolean>(() => init.tv ?? stored() ?? isTvAgent());
  const [canTv, setCanTv] = useState(roomy);
  const sim = useMemo(() => simulate(input), [input]);

  useEffect(() => {
    const f = () => setCanTv(roomy());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);

  const select = useCallback((id: ComponentId | null) => {
    setSelected(id); setRoaming(true);
    setBench((b) => (b && id ? { explode: b.explode, part: null } : null));
  }, []);
  const setView = useCallback((v: ViewName) => {
    setViewRaw(v); setSelected(null); setBench(null); setRoaming(true);
    if (v === 'mesin' || v === 'kotak') setShow((s) => (s.xray ? s : { ...s, hood: true }));
  }, []);
  // Kap hanya bisa dibuka pada bodi utuh, jadi sinar-X ikut dimatikan.
  const toggle = useCallback((k: keyof Show) => setShow((s) => (k === 'hood' ? { ...s, xray: false, hood: s.xray || !s.hood } : { ...s, [k]: !s[k] })), []);
  const toggleFault = useCallback((f: FaultId) => setInput((p) => ({ ...p, faults: p.faults.includes(f) ? p.faults.filter((x) => x !== f) : [...p.faults, f] })), []);
  const openBench = useCallback((id: ComponentId) => { setSelected(id); setBench({ explode: 1, part: null }); setRoaming(true); setTab('sim'); }, []);
  const patchBench = useCallback((p: Partial<Bench>) => setBench((b) => (b ? { ...b, ...p } : b)), []);
  const closeBench = useCallback(() => setBench(null), []);

  const goTour = useCallback((i: number | null) => {
    setBench(null); setRoaming(false);
    if (i === null) { setTour(null); setSelected(null); setViewRaw('rangkaian'); return; }
    const s = TOUR[Math.max(0, Math.min(TOUR.length - 1, i))];
    setTab('sim'); setTour(TOUR.indexOf(s)); setInput(stepInput(s)); setSelected(s.selected ?? null); setViewRaw(s.view ?? 'rangkaian');
    setShow((o) => ({ ...o, flow: true, xray: true, hood: false }));
  }, []);

  const flash = useFlash(setInput);

  const setTv = useCallback((on: boolean) => { setWantTv(on); try { localStorage.setItem(TV_KEY, on ? '1' : '0'); } catch { /* penyimpanan dimatikan */ } }, []);
  const tv = wantTv && canTv;

  const link = useCallback(() => {
    const q = new URLSearchParams();
    if (tab !== 'sim') q.set('tab', tab);
    if (tour !== null) q.set('tur', TOUR[tour].id);
    else {
      if (input.lightSwitch !== 'OFF') q.set('ls', input.lightSwitch);
      if (input.dimmer !== 'LO') q.set('dim', input.dimmer);
      if (input.fog) q.set('fog', '1');
      if (input.batteryVoltage !== DEFAULT_INPUT.batteryVoltage) q.set('v', input.batteryVoltage.toFixed(1));
      if (input.faults.length) q.set('f', input.faults.join(','));
      if (selected) q.set('sel', selected); else if (view !== 'rangkaian') q.set('view', view);
      if (bench && selected) q.set('urai', '1');
      if (!show.xray) q.set('xray', '0');
      if (show.hood) q.set('hood', '1');
    }
    const s = q.toString();
    return `${window.location.origin}${window.location.pathname}${s ? `?${s}` : ''}`;
  }, [tab, tour, input, selected, view, bench, show]);

  const lab = useMemo<Lab>(() => ({
    tab, setTab, input, setInput, sim, toggleFault, flash, selected, select, view, setView, show, toggle, quality, setQuality,
    bench: selected ? bench : null, openBench, patchBench, closeBench, tour, step: tour === null ? null : TOUR[tour], goTour, roaming, tv, setTv, canTv, link,
  }), [tab, input, sim, toggleFault, flash, selected, select, view, setView, show, toggle, quality, bench, openBench, patchBench, closeBench, tour, goTour, roaming, tv, setTv, canTv, link]);
  return <Ctx value={lab}>{children}</Ctx>;
}
