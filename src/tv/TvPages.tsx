/** Layar TV selain simulasi: diagram, lab, materi, kuis, dan tentang. Satu tugas per layar, tulisan besar. */
import { useMemo, useRef, useState } from 'react';
import { COMPONENTS } from '../content/components';
import { LESSONS, QUIZ, SCENARIOS } from '../content/lessons';
import { useFlash, useLab } from '../lab';
import { describe, num } from '../sim/describe';
import { FAULTS, TEST_POINTS, measure } from '../sim/engine';
import type { FaultId } from '../sim/types';
import { AboutBody } from '../ui/About';
import { Block } from '../ui/Lessons';
import { Schematic } from '../ui/Schematic';
import { lampText } from '../ui/StatusBar';
import { Icon } from '../ui/icons';
import { useDiagnosis } from '../ui/useDiagnosis';
import { useBack, useFocusHome } from './nav';
import { Meter, Reader, SwitchPad } from './pieces';

export function TvDiagram() {
  const { sim, input, setInput, flash, selected, select, openBench } = useLab();
  const ref = useRef<HTMLElement>(null);
  useFocusHome(ref, 'diagram');
  useBack(() => { if (!selected) return false; select(null); });
  const story = useMemo(() => describe(sim), [sim]);
  return (
    <main className="tv-page tv-split" >
      <Schematic sim={sim} selected={selected} onSelect={select} />
      <aside className="tv-side" ref={ref}>
        <SwitchPad input={input} setInput={setInput} flash={flash} />
        <div className="tv-box">
          {selected ? (
            <>
              <h2>{COMPONENTS[selected].name}</h2>
              <p>{COMPONENTS[selected].short}</p>
              <button type="button" className="tv-btn main" onClick={() => openBench(selected)}><Icon name="explode" /> Bongkar di 3D</button>
            </>
          ) : <><h2>{story.title}</h2><p>{story.text}</p></>}
        </div>
      </aside>
    </main>
  );
}

type Step = 'operasi' | 'ukur' | 'jawab';
const STEPS: { id: Step; label: string }[] = [{ id: 'operasi', label: '1. Coba' }, { id: 'ukur', label: '2. Ukur' }, { id: 'jawab', label: '3. Jawab' }];
const pointName = (id: string) => TEST_POINTS.find((t) => t.id === id)?.label ?? id;

export function TvLab() {
  const d = useDiagnosis(), flash = useFlash(d.setInput);
  const [step, setStep] = useState<Step>('operasi'), [tp, setTp] = useState(TEST_POINTS[0].id);
  const ref = useRef<HTMLElement>(null);
  useFocusHome(ref, `${d.scenario?.fault ?? 'daftar'}-${step}-${d.result}`);
  useBack(() => {
    if (!d.scenario) return false;
    if (step !== 'operasi') setStep('operasi'); else d.leave();
  });
  const begin = (f: () => void) => { setStep('operasi'); setTp(TEST_POINTS[0].id); f(); };

  if (!d.scenario) return (
    <main className="tv-page tv-cases" ref={ref}>
      <header>
        <div><h1>Lab Diagnosis</h1><p>Baca keluhan, coba sakelarnya, ukur dengan multimeter, lalu tentukan kerusakannya.</p></div>
        <button type="button" className="tv-btn main" data-start onClick={() => begin(d.startRandom)}><Icon name="dice" /> Kasus acak</button>
      </header>
      <div className="tv-grid" data-scroll data-group>
        {SCENARIOS.map((s, i) => <button key={s.fault} type="button" onClick={() => begin(() => d.start(s))}><b>Kasus {i + 1}</b><span>{s.complaint}</span></button>)}
      </div>
      {d.score.total > 0 && <p className="tv-tip">Skor sesi ini: {d.score.correct} dari {d.score.total}</p>}
    </main>
  );

  const s = d.scenario, at = TEST_POINTS.find((t) => t.id === tp)!, value = measure(d.sim, tp);
  const fault = (id: FaultId) => FAULTS.find((f) => f.id === id)?.label;
  return (
    <main className="tv-page tv-split">
      <div className="tv-case">
        <p className="tv-complaint"><Icon name="note" /><span><b>Keluhan:</b> {s.complaint}</span></p>
        <Schematic sim={d.sim} selected={d.selected} onSelect={d.setSelected} />
      </div>
      <aside className="tv-side" ref={ref}>
        <div className="tv-row three" data-group>
          {STEPS.map((x) => <button key={x.id} type="button" className="tv-btn small" aria-pressed={step === x.id} data-current={step === x.id} onClick={() => setStep(x.id)}>{x.label}</button>)}
        </div>
        {step === 'operasi' && (
          <>
            <SwitchPad input={d.input} setInput={d.setInput} flash={flash} />
            <ul className="tv-facts">
              <li><span>Headlamp kiri</span><b>{lampText(d.sim.lamps.lh)}</b></li>
              <li><span>Headlamp kanan</span><b>{lampText(d.sim.lamps.rh)}</b></li>
              <li><span>Relay HEAD</span><b>{d.sim.relayHeadOn ? 'Berbunyi, menutup' : 'Terbuka'}</b></li>
              <li><span>Indikator HI</span><b>{d.sim.highIndicator ? 'Menyala' : 'Mati'}</b></li>
            </ul>
          </>
        )}
        {step === 'ukur' && (
          <>
            <Meter value={value} label={at.label} note={at.description} />
            <div className="tv-list" data-scroll data-group>
              {TEST_POINTS.map((t) => <button key={t.id} type="button" aria-pressed={t.id === tp} data-current={t.id === tp} onClick={() => { setTp(t.id); d.setSelected(t.componentId); }}><span>{t.label}</span></button>)}
            </div>
            <button type="button" className="tv-btn main" onClick={() => d.record(tp, value)}><Icon name="note" /> Catat ({d.log.length})</button>
          </>
        )}
        {step === 'jawab' && (d.result === null ? (
          <>
            {d.log.length > 0 && <Reader className="tv-log">{d.log.map((r, i) => <p key={i}>{pointName(r.tp)} <span>{r.sw}</span> <b>{num(r.value, 2)} V</b></p>)}</Reader>}
            <div className="tv-list tick" data-scroll data-group>
              {FAULTS.map((f) => <button key={f.id} type="button" aria-pressed={d.answer === f.id} data-current={d.answer === f.id} onClick={() => d.setAnswer(f.id)}><u>{d.answer === f.id && <Icon name="check" />}</u><span>{f.label}</span></button>)}
            </div>
            <button type="button" className="tv-btn main" disabled={!d.answer} onClick={d.submit}>Kirim jawaban</button>
          </>
        ) : (
          <>
            <Reader className={d.result ? 'tv-verdict ok' : 'tv-verdict'}>
              <h2>{d.result ? 'Tepat.' : 'Belum tepat.'}</h2>
              {!d.result && <p><b>Jawabannya: {fault(s.fault)}</b></p>}
              <p>{s.explanation}</p>
              <p>Titik uji kunci yang diukur: {d.keyHit} dari {s.keyTestPoints.length} ({s.keyTestPoints.map(pointName).join('; ')}).</p>
            </Reader>
            <div className="tv-row two" data-group>
              <button type="button" className="tv-btn main" data-start onClick={() => begin(d.startRandom)}>Kasus lain</button>
              <button type="button" className="tv-btn" onClick={d.leave}>Daftar kasus</button>
            </div>
          </>
        ))}
      </aside>
    </main>
  );
}

export function TvLessons() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLElement>(null), read = useRef<HTMLDivElement>(null);
  useFocusHome(ref, 'materi');
  const l = LESSONS[i];
  const go = (k: number) => { setI(k); read.current?.scrollTo(0, 0); };
  return (
    <main className="tv-page tv-lessons" ref={ref}>
      <nav className="tv-list" data-group data-scroll>
        {LESSONS.map((x, k) => <button key={x.id} type="button" aria-pressed={k === i} data-current={k === i} onClick={() => go(k)}><span>{x.title}</span></button>)}
      </nav>
      <div className="tv-read tv-article" data-scroll tabIndex={0} ref={read}>
        <h1>{l.title}</h1>
        <div className="goal"><Icon name="target" /> <span><b>Tujuan:</b> {l.goal}</span></div>
        {l.blocks.map((b, k) => <Block key={k} b={b} />)}
      </div>
    </main>
  );
}

export function TvQuiz() {
  const [at, setAt] = useState(0), [picks, setPicks] = useState<(number | null)[]>(() => QUIZ.map(() => null));
  const ref = useRef<HTMLElement>(null);
  const done = at >= QUIZ.length, q = QUIZ[Math.min(at, QUIZ.length - 1)], pick = done ? null : picks[at];
  const score = picks.filter((p, k) => p === QUIZ[k].answer).length;
  useFocusHome(ref, `${at}-${pick !== null}`);
  if (done) return (
    <main className="tv-page tv-quiz end" ref={ref}>
      <b className="tv-score">{score} dari {QUIZ.length}</b>
      <p>{score === QUIZ.length ? 'Semua benar.' : score >= QUIZ.length * 0.75 ? 'Hampir sempurna. Bahas lagi soal yang meleset bersama-sama.' : 'Ulangi tur arus dan materi, lalu coba sekali lagi.'}</p>
      <button type="button" className="tv-btn main" onClick={() => { setPicks(QUIZ.map(() => null)); setAt(0); }}>Ulangi kuis</button>
    </main>
  );
  return (
    <main className="tv-page tv-quiz" ref={ref}>
      <p className="tv-tip">Soal {at + 1} dari {QUIZ.length}, benar {score}</p>
      <h1>{q.q}</h1>
      <div className="tv-opts" data-group>
        {q.options.map((o, k) => (
          <button key={o} type="button" disabled={pick !== null} data-mark={pick === null ? undefined : k === q.answer ? 'benar' : k === pick ? 'salah' : undefined} onClick={() => setPicks((p) => p.map((x, n) => (n === at ? k : x)))}>
            <b>{String.fromCharCode(65 + k)}</b><span>{o}</span>
          </button>
        ))}
      </div>
      <div className="tv-explain" data-shown={pick !== null}>
        {pick !== null && <><p><b>{pick === q.answer ? 'Benar.' : 'Belum tepat.'}</b> {q.explain}</p><button type="button" className="tv-btn main" data-start onClick={() => setAt(at + 1)}>{at + 1 === QUIZ.length ? 'Lihat skor' : 'Soal berikutnya'} <Icon name="next" /></button></>}
      </div>
    </main>
  );
}

export function TvAbout() {
  const ref = useRef<HTMLElement>(null);
  useFocusHome(ref, 'tentang');
  return <main className="tv-page tv-lessons solo" ref={ref}><Reader className="tv-article"><AboutBody /></Reader></main>;
}
