import { useMemo, useState } from "react";
import { saveLocal } from "./storage";

/** Red-flag text comes from src/content/red-flags.json via the page, so there is one source of truth. */
export interface Flag { id: string; sign: string; urgency: "urgent" | "soon" }

type Answer = string | number | null;

interface Question {
  id: string;
  text: string;
  hint?: string;
  kind: "scale" | "choice";
  options?: { value: string; label: string }[];
  /** Which red flag a given answer triggers. */
  triggers?: (a: Answer) => string[];
}

const YES_NO = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
];

const QUESTIONS: Question[] = [
  {
    id: "now",
    text: "Right now, do you have a fever, sudden severe pain, or unusual or bad-smelling discharge?",
    kind: "choice",
    options: YES_NO,
    triggers: (a) => (a === "yes" ? ["fever-with-pelvic-pain", "sudden-severe-pain", "unusual-discharge"] : []),
  },
  {
    id: "score",
    text: "At its worst, how bad is your period pain?",
    hint: "0 is no pain, 10 is the worst pain you can imagine.",
    kind: "scale",
  },
  {
    id: "daily",
    text: "Does the pain stop you going to school or work, or doing everyday things?",
    kind: "choice",
    options: [
      { value: "never", label: "Rarely or never" },
      { value: "sometimes", label: "Some periods" },
      { value: "most", label: "Most periods" },
    ],
    triggers: (a) => (a === "most" ? ["stops-daily-life"] : []),
  },
  {
    id: "relief",
    text: "Do over-the-counter painkillers and self-care (like heat) help?",
    kind: "choice",
    options: [
      { value: "yes", label: "Yes, mostly" },
      { value: "partly", label: "A little" },
      { value: "no", label: "No" },
      { value: "no3", label: "No, even after 3 months of trying" },
      { value: "untried", label: "I haven't tried them" },
    ],
    triggers: (a) => (a === "no3" ? ["no-relief-3-months"] : []),
  },
  {
    id: "days",
    text: "How many days do your cramps usually last?",
    kind: "choice",
    options: [
      { value: "1-2", label: "1 to 2 days" },
      { value: "3", label: "About 3 days" },
      { value: "4+", label: "More than 3 days" },
    ],
    triggers: (a) => (a === "4+" ? ["lasts-over-3-days"] : []),
  },
  {
    id: "change",
    text: "Have your cramps suddenly got worse, or your periods become heavier or irregular?",
    kind: "choice",
    options: YES_NO,
    triggers: (a) => (a === "yes" ? ["suddenly-worse"] : []),
  },
  {
    id: "outside",
    text: "Do you have pain when you're not on your period, or pain that continues after your period ends?",
    kind: "choice",
    options: YES_NO,
    triggers: (a) => (a === "yes" ? ["pain-outside-period"] : []),
  },
  {
    id: "other",
    text: "Do you have pain during sex, or when you pee or poo?",
    kind: "choice",
    options: YES_NO,
    triggers: (a) => (a === "yes" ? ["pain-sex-toilet"] : []),
  },
  {
    id: "new",
    text: "Are you over 25 and having severe cramps for the first time?",
    kind: "choice",
    options: YES_NO,
    triggers: (a) => (a === "yes" ? ["new-severe-after-25"] : []),
  },
];

export default function CrampScale({ flags, reliefHref }: { flags: Flag[]; reliefHref: string }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({ score: 5 });
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);

  const answered = QUESTIONS.every((q) => answers[q.id] !== undefined && answers[q.id] !== null);

  const result = useMemo(() => {
    const ids = new Set<string>();
    for (const q of QUESTIONS) q.triggers?.(answers[q.id] ?? null).forEach((id) => ids.add(id));
    const noRelief = answers.relief === "no" || answers.relief === "no3";
    if (noRelief && (Number(answers.score) >= 7 || answers.change === "yes")) ids.add("worse-than-usual-painkillers-fail");
    const hit = flags.filter((f) => ids.has(f.id));
    return {
      urgent: hit.filter((f) => f.urgency === "urgent"),
      soon: hit.filter((f) => f.urgency === "soon"),
      score: Number(answers.score ?? 0),
    };
  }, [answers, flags]);

  const typical = result.urgent.length === 0 && result.soon.length === 0;
  const set = (id: string, v: Answer) => setAnswers((s) => ({ ...s, [id]: v }));

  function saveForVisit() {
    const ok = saveLocal("ppc:cramp-scale", {
      savedAt: new Date().toISOString(),
      score: result.score,
      signs: [...result.urgent, ...result.soon].map((f) => f.sign),
      answers: QUESTIONS.map((q) => ({
        q: q.text,
        a: q.kind === "scale" ? `${answers[q.id]}/10` : q.options?.find((o) => o.value === answers[q.id])?.label ?? "",
      })),
    });
    setSaved(ok);
  }

  if (done) {
    return (
      <div className="tool-card" aria-live="polite">
        {result.urgent.length > 0 && (
          <div className="result result-urgent">
            <h2>Get medical help today</h2>
            <p>At least one of these may apply to you, and it should be checked the same day:</p>
            <ul>{result.urgent.map((f) => <li key={f.id}>{f.sign}</li>)}</ul>
            <p><strong>If pain is severe or you feel faint, call 911 or go to an emergency room.</strong> Otherwise, contact your doctor, an urgent care clinic or a nurse line today.</p>
          </div>
        )}
        {result.urgent.length === 0 && result.soon.length > 0 && (
          <div className="result result-soon">
            <h2>Worth talking to a clinician</h2>
            <p>Your answers include signs that are a good reason to book an appointment. This isn't a diagnosis, and many causes are treatable.</p>
            <ul>{result.soon.map((f) => <li key={f.id}>{f.sign}</li>)}</ul>
          </div>
        )}
        {typical && (
          <div className="result result-typical">
            <h2>Your answers look like common period pain</h2>
            <p>
              None of your answers match the warning signs we check for. That doesn't make the pain any less real.
              {result.score >= 7 && " A score of 7 or more is a lot to live with each month, so it's still worth asking a clinician about treatment options."}
            </p>
          </div>
        )}
        <p className="small muted">This check is not a diagnosis. It compares your answers with warning signs listed by MedlinePlus, the NHS and Cleveland Clinic.</p>
        <div className="tool-actions">
          <button className="btn btn-primary" type="button" onClick={saveForVisit}>Save for my doctor visit</button>
          <a className="btn btn-ghost" href={typical ? reliefHref : "/tools/doctor-checklist/"}>
            {typical ? "Ways to ease cramps" : "Prepare for the appointment"}
          </a>
          <button className="btn btn-ghost" type="button" onClick={() => { setDone(false); setSaved(false); }}>Change answers</button>
        </div>
        {saved && <p className="small saved">Saved in this browser only. The Doctor Visit Checklist will include it.</p>}
      </div>
    );
  }

  return (
    <form className="tool-card" onSubmit={(e) => { e.preventDefault(); if (answered) setDone(true); }}>
      <ol className="questions">
        {QUESTIONS.map((q, i) => (
          <li key={q.id}>
            <fieldset>
              <legend><span className="qnum">{i + 1}</span>{q.text}</legend>
              {q.hint && <p className="small muted hint">{q.hint}</p>}
              {q.kind === "scale" ? (
                <div className="scale">
                  <input
                    type="range" min={0} max={10} step={1}
                    value={Number(answers[q.id] ?? 5)}
                    onChange={(e) => set(q.id, Number(e.target.value))}
                    aria-label="Pain score from 0 to 10"
                  />
                  <output className="scale-value">{String(answers[q.id] ?? 5)}<span>/10</span></output>
                </div>
              ) : (
                <div className="choices">
                  {q.options!.map((o) => (
                    <label key={o.value} className={answers[q.id] === o.value ? "choice on" : "choice"}>
                      <input type="radio" name={q.id} value={o.value} checked={answers[q.id] === o.value} onChange={() => set(q.id, o.value)} />
                      {o.label}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="tool-actions">
        <button className="btn btn-primary" type="submit" disabled={!answered}>See my result</button>
        {!answered && <span className="small muted">Answer every question to see your result.</span>}
      </div>
    </form>
  );
}
