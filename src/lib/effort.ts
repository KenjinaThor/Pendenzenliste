// Belastung einer Aufgabe: 1 (sehr leicht, grün) bis 5 (extrem, tiefviolett).
export interface EffortLevel {
  value: number;
  label: string;
  bg: string;
  fg: string;
}

export const EFFORT: EffortLevel[] = [
  { value: 1, label: 'Sehr leicht', bg: '#4ade80', fg: '#0f172a' },
  { value: 2, label: 'Leicht', bg: '#facc15', fg: '#0f172a' },
  { value: 3, label: 'Mittel', bg: '#fb923c', fg: '#0f172a' },
  { value: 4, label: 'Anstrengend', bg: '#dc2626', fg: '#ffffff' },
  { value: 5, label: 'Extrem', bg: '#4c1d95', fg: '#ffffff' },
];

/** Gültige Belastung (1–5) oder null */
export function normalizeEffort(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5 ? v : null;
}

export const effortLevel = (v: unknown): EffortLevel | null =>
  EFFORT.find((e) => e.value === normalizeEffort(v)) ?? null;

/** Durchschnittliche Belastung, gewichtet nach Dauer (Minuten); Aufgaben ohne Angabe zählen nicht. */
export function averageEffort(
  items: { effort: number | null | undefined; minutes: number }[],
): number | null {
  let sum = 0;
  let weight = 0;
  for (const i of items) {
    const e = normalizeEffort(i.effort);
    if (e === null || i.minutes <= 0) continue;
    sum += e * i.minutes;
    weight += i.minutes;
  }
  return weight ? sum / weight : null;
}
