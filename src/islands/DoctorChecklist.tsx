import { useEffect, useState } from "react";
import { loadLocal, removeLocal, saveLocal } from "./storage";
import { STORAGE_KEY, summarize, type Entry } from "./tracker-data";

const KEY = "ppc:checklist:v1";

const QUESTIONS = [
  "Could something be causing this pain, such as endometriosis, fibroids or adenomyosis?",
  "Do I need a pelvic exam or an ultrasound?",
  "Which pain relief should I take, how much, and when should I start it?",
  "Are hormonal options right for me? What are the side effects?",
  "What should I track before the next visit?",
  "Which symptoms mean I should come back sooner?",
];

interface Fields {
  started: string;
  days: string;
  impact: string;
  tried: string;
  meds: string;
  history: string;
  questions: string[];
}

interface ScaleResult { savedAt: string; score: number; signs: string[] }

const EMPTY: Fields = { started: "", days: "", impact: "", tried: "", meds: "", history: "", questions: QUESTIONS.slice(0, 3) };

const INPUTS: { key: keyof Omit<Fields, "questions">; label: string; placeholder: string }[] = [
  { key: "started", label: "When did the painful periods start?", placeholder: "e.g. since age 14, or worse for 6 months" },
  { key: "days", label: "How many days does the pain last?", placeholder: "e.g. 2 days before bleeding, 3 days after" },
  { key: "impact", label: "What does the pain stop you doing?", placeholder: "e.g. missed 1 day of work each month" },
  { key: "tried", label: "What have you tried, and did it help?", placeholder: "e.g. heat helps a little" },
  { key: "meds", label: "Medicines and supplements you take now", placeholder: "Include doses if you know them" },
  { key: "history", label: "Anything else to mention", placeholder: "Allergies, IUD, pregnancy plans, family history" },
];

export default function DoctorChecklist() {
  const [f, setF] = useState<Fields>(EMPTY);
  const [log, setLog] = useState<ReturnType<typeof summarize>>(null);
  const [scale, setScale] = useState<ScaleResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setF(loadLocal<Fields>(KEY, EMPTY));
    setLog(summarize(loadLocal<Entry[]>(STORAGE_KEY, [])));
    setScale(loadLocal<ScaleResult | null>("ppc:cramp-scale", null));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveLocal(KEY, f);
  }, [f, ready]);

  const toggle = (q: string) =>
    setF((s) => ({ ...s, questions: s.questions.includes(q) ? s.questions.filter((x) => x !== q) : [...s.questions, q] }));

  const list = (pairs: [string, number][]) => pairs.slice(0, 4).map(([n, c]) => `${n} (${c})`).join(", ");
  const filled = INPUTS.filter((i) => f[i.key].trim());

  return (
    <div className="checklist">
      <form className="tool-card no-print" onSubmit={(e) => e.preventDefault()}>
        <h2 className="tool-h">Your details</h2>
        {INPUTS.map((i) => (
          <div className="field" key={i.key}>
            <label htmlFor={`c-${i.key}`}>{i.label}</label>
            <textarea id={`c-${i.key}`} className="input" rows={2} placeholder={i.placeholder} value={f[i.key]} onChange={(e) => setF({ ...f, [i.key]: e.target.value })} />
          </div>
        ))}
        <fieldset className="field">
          <legend>Questions to ask</legend>
          {QUESTIONS.map((q) => (
            <label key={q} className="check-row">
              <input type="checkbox" checked={f.questions.includes(q)} onChange={() => toggle(q)} />
              <span>{q}</span>
            </label>
          ))}
        </fieldset>
        <div className="tool-actions">
          <button className="btn btn-primary" type="button" onClick={() => window.print()}>Print or save as PDF</button>
          <button className="btn btn-ghost danger" type="button" onClick={() => { removeLocal(KEY); setF(EMPTY); }}>Clear form</button>
        </div>
      </form>

      <section className="tool-card sheet" aria-labelledby="sheet-h">
        <h2 id="sheet-h" className="tool-h">Period pain: notes for my appointment</h2>
        {!log && !scale && filled.length === 0 && <p className="muted small">Fill in the form and your one-page sheet appears here.</p>}
        {log && (
          <div>
            <h3 className="tool-h3">From my tracker ({log.from} to {log.to})</h3>
            <ul>
              <li>{log.days} days logged. Average worst pain {log.avg}/10, highest {log.max}/10, {log.severeDays} days at 7 or more.</li>
              {log.where.length > 0 && <li>Where: {list(log.where)}</li>}
              {log.symptoms.length > 0 && <li>Other symptoms: {list(log.symptoms)}</li>}
              {log.helpedBy.length > 0 && <li>Helped at least a little: {log.helpedBy.map(([n, v]) => `${n} ${v.yes}/${v.total}`).join(", ")}</li>}
            </ul>
          </div>
        )}
        {scale && (
          <div>
            <h3 className="tool-h3">From my severity check ({scale.savedAt.slice(0, 10)})</h3>
            <ul>
              <li>Pain at its worst: {scale.score}/10</li>
              {scale.signs.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        )}
        {filled.length > 0 && (
          <dl className="sheet-dl">
            {filled.map((i) => (
              <div key={i.key}><dt>{i.label}</dt><dd>{f[i.key]}</dd></div>
            ))}
          </dl>
        )}
        {f.questions.length > 0 && (
          <div>
            <h3 className="tool-h3">My questions</h3>
            <ol>{f.questions.map((q) => <li key={q}>{q}</li>)}</ol>
          </div>
        )}
      </section>
    </div>
  );
}
