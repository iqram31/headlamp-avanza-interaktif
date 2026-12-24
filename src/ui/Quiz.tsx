import { useState } from 'react';
import { QUIZ } from '../content/lessons';
import { Icon } from './icons';

export function Quiz() {
  const [answers, setAnswers] = useState<(number | null)[]>(() => QUIZ.map(() => null));
  const [checked, setChecked] = useState(false);
  const score = answers.filter((a, i) => a === QUIZ[i].answer).length;
  const done = answers.every((a) => a !== null);

  return (
    <main className="page">
      <div className="card quiz">
        <h2 className="card-title"><Icon name="kuis" /> Kuis Pemahaman</h2>
        <p className="muted">{QUIZ.length} soal pilihan ganda. Jawab semua, lalu periksa jawaban untuk melihat pembahasan.</p>
        {QUIZ.map((q, i) => (
          <fieldset key={i} className="q">
            <legend>
              {i + 1}. {q.q}
            </legend>
            {q.options.map((o, j) => {
              const isAns = j === q.answer;
              const picked = answers[i] === j;
              const cls = checked ? (isAns ? 'opt correct' : picked ? 'opt wrong' : 'opt') : picked ? 'opt picked' : 'opt';
              return (
                <label key={j} className={cls}>
                  <input
                    type="radio"
                    name={`q${i}`}
                    checked={picked}
                    disabled={checked}
                    onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}
                  />
                  {String.fromCharCode(65 + j)}. {o}
                </label>
              );
            })}
            {checked && <div className="note"><Icon name="bulb" /> <span>{q.explain}</span></div>}
          </fieldset>
        ))}
        {!checked ? (
          <button className="primary big" disabled={!done} onClick={() => setChecked(true)}>
            Periksa jawaban
          </button>
        ) : (
          <div className="quiz-result">
            <div className="big-score">
              {score}/{QUIZ.length}
            </div>
            <p>{score === QUIZ.length ? 'Semua benar.' : score >= QUIZ.length * 0.75 ? 'Hampir sempurna. Pelajari pembahasan soal yang salah.' : 'Ulangi materi dan simulasi, lalu coba lagi.'}</p>
            <button
              className="mini"
              onClick={() => {
                setAnswers(QUIZ.map(() => null));
                setChecked(false);
              }}
            >
              Ulangi kuis
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
