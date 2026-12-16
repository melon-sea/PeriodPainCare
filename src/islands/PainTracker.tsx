import { useEffect, useMemo, useState, type FormEvent } from "react";
import { downloadText, loadLocal, removeLocal, saveLocal } from "./storage";
import { STORAGE_KEY, summarize, today, type Entry } from "./tracker-data";

const WHERE = ["Lower belly", "Lower back", "Thighs", "Hips", "One side only"];
const SYMPTOMS = ["Nausea", "Diarrhea", "Headache", "Tiredness", "Dizziness", "Bloating"];
const TRIED = ["Heat", "Ibuprofen / naproxen", "Acetaminophen", "Exercise / walk", "Rest", "Bath / shower", "Other"];

const blank = (): Entry => ({ id: "", date: today(), pain: 4, bleeding: "medium", where: [], symptoms: [], tried: [], helped: "", note: "" });

function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export default function PainTracker() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState<Entry>(blank());
  const [ready, setReady] = useState(false);
  const [storageOk, setStorageOk] = useState(true);

  useEffect(() => {
    setEntries(loadLocal<Entry[]>(STORAGE_KEY, []));
    setReady(true);
  }, []);

  function persist(next: Entry[]) {
    setEntries(next);
    setStorageOk(saveLocal(STORAGE_KEY, next));
  }

  function add(e: FormEvent) {
    e.preventDefault();
    const entry = { ...draft, id: draft.id || `${Date.now()}` };
    const rest = entries.filter((x) => x.id !== entry.id);
    persist([...rest, entry].sort((a, b) => b.date.localeCompare(a.date)));
    setDraft(blank());
  }

  function exportCsv() {
    const head = ["date", "pain_0_10", "bleeding", "where", "symptoms", "tried", "helped", "note"];
    // A leading =, +, -, @ would run as a formula in a spreadsheet, so prefix those cells.
    const esc = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const rows = entries.map((e) => [e.date, String(e.pain), e.bleeding, e.where.join("; "), e.symptoms.join("; "), e.tried.join("; "), e.helped, e.note].map(esc).join(","));
    downloadText(`period-pain-log-${today()}.csv`, [head.join(","), ...rows].join("\n"));
  }

  function clearAll() {
    if (!window.confirm("Delete every entry from this browser? This can't be undone.")) return;
    removeLocal(STORAGE_KEY);
    setEntries([]);
  }

  const s = useMemo(() => summarize(entries), [entries]);

  return (
    <div className="tracker">
      <form className="tool-card" onSubmit={add}>
        <h2 className="tool-h">{draft.id ? "Edit entry" : "Log a day"}</h2>
        <div className="row-2">
          <div className="field">
            <label htmlFor="t-date">Date</label>
            <input id="t-date" className="input" type="date" value={draft.date} max={today()} onChange={(e) => setDraft({ ...draft, date: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="t-bleed">Bleeding</label>
            <select id="t-bleed" className="input" value={draft.bleeding} onChange={(e) => setDraft({ ...draft, bleeding: e.target.value as Entry["bleeding"] })}>
              {["none", "spotting", "light", "medium", "heavy"].map((b) => <option key={b} value={b}>{b[0].toUpperCase() + b.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="t-pain">Worst pain today: <strong>{draft.pain}/10</strong></label>
          <input id="t-pain" type="range" min={0} max={10} value={draft.pain} onChange={(e) => setDraft({ ...draft, pain: Number(e.target.value) })} />
        </div>
        <Chips legend="Where did it hurt?" options={WHERE} value={draft.where} onChange={(v) => setDraft({ ...draft, where: toggle(draft.where, v) })} />
        <Chips legend="Other symptoms" options={SYMPTOMS} value={draft.symptoms} onChange={(v) => setDraft({ ...draft, symptoms: toggle(draft.symptoms, v) })} />
        <Chips legend="What did you try?" options={TRIED} value={draft.tried} onChange={(v) => setDraft({ ...draft, tried: toggle(draft.tried, v) })} />
        {draft.tried.length > 0 && (
          <fieldset className="field">
            <legend>Did it help?</legend>
            <div className="choices">
              {([["yes", "Yes"], ["some", "A little"], ["no", "No"]] as const).map(([v, l]) => (
                <label key={v} className={draft.helped === v ? "choice on" : "choice"}>
                  <input type="radio" name="helped" checked={draft.helped === v} onChange={() => setDraft({ ...draft, helped: v })} />{l}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="field">
          <label htmlFor="t-note">Note <span className="muted small">(optional)</span></label>
          <input id="t-note" className="input" maxLength={200} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
        </div>
        <div className="tool-actions">
          <button className="btn btn-primary" type="submit">{draft.id ? "Save changes" : "Add entry"}</button>
          {draft.id && <button className="btn btn-ghost" type="button" onClick={() => setDraft(blank())}>Cancel</button>}
        </div>
        {!storageOk && <p className="small warn">Your browser blocked storage, so entries will disappear when you close this page. Export a CSV to keep them.</p>}
      </form>

      {ready && s && (
        <section className="tool-card summary" aria-labelledby="sum-h">
          <h2 id="sum-h" className="tool-h">Your summary</h2>
          <dl className="stats">
            <div><dt>Days logged</dt><dd>{s.days}</dd></div>
            <div><dt>Average pain</dt><dd>{s.avg}<span>/10</span></dd></div>
            <div><dt>Worst pain</dt><dd>{s.max}<span>/10</span></dd></div>
            <div><dt>Days at 7+</dt><dd>{s.severeDays}</dd></div>
          </dl>
          {s.helpedBy.length > 0 && (
            <>
              <h3 className="tool-h3">What helped</h3>
              <ul className="bars">
                {s.helpedBy.map(([name, v]) => (
                  <li key={name}>
                    <span className="bar-label">{name}</span>
                    <span className="meter"><span style={{ width: `${(v.yes / v.total) * 100}%` }} /></span>
                    <span className="bar-n small muted">{v.yes} of {v.total}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="tool-actions">
            <a className="btn btn-primary" href="/tools/doctor-checklist/">Use in my visit checklist</a>
            <button className="btn btn-ghost" type="button" onClick={exportCsv}>Export CSV</button>
            <button className="btn btn-ghost danger" type="button" onClick={clearAll}>Delete all</button>
          </div>
        </section>
      )}

      {ready && entries.length > 0 && (
        <section className="tool-card" aria-labelledby="log-h">
          <h2 id="log-h" className="tool-h">Log</h2>
          <ul className="log">
            {entries.map((e) => (
              <li key={e.id}>
                <span className="log-date">{e.date}</span>
                <span className={`pain-dot p${Math.min(3, Math.floor(e.pain / 3))}`}>{e.pain}</span>
                <span className="log-text small">{[e.where.join(", "), e.tried.length ? `tried ${e.tried.join(", ")}` : ""].filter(Boolean).join(" · ") || "No details"}</span>
                <button type="button" className="link-btn small" onClick={() => setDraft(e)}>Edit</button>
                <button type="button" className="link-btn small" onClick={() => persist(entries.filter((x) => x.id !== e.id))}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Chips({ legend, options, value, onChange }: { legend: string; options: string[]; value: string[]; onChange: (v: string) => void }) {
  return (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="choices">
        {options.map((o) => (
          <label key={o} className={value.includes(o) ? "choice on" : "choice"}>
            <input type="checkbox" checked={value.includes(o)} onChange={() => onChange(o)} />{o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
