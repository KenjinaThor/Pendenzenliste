import { useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { useMyProfile, useTasks } from '../../lib/api';
import { weekDays, weekStart } from '../../lib/calendarGrid';
import { addDays, formatTime, startOfDay, toDateInput } from '../../lib/dates';
import { averageEffort, effortLevel } from '../../lib/effort';
import { holidaysFor } from '../../lib/holidays';
import {
  blocksForDay,
  calendarTitle,
  dayKeyOf,
  formatMinutes,
  ghostOnDay,
  isoWeek,
  layoutBlocks,
  minToTime,
  timeToMin,
  visibleHours,
  waitGhosts,
} from '../../lib/planner';
import { useAuth } from '../auth/AuthProvider';
import { useEditor } from '../tasks/EditorContext';
import { PlanDialog } from './PlanDialog';
import { isStandaloneApp, sharePlanPdf } from './planFile';
import { PrintWeek } from './PrintWeek';
import { StandardTasks } from './StandardTasks';
import { useWorkHours } from './useWorkHours';
import { WorkHoursEditor } from './WorkHoursEditor';

const HOUR_PX = 48;
const SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
type Tab = 'woche' | 'standard' | 'zeiten';
const TABS: { key: Tab; label: string }[] = [
  { key: 'woche', label: 'Woche' },
  { key: 'standard', label: 'Standardaufgaben' },
  { key: 'zeiten', label: 'Produktivzeit' },
];

const dm = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;

interface DialogState {
  day: string;
  time: string;
  templateId?: string;
}

/** Wochenplaner: Stundenplan der Woche (Schweizer Darstellung: Montag zuerst, 24 h, KW, Feiertage nach Kanton). */
export function PlannerPage() {
  const { data: tasks = [] } = useTasks();
  const { session } = useAuth();
  const { data: profile } = useMyProfile(session?.user.id);
  const { hours, save } = useWorkHours();
  const { openTask } = useEditor();
  const [tab, setTab] = useState<Tab>('woche');
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const days = weekDays(anchor);
  const today = toDateInput(new Date());
  const { week, year } = isoWeek(days[0]);
  const canton = profile?.canton ?? 'SG';
  const holidays = useMemo(() => {
    const years = new Set(days.map((d) => d.getFullYear()));
    return new Map([...years].flatMap((y) => [...holidaysFor(y, canton)]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, canton]);
  const ghosts = useMemo(() => waitGhosts(tasks), [tasks]);
  const range = visibleHours(days, tasks, hours);
  const gridHours = Array.from({ length: range.to - range.from }, (_, i) => range.from + i);
  const height = gridHours.length * HOUR_PX;

  const [pdfError, setPdfError] = useState('');
  async function sharePdf() {
    setPdfError('');
    try {
      await sharePlanPdf({ days, tasks, ghosts, hours, range, holidays });
    } catch (e) {
      setPdfError(e instanceof Error ? e.message : 'Das PDF konnte nicht erstellt werden.');
    }
  }

  const step = (n: number) => setAnchor((a) => weekStart(addDays(a, n * 7)));

  function openSlot(day: Date, e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = Math.round(((e.clientY - rect.top) / HOUR_PX) * 4) * 15 + range.from * 60;
    setDialog({ day: toDateInput(day), time: minToTime(Math.min(minutes, 23 * 60 + 45)) });
  }

  return (
    <section className="mx-auto max-w-6xl pb-6">
      <PageHeader
        title="🗓️ Wochenplaner"
        subtitle="Plane deine Pendenzen mit Dauer in den Tag."
        action={
          tab === 'woche' ? (
            <button
              onClick={() => setDialog({ day: today, time: '09:00' })}
              className="h-10 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white"
            >
              ＋ Einplanen
            </button>
          ) : undefined
        }
      />
      <div role="tablist" aria-label="Bereich" className="mx-4 mb-3 grid grid-cols-3 gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`h-10 rounded-xl text-sm font-medium ${tab === t.key ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-white'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'standard' && (
        <div className="px-4">
          <StandardTasks
            onPlan={(id) => setDialog({ day: today, time: '09:00', templateId: id })}
          />
        </div>
      )}
      {tab === 'zeiten' && (
        <div className="px-4">
          <WorkHoursEditor hours={hours} onChange={save} />
        </div>
      )}

      {tab === 'woche' && (
        <div className="px-2 md:px-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex gap-1">
              <button
                aria-label="Vorherige Woche"
                onClick={() => step(-1)}
                className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-700"
              >
                ‹
              </button>
              <button
                aria-label="Nächste Woche"
                onClick={() => step(1)}
                className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-700"
              >
                ›
              </button>
              <button
                onClick={() => setAnchor(startOfDay(new Date()))}
                className="h-10 rounded-xl bg-slate-100 px-3 text-sm font-medium dark:bg-slate-700"
              >
                Heute
              </button>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => {
                  // In der App auf dem Home-Bildschirm (iPhone/iPad) geht window.print() nicht: dann als PDF teilen
                  if (isStandaloneApp()) void sharePdf();
                  else window.print();
                }}
                className="h-10 rounded-xl bg-slate-100 px-3 text-sm font-medium dark:bg-slate-700"
              >
                🖨️ Drucken
              </button>
              <button
                onClick={() => void sharePdf()}
                aria-label="Wochenplan als PDF teilen oder speichern"
                className="h-10 rounded-xl bg-slate-100 px-3 text-sm font-medium dark:bg-slate-700"
              >
                📄 PDF
              </button>
            </div>
            <p className="text-sm font-semibold" aria-live="polite">
              KW {week}/{year} · {dm(days[0])}–{dm(days[6])}
              {days[6].getFullYear()}
            </p>
          </div>

          {pdfError && (
            <p role="alert" className="mb-2 rounded-lg bg-red-100 p-3 text-sm text-red-800">
              {pdfError}
            </p>
          )}
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm dark:bg-slate-800">
            <div className="min-w-[720px]">
              <div className="grid grid-cols-[3rem_repeat(7,1fr)] border-b border-slate-200 dark:border-slate-700">
                <div />
                {days.map((d, i) => {
                  const key = toDateInput(d);
                  const holiday = holidays.get(key);
                  const dayBlocks = blocksForDay(tasks, d).filter((b) => b.task.status !== 'done');
                  const minutes = dayBlocks.reduce((a, b) => a + (b.end - b.start), 0);
                  const avg = effortLevel(
                    Math.round(
                      averageEffort(
                        dayBlocks.map((b) => ({ effort: b.task.effort, minutes: b.end - b.start })),
                      ) ?? 0,
                    ),
                  );
                  return (
                    <div
                      key={key}
                      className={`px-1 py-1.5 text-center text-xs ${key === today ? 'font-bold text-indigo-700 dark:text-indigo-300' : ''}`}
                    >
                      <p>
                        {SHORT[i]} {d.getDate()}.
                      </p>
                      {minutes > 0 && (
                        <p
                          className="flex items-center justify-center gap-1 text-[10px] text-slate-700 dark:text-slate-300"
                          title={
                            avg ? `Durchschnittliche Belastung: ${avg.label}` : 'Geplante Zeit'
                          }
                        >
                          {avg && (
                            <span
                              aria-hidden
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: avg.bg }}
                            />
                          )}
                          {formatMinutes(minutes)}
                        </p>
                      )}
                      {holiday && (
                        <p
                          className="truncate text-[10px] font-medium text-red-800 dark:text-red-300"
                          title={holiday}
                        >
                          {holiday}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-[3rem_repeat(7,1fr)]">
                <div className="relative" style={{ height }}>
                  {gridHours.map((h) => (
                    <span
                      key={h}
                      className="absolute right-1 -translate-y-2 text-[10px] text-slate-600 dark:text-slate-400"
                      style={{ top: (h - range.from) * HOUR_PX }}
                    >
                      {String(h).padStart(2, '0')}:00
                    </span>
                  ))}
                </div>
                {days.map((d) => {
                  const key = toDateInput(d);
                  const wh = hours[dayKeyOf(d)];
                  const blocks = blocksForDay(tasks, d);
                  const layout = layoutBlocks(blocks);
                  const top = (min: number) => ((min - range.from * 60) / 60) * HOUR_PX;
                  return (
                    <div
                      key={key}
                      data-testid={`tag-${key}`}
                      onClick={(e) => openSlot(d, e)}
                      className={`relative cursor-pointer border-l border-slate-200 dark:border-slate-700 ${Object.keys(hours).length > 0 && !wh ? 'bg-slate-100 dark:bg-slate-900' : ''}`}
                      style={{ height }}
                    >
                      {wh && (
                        <>
                          <div
                            aria-hidden
                            className="absolute inset-x-0 top-0 bg-slate-200/70 dark:bg-slate-900/70"
                            style={{ height: Math.max(0, top(timeToMin(wh.from)!)) }}
                          />
                          <div
                            aria-hidden
                            className="absolute inset-x-0 bg-slate-200/70 dark:bg-slate-900/70"
                            style={{ top: top(timeToMin(wh.to)!), bottom: 0 }}
                          />
                        </>
                      )}
                      {gridHours.map((h) => (
                        <div
                          key={h}
                          aria-hidden
                          className="absolute inset-x-0 border-t border-slate-200 dark:border-slate-700"
                          style={{ top: (h - range.from) * HOUR_PX }}
                        />
                      ))}
                      {gridHours.map((h) => (
                        <div
                          key={`h${h}`}
                          aria-hidden
                          className="absolute inset-x-0 border-t border-slate-100 dark:border-slate-800"
                          style={{ top: (h - range.from) * HOUR_PX + HOUR_PX / 2 }}
                        />
                      ))}
                      {ghosts.map((g) => {
                        const part = ghostOnDay(g, d);
                        return part ? (
                          <div
                            key={`${g.group}-${part.start}`}
                            aria-label={`Wartezeit ${g.title}`}
                            className="pointer-events-none absolute inset-x-1 rounded-lg border border-dashed border-indigo-400 bg-indigo-50/60 px-1 text-[10px] text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-100"
                            style={{
                              top: top(part.start),
                              height: ((part.end - part.start) / 60) * HOUR_PX,
                            }}
                          >
                            ⏳ Wartezeit: du bist frei
                          </div>
                        ) : null;
                      })}
                      {blocks.map((b) => {
                        const pos = layout.get(b.task.id)!;
                        const done = b.task.status === 'done';
                        const level = effortLevel(b.task.effort);
                        return (
                          <button
                            key={b.task.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              openTask(b.task.id);
                            }}
                            title={`${b.task.title} (${formatTime(new Date(b.task.due_at!))} Uhr)`}
                            className={`absolute overflow-hidden rounded-lg border px-1 text-left text-[11px] leading-tight ${done ? 'border-slate-300 bg-slate-200 text-slate-700 line-through dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200' : 'border-slate-900/30 ' + (level ? '' : 'border-indigo-700 bg-indigo-600 text-white')}`}
                            style={{
                              ...(level && !done
                                ? { backgroundColor: level.bg, color: level.fg }
                                : {}),
                              top: top(b.start),
                              height: Math.max(18, ((b.end - b.start) / 60) * HOUR_PX - 1),
                              left: `calc(${(pos.col / pos.cols) * 100}% + 2px)`,
                              width: `calc(${100 / pos.cols}% - 4px)`,
                            }}
                          >
                            <span className="font-semibold">{calendarTitle(b.task)}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <p className="mt-2 px-1 text-xs text-slate-600 dark:text-slate-400">
            Tippe auf eine freie Stelle, um dort etwas einzuplanen. «Drucken» druckt die Woche auf
            A4 hochkant (der Plan steht dabei quer auf dem Blatt; im Druckdialog
            «Hintergrundgrafiken» einschalten, damit die Farben erscheinen). In der App auf dem
            Home-Bildschirm öffnet «Drucken» das Teilen-Menü, dort «Drucken» wählen; «📄 PDF» tut
            dasselbe immer. Abgedunkelt ist Zeit ausserhalb deiner Produktivzeit. Pendenzen ohne
            Dauer zählen 30 Minuten. Die Farbe zeigt die Belastung von grün (sehr leicht) bis
            tiefviolett (extrem), der Punkt über dem Tag die durchschnittliche Belastung.
          </p>
        </div>
      )}

      {tab === 'woche' && (
        <PrintWeek
          days={days}
          tasks={tasks}
          ghosts={ghosts}
          hours={hours}
          range={range}
          holidays={holidays}
        />
      )}
      {dialog && (
        <PlanDialog
          day={dialog.day}
          time={dialog.time}
          templateId={dialog.templateId}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}
