import { describe, expect, it } from 'vitest';
import {
  atTime,
  blocksForDay,
  calendarTitle,
  fitFontPt,
  dayKeyOf,
  formatMinutes,
  ghostOnDay,
  isoWeek,
  layoutBlocks,
  normalizePlan,
  normalizeWorkHours,
  planSegments,
  stepTitle,
  timeToMin,
  visibleHours,
  waitGhosts,
  weekHeader,
  workMinutes,
} from './planner';
import type { Task } from './types';

const make = (id: string, over: Partial<Task> = {}): Task => ({
  id,
  list_id: 'l',
  title: id,
  notes_md: '',
  due_at: null,
  due_all_day: false,
  duration_min: null,
  priority: 'medium',
  status: 'open',
  assignee_id: null,
  rrule: null,
  repeat_mode: 'fixed',
  repeat_after_days: null,
  focus_date: null,
  completed_at: null,
  deleted_at: null,
  position: 0,
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-01T00:00:00Z',
  subtasks: [],
  tags: [],
  ...over,
});
const at = (h: number, m = 0, day = 29) => new Date(2026, 11, day, h, m).toISOString();

describe('Zeit', () => {
  it('rechnet Zeiten', () => {
    expect(timeToMin('09:30')).toBe(570);
    expect(timeToMin('24:00')).toBeNull();
    expect(timeToMin('9:5')).toBeNull();
    expect(atTime('2026-12-29', '14:45').getHours()).toBe(14);
  });
  it('formatiert Dauer auf Deutsch', () => {
    expect(formatMinutes(150)).toBe('2 h 30 min');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
  });
  it('kennt die Kalenderwoche nach ISO 8601', () => {
    expect(isoWeek(new Date(2026, 11, 29))).toEqual({ week: 53, year: 2026 });
    expect(isoWeek(new Date(2027, 0, 3))).toEqual({ week: 53, year: 2026 });
    expect(isoWeek(new Date(2027, 0, 4))).toEqual({ week: 1, year: 2027 });
    expect(isoWeek(new Date(2025, 11, 29))).toEqual({ week: 1, year: 2026 });
  });
  it('Wochentag-Schlüssel beginnt am Montag', () => {
    expect(dayKeyOf(new Date(2026, 11, 28))).toBe('mo');
    expect(dayKeyOf(new Date(2026, 11, 27))).toBe('so');
  });
});

describe('Standardaufgaben', () => {
  const waesche = [
    { label: 'Wäsche in die Maschine', minutes: 10, kind: 'work' as const },
    { label: 'Waschen', minutes: 150, kind: 'wait' as const },
    { label: 'Wäsche aufhängen', minutes: 15, kind: 'work' as const },
  ];
  it('plant Aufwand, Wartezeit und Folgeschritt hintereinander', () => {
    const seg = planSegments(waesche, new Date(2026, 11, 29, 10, 0));
    expect(seg.map((s) => [s.step.kind, s.start.getHours() * 60 + s.start.getMinutes()])).toEqual([
      ['work', 600],
      ['wait', 610],
      ['work', 760],
    ]);
    expect(seg[2].end.getHours() * 60 + seg[2].end.getMinutes()).toBe(775);
    expect(workMinutes(waesche)).toBe(25);
  });
  it('Titel bei mehrteiligen Aufgaben', () => {
    expect(stepTitle('Wäsche waschen', waesche[2], true)).toBe('Wäsche waschen: Wäsche aufhängen');
    expect(stepTitle('Putzen', { label: 'Aufwand', minutes: 30, kind: 'work' }, false)).toBe(
      'Putzen',
    );
  });
  it('bereinigt gespeicherte Pläne', () => {
    expect(normalizePlan(undefined)).toBeUndefined();
    expect(normalizePlan({ steps: [{ minutes: 20, kind: 'wait' }] })).toBeUndefined(); // ohne Aufwand sinnlos
    expect(
      normalizePlan({
        steps: [{ label: ' A ', minutes: 20.4 }, { minutes: -5 }],
        fixed_time: '7:00',
      }),
    ).toEqual({ steps: [{ label: 'A', minutes: 20, kind: 'work' }], fixed_time: '07:00' });
    expect(normalizePlan({ steps: [{ minutes: 10 }], fixed_time: '07:00' })?.fixed_time).toBe(
      '07:00',
    );
  });
});

describe('Produktivzeit', () => {
  it('übernimmt nur gültige Zeitfenster', () => {
    expect(
      normalizeWorkHours({
        mo: { from: '09:00', to: '21:00' },
        di: { from: '18:00', to: '09:00' },
        mi: { from: 'x', to: '10:00' },
        so: null,
      }),
    ).toEqual({ mo: { from: '09:00', to: '21:00' } });
    expect(normalizeWorkHours(null)).toEqual({});
  });
});

describe('Raster', () => {
  const day = new Date(2026, 11, 29);
  it('nimmt nur Termine mit Uhrzeit dieses Tages, ohne Dauer gelten 30 Minuten', () => {
    const tasks = [
      make('a', { due_at: at(9), duration_min: 60 }),
      make('b', { due_at: at(14, 30) }),
      make('ganztag', { due_at: at(0), due_all_day: true }),
      make('anderer-tag', { due_at: at(9, 0, 30) }),
      make('papierkorb', { due_at: at(10), deleted_at: '2026-12-01T00:00:00Z' }),
    ];
    const b = blocksForDay(tasks, day);
    expect(b.map((x) => [x.task.id, x.start, x.end])).toEqual([
      ['a', 540, 600],
      ['b', 870, 900],
    ]);
  });
  it('ordnet überlappende Blöcke nebeneinander an', () => {
    const tasks = [
      make('a', { due_at: at(9), duration_min: 120 }),
      make('b', { due_at: at(10), duration_min: 30 }),
      make('c', { due_at: at(10, 15), duration_min: 30 }),
      make('d', { due_at: at(13), duration_min: 30 }),
    ];
    const l = layoutBlocks(blocksForDay(tasks, day));
    expect(l.get('a')).toEqual({ col: 0, cols: 3 });
    expect(l.get('b')).toEqual({ col: 1, cols: 3 });
    expect(l.get('c')).toEqual({ col: 2, cols: 3 });
    expect(l.get('d')).toEqual({ col: 0, cols: 1 });
  });
  it('zeigt die Wartezeit zwischen den Teilen einer mehrteiligen Aufgabe', () => {
    const tasks = [
      make('t1', {
        title: 'Wäsche waschen: In die Maschine',
        plan_group: 'g',
        due_at: at(10),
        duration_min: 10,
      }),
      make('t2', {
        title: 'Wäsche waschen: Aufhängen',
        plan_group: 'g',
        due_at: at(12, 40),
        duration_min: 15,
      }),
      make('einzeln', { due_at: at(11) }),
    ];
    const g = waitGhosts(tasks);
    expect(g).toHaveLength(1);
    expect(g[0].title).toBe('Wäsche waschen');
    expect(ghostOnDay(g[0], day)).toEqual({ start: 610, end: 760 });
    expect(ghostOnDay(g[0], new Date(2026, 11, 30))).toBeNull();
  });
  it('Wartezeit über Mitternacht wird pro Tag zugeschnitten', () => {
    const g = {
      group: 'g',
      title: 'x',
      from: new Date(2026, 11, 29, 22, 0),
      to: new Date(2026, 11, 30, 2, 0),
    };
    expect(ghostOnDay(g, new Date(2026, 11, 29))).toEqual({ start: 1320, end: 1440 });
    expect(ghostOnDay(g, new Date(2026, 11, 30))).toEqual({ start: 0, end: 120 });
  });
  it('sichtbare Stunden wachsen mit Produktivzeit und Terminen', () => {
    expect(visibleHours([day], [], {})).toEqual({ from: 7, to: 20 });
    expect(visibleHours([day], [], { di: { from: '06:00', to: '22:30' } })).toEqual({
      from: 6,
      to: 23,
    });
    expect(visibleHours([day], [make('x', { due_at: at(5, 15), duration_min: 30 })], {})).toEqual({
      from: 5,
      to: 20,
    });
  });
});

describe('Druck-Kopfzeile', () => {
  it('nennt KW sowie Montag und Sonntag', () => {
    expect(weekHeader(new Date(2026, 11, 7))).toBe('KW 50 · 7. Dezember bis 13. Dezember 2026');
    expect(weekHeader(new Date(2025, 11, 1))).toBe('KW 49 · 1. Dezember bis 7. Dezember 2025');
  });
  it('zeigt bei Jahreswechsel beide Jahre', () => {
    expect(weekHeader(new Date(2026, 11, 28))).toBe('KW 53 · 28. Dezember 2026 bis 3. Januar 2027');
  });
});

describe('Anzeige', () => {
  it('zeigt bei mehrteiligen Aufgaben nur den Schritt', () => {
    expect(calendarTitle({ title: 'Wäsche waschen: Wäsche aufhängen', plan_group: 'g' })).toBe(
      'Wäsche aufhängen',
    );
    expect(calendarTitle({ title: 'Wäsche waschen', plan_group: 'g' })).toBe('Wäsche waschen');
    expect(calendarTitle({ title: 'Mail: Antwort', plan_group: null })).toBe('Mail: Antwort');
  });
  it('wählt die Schrift so gross wie möglich, aber so klein wie nötig', () => {
    expect(fitFontPt('Zahnarzt', 100, 40)).toBe(9); // viel Platz
    const small = fitFontPt('Projektbericht Quartal abschliessen und versenden', 100, 24);
    expect(small).toBeLessThan(9);
    expect(small).toBeGreaterThanOrEqual(5);
    expect(fitFontPt('x'.repeat(400), 60, 10)).toBe(5); // nie unter dem Minimum
  });
});
