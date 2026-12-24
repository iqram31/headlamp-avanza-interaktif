/** Alur Lab Diagnosis: kasus tersembunyi, catatan ukur, jawaban, dan skor. Dipakai tampilan laptop maupun TV. */
import { useCallback, useMemo, useState } from 'react';
import { SCENARIOS } from '../content/lessons';
import type { Scenario } from '../content/lessons';
import { simulate } from '../sim/engine';
import type { ComponentId, FaultId, SimInput } from '../sim/types';

export interface LogRow { tp: string; value: number; sw: string }

const pickRandom = (exclude?: FaultId): Scenario => {
  const pool = SCENARIOS.filter((s) => s.fault !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
};

export function useDiagnosis() {
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [input, setInput] = useState<SimInput>({ lightSwitch: 'OFF', dimmer: 'LO', fog: false, batteryVoltage: 12.6, faults: [] });
  const [log, setLog] = useState<LogRow[]>([]);
  const [answer, setAnswer] = useState<FaultId | ''>('');
  const [result, setResult] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<ComponentId | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  // Penanda kerusakan disembunyikan selama diagnosis.
  const sim = useMemo(() => { const s = simulate(input); return result === null ? { ...s, faultyComponents: [] } : s; }, [input, result]);

  const start = useCallback((s: Scenario) => {
    setScenario(s);
    setInput({ lightSwitch: 'OFF', dimmer: 'LO', fog: false, batteryVoltage: s.batteryVoltage ?? 12.6, faults: [s.fault] });
    setLog([]); setAnswer(''); setResult(null); setSelected(null);
  }, []);
  const startRandom = useCallback(() => start(pickRandom(scenario?.fault)), [start, scenario]);
  const submit = () => {
    if (!scenario || !answer) return;
    const ok = answer === scenario.fault;
    setResult(ok);
    setScore((p) => ({ correct: p.correct + (ok ? 1 : 0), total: p.total + 1 }));
  };
  const record = (tp: string, value: number) => setLog((l) => [...l, { tp, value, sw: `${input.lightSwitch}/${input.dimmer}` }]);
  const leave = () => setScenario(null);
  const keyHit = scenario ? scenario.keyTestPoints.filter((k) => log.some((l) => l.tp === k)).length : 0;
  return { scenario, input, setInput, sim, log, record, answer, setAnswer, result, submit, selected, setSelected, score, start, startRandom, leave, keyHit };
}
