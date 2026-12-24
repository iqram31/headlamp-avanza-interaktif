import { useState } from 'react';
import { LESSONS, type LessonBlock } from '../content/lessons';
import { Icon } from './icons';

export function Lessons() {
  const [active, setActive] = useState(LESSONS[0].id);
  const lesson = LESSONS.find((l) => l.id === active)!;
  const idx = LESSONS.indexOf(lesson);

  return (
    <main className="layout-lessons">
      <nav className="card lesson-nav" aria-label="Daftar materi">
        <h2 className="card-title"><Icon name="materi" /> Materi</h2>
        {LESSONS.map((l) => (
          <button key={l.id} className={l.id === active ? 'lesson-link active' : 'lesson-link'} onClick={() => setActive(l.id)}>
            {l.title}
          </button>
        ))}
      </nav>
      <select className="lesson-select" value={active} onChange={(e) => setActive(e.target.value)} aria-label="Pilih bab materi">
        {LESSONS.map((l) => (
          <option key={l.id} value={l.id}>
            {l.title}
          </option>
        ))}
      </select>
      <article className="card lesson">
        <h2>{lesson.title}</h2>
        <div className="goal">
          <Icon name="target" /> <span><b>Tujuan pembelajaran:</b> {lesson.goal}</span>
        </div>
        {lesson.blocks.map((b, i) => (
          <Block key={i} b={b} />
        ))}
        <div className="lesson-pager">
          <button className="mini" disabled={idx === 0} onClick={() => setActive(LESSONS[idx - 1].id)}>
            <Icon name="prev" /> Sebelumnya
          </button>
          <button className="mini primary" disabled={idx === LESSONS.length - 1} onClick={() => setActive(LESSONS[idx + 1].id)}>
            Berikutnya <Icon name="next" />
          </button>
        </div>
      </article>
    </main>
  );
}

export function Block({ b }: { b: LessonBlock }) {
  switch (b.type) {
    case 'p':
      return <p>{b.text}</p>;
    case 'formula':
      return <div className="formula">{b.text}</div>;
    case 'note':
      return <div className="note"><Icon name="bulb" /> <span>{b.text}</span></div>;
    case 'warn':
      return <div className="alert"><Icon name="fault" /> <span>{b.text}</span></div>;
    case 'list':
      return (
        <ul>
          {b.items!.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <div className="table-scroll">
          <table className="spec">
            <thead>
              <tr>
                {b.rows![0].map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows!.slice(1).map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}
