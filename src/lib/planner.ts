// Wochenplaner: Rechnen mit Zeitblöcken, mehrteiligen Standardaufgaben und Produktivzeit (alles lokale Zeit,
// Woche ab Montag, 24-Stunden-Zeit – wie in der Schweiz üblich).
import { addDays, startOfDay, toDateInput } from './dates';
import type { PlanSpec, PlanStep, Task } from './types';

export const DEFAULT_MINUTES = 30;
const DAY = 24 * 60;

// ---------------------------------------------------------------- Zeitangaben
export const pad2 = (n: number) => String(n).padStart(2, '0');

/** «09:30» → 570 (Minuten seit Mitternacht), sonst null */
export function timeToMin(t: string | null | undefined): number | null {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec((t ?? '').trim());
  return m ? +m[1] * 60 + +m[2] : null;
}
export const minToTime = (min: number) => `${pad2(Math.floor(min / 60) % 24)}:${pad2(min % 60)}`;

/** 150 → «2 h 30 min», 45 → «45 min», 60 → «1 h» */
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Datum (YYYY-MM-DD) und Zeit (HH:MM) → lokales Date */
export function atTime(day: string, time: string): Date {
  const [y, mo, d] = day.split('-').map(Number);
  const min = timeToMin(time) ?? 0;
  return new Date(y, mo - 1, d, Math.floor(min / 60), min % 60);
}

/** ISO-8601-Kalenderwoche (wie auf Schweizer Kalendern: «KW 52») */
export function isoWeek(d: Date): { week: number; year: number } {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum); // Donnerstag der Woche
  const year = t.getUTCFullYear();
  const week = Math.ceil(((t.getTime() - Date.UTC(year, 0, 1)) / 864e5 + 1) / 7);
  return { week, year };
}

// ---------------------------------------------------------------- Standardaufgaben
export function normalizePlan(raw: unknown): PlanSpec | undefined {
  const r = raw as Partial<PlanSpec> | null | undefined;
  if (!r || !Array.isArray(r.steps)) return undefined;
  const steps: PlanStep[] = r.steps
    .map((s) => s as Partial<PlanStep>)
    .filter((s) => typeof s.minutes === 'number' && s.minutes > 0)
    .map((s) => ({
      label: typeof s.label === 'string' ? s.label.trim() : '',
      minutes: Math.min(Math.round(s.minutes!), 24 * 60),
      kind: s.kind === 'wait' ? ('wait' as const) : ('work' as const),
    }));
  if (!steps.some((s) => s.kind === 'work')) return undefined;
  const fixed = timeToMin(typeof r.fixed_time === 'string' ? r.fixed_time : null);
  return { steps, fixed_time: fixed === null ? null : minToTime(fixed) };
}

/** Plan einer Vorlage: gespeicherte Schritte, sonst ein Aufwand-Schritt mit der Dauer der Vorlage (oder 30 min). */
export function planOf(payload: { duration_min: number | null; plan?: unknown }): PlanSpec {
  return (
    normalizePlan(payload.plan) ?? {
      steps: [{ label: '', minutes: payload.duration_min ?? DEFAULT_MINUTES, kind: 'work' }],
      fixed_time: null,
    }
  );
}

export const workMinutes = (steps: PlanStep[]) =>
  steps.filter((s) => s.kind === 'work').reduce((a, s) => a + s.minutes, 0);
export const waitMinutes = (steps: PlanStep[]) =>
  steps.filter((s) => s.kind === 'wait').reduce((a, s) => a + s.minutes, 0);

export interface Segment {
  step: PlanStep;
  start: Date;
  end: Date;
}

/** Legt die Schritte ab «start» hintereinander: Wartezeit verbraucht Zeit, aber keinen Aufwand. */
export function planSegments(steps: PlanStep[], start: Date): Segment[] {
  const out: Segment[] = [];
  let cursor = start.getTime();
  for (const step of steps) {
    const end = cursor + step.minutes * 60_000;
    out.push({ step, start: new Date(cursor), end: new Date(end) });
    cursor = end;
  }
  return out;
}

/** Titel der Pendenz für einen Schritt: bei mehreren Schritten «Wäsche waschen: Wäsche aufhängen» */
export function stepTitle(name: string, step: PlanStep, multi: boolean): string {
  return multi && step.label ? `${name}: ${step.label}` : name;
}

// ---------------------------------------------------------------- Produktivzeit
export const DAY_KEYS = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_LABEL: Record<DayKey, string> = {
  mo: 'Montag',
  di: 'Dienstag',
  mi: 'Mittwoch',
  do: 'Donnerstag',
  fr: 'Freitag',
  sa: 'Samstag',
  so: 'Sonntag',
};
export type WorkHours = Partial<Record<DayKey, { from: string; to: string }>>;

/** Wochentag-Schlüssel eines Datums (Montag = «mo») */
export const dayKeyOf = (d: Date): DayKey => DAY_KEYS[(d.getDay() + 6) % 7];

export function normalizeWorkHours(raw: unknown): WorkHours {
  const out: WorkHours = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of DAY_KEYS) {
    const v = (raw as Record<string, { from?: unknown; to?: unknown } | null>)[k];
    const from = timeToMin(typeof v?.from === 'string' ? v.from : null);
    const to = timeToMin(typeof v?.to === 'string' ? v.to : null);
    if (from !== null && to !== null && to > from)
      out[k] = { from: minToTime(from), to: minToTime(to) };
  }
  return out;
}

// ---------------------------------------------------------------- Blöcke im Raster
export interface Block {
  task: Task;
  /** Minuten seit Mitternacht des angezeigten Tages */
  start: number;
  end: number;
}

export const durationOf = (t: Pick<Task, 'duration_min'>) => t.duration_min ?? DEFAULT_MINUTES;

/** Eingeplante Pendenzen (mit Uhrzeit) eines Tages. Papierkorb ist schon aussortiert. */
export function blocksForDay(tasks: Task[], day: Date): Block[] {
  const key = toDateInput(day);
  return tasks
    .filter(
      (t) => t.due_at && !t.due_all_day && !t.deleted_at && toDateInput(new Date(t.due_at)) === key,
    )
    .map((t) => {
      const d = new Date(t.due_at!);
      const start = d.getHours() * 60 + d.getMinutes();
      return { task: t, start, end: Math.min(DAY, start + durationOf(t)) };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Nebeneinander anordnen, wenn sich Blöcke überlappen: Spalte und Spaltenzahl je Block. */
export function layoutBlocks(blocks: Block[]): Map<string, { col: number; cols: number }> {
  const result = new Map<string, { col: number; cols: number }>();
  let group: Block[] = [];
  let groupEnd = -1;
  const flush = () => {
    const columnsEnd: number[] = [];
    const placed: { b: Block; col: number }[] = [];
    for (const b of group) {
      let col = columnsEnd.findIndex((e) => e <= b.start);
      if (col === -1) col = columnsEnd.length;
      columnsEnd[col] = b.end;
      placed.push({ b, col });
    }
    for (const { b, col } of placed) result.set(b.task.id, { col, cols: columnsEnd.length });
    group = [];
  };
  for (const b of blocks) {
    if (group.length && b.start >= groupEnd) flush();
    group.push(b);
    groupEnd = Math.max(groupEnd, b.end);
    if (group.length === 1) groupEnd = b.end;
  }
  if (group.length) flush();
  return result;
}

export interface Ghost {
  group: string;
  title: string;
  from: Date;
  to: Date;
}

/** Wartezeiten mehrteiliger Aufgaben: die Lücke zwischen dem Ende eines Teils und dem Beginn des nächsten. */
export function waitGhosts(tasks: Task[]): Ghost[] {
  const groups = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!t.plan_group || !t.due_at || t.due_all_day || t.deleted_at) continue;
    groups.set(t.plan_group, [...(groups.get(t.plan_group) ?? []), t]);
  }
  const out: Ghost[] = [];
  for (const [group, parts] of groups) {
    parts.sort((a, b) => a.due_at!.localeCompare(b.due_at!));
    for (let i = 0; i + 1 < parts.length; i++) {
      const from = new Date(new Date(parts[i].due_at!).getTime() + durationOf(parts[i]) * 60_000);
      const to = new Date(parts[i + 1].due_at!);
      if (to.getTime() > from.getTime())
        out.push({ group, title: parts[i].title.split(': ')[0], from, to });
    }
  }
  return out;
}

/** Der Teil einer Wartezeit, der auf den angezeigten Tag fällt (Minuten seit Mitternacht), sonst null. */
export function ghostOnDay(g: Ghost, day: Date): { start: number; end: number } | null {
  const d0 = startOfDay(day).getTime();
  const d1 = startOfDay(addDays(day, 1)).getTime();
  const s = Math.max(g.from.getTime(), d0);
  const e = Math.min(g.to.getTime(), d1);
  return e > s
    ? { start: Math.round((s - d0) / 60_000), end: Math.round((e - d0) / 60_000) }
    : null;
}

/** Sichtbarer Stundenbereich: Standard 7–20 Uhr, erweitert um Produktivzeit und Termine. */
export function visibleHours(
  days: Date[],
  tasks: Task[],
  hours: WorkHours,
): { from: number; to: number } {
  let from = 7 * 60;
  let to = 20 * 60;
  for (const d of days) {
    const wh = hours[dayKeyOf(d)];
    if (wh) {
      from = Math.min(from, timeToMin(wh.from)!);
      to = Math.max(to, timeToMin(wh.to)!);
    }
    for (const b of blocksForDay(tasks, d)) {
      from = Math.min(from, b.start);
      to = Math.max(to, b.end);
    }
  }
  return { from: Math.floor(from / 60), to: Math.min(24, Math.ceil(to / 60)) };
}

// ---------------------------------------------------------------- Druck
export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

/** Kopfzeile fürs Drucken: «KW 49 · 1. Dezember bis 7. Dezember 2026» (Montag bis Sonntag) */
export function weekHeader(monday: Date): string {
  const sunday = addDays(monday, 6);
  const { week } = isoWeek(monday);
  const day = (d: Date) => `${d.getDate()}. ${MONTH_NAMES[d.getMonth()]}`;
  const from =
    monday.getFullYear() === sunday.getFullYear()
      ? day(monday)
      : `${day(monday)} ${monday.getFullYear()}`;
  return `KW ${week} · ${from} bis ${day(sunday)} ${sunday.getFullYear()}`;
}

// ---------------------------------------------------------------- Anzeige
/**
 * Titel im Kalender: Bei Teilen einer mehrteiligen Aufgabe («Wäsche waschen: Wäsche aufhängen») nur der Schritt,
 * nicht der Titel der Gesamtaufgabe.
 */
export function calendarTitle(t: { title: string; plan_group?: string | null }): string {
  if (!t.plan_group) return t.title;
  const i = t.title.indexOf(': ');
  return i > 0 && i + 2 < t.title.length ? t.title.slice(i + 2) : t.title;
}

/**
 * Grösste Schriftgrösse (pt) zwischen min und max, bei der der Text in das Rechteck passt (Schätzung mit
 * durchschnittlicher Zeichenbreite und Zeilenumbruch). Passt er auch bei min nicht, wird min geliefert.
 */
export function fitFontPt(
  text: string,
  widthPt: number,
  heightPt: number,
  min = 5,
  max = 9,
): number {
  for (let size = max; size > min; size -= 0.25) {
    const charsPerLine = Math.max(1, Math.floor(widthPt / (size * 0.56)));
    const words = text.split(/\s+/).filter(Boolean);
    let lines = 1;
    let used = 0;
    for (const w of words) {
      const len = Math.min(w.length, charsPerLine);
      const extra = Math.ceil(w.length / charsPerLine) - 1;
      if (used === 0) used = len;
      else if (used + 1 + len <= charsPerLine) used += 1 + len;
      else {
        lines++;
        used = len;
      }
      lines += extra;
    }
    if (lines * size * 1.15 <= heightPt) return size;
  }
  return min;
}
