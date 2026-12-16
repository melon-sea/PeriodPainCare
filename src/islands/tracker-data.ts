// Shared by the tracker and the doctor checklist.
export interface Entry {
  id: string;
  date: string; // YYYY-MM-DD, local time
  pain: number; // 0-10
  bleeding: "none" | "spotting" | "light" | "medium" | "heavy";
  where: string[];
  symptoms: string[];
  tried: string[];
  helped: "yes" | "some" | "no" | "";
  note: string;
}

export const STORAGE_KEY = "ppc:tracker:v1";

/** Local calendar date. toISOString() would give the UTC day, which is wrong in the evening in the US. */
export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function summarize(entries: Entry[]) {
  if (entries.length === 0) return null;
  const pains = entries.map((e) => e.pain);
  const count = (key: "where" | "symptoms" | "tried") => {
    const m = new Map<string, number>();
    entries.forEach((e) => e[key].forEach((v) => m.set(v, (m.get(v) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const helpedBy = new Map<string, { yes: number; total: number }>();
  entries.forEach((e) => {
    if (!e.helped) return;
    e.tried.forEach((name) => {
      const s = helpedBy.get(name) ?? { yes: 0, total: 0 };
      s.total += 1;
      if (e.helped !== "no") s.yes += 1;
      helpedBy.set(name, s);
    });
  });
  const dates = entries.map((e) => e.date).sort();
  return {
    days: entries.length,
    from: dates[0],
    to: dates[dates.length - 1],
    avg: Math.round((pains.reduce((a, b) => a + b, 0) / pains.length) * 10) / 10,
    max: Math.max(...pains),
    severeDays: pains.filter((p) => p >= 7).length,
    where: count("where"),
    symptoms: count("symptoms"),
    helpedBy: [...helpedBy.entries()].sort((a, b) => b[1].yes / b[1].total - a[1].yes / a[1].total),
  };
}
