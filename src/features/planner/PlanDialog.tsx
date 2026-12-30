import { useMemo, useState, type FormEvent } from 'react';
import { EffortPicker } from '../../components/EffortPicker';
import { Sheet } from '../../components/Sheet';
import { useCreateTask, useLists, useTasks, useTemplates, useUpdateTask } from '../../lib/api';
import {
  atTime,
  formatMinutes,
  planOf,
  planSegments,
  stepTitle,
  timeToMin,
} from '../../lib/planner';
import { formatTime } from '../../lib/dates';
import type { PlanStep, Template } from '../../lib/types';
import { useAppSettings } from '../settings/useAppSettings';
import { usePermissions } from '../sharing/usePermissions';

const input = 'h-12 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900';

function StandardForm({
  template,
  day,
  time,
  onClose,
}: {
  template: Template;
  day: string;
  time: string;
  onClose: () => void;
}) {
  const create = useCreateTask();
  const { data: lists = [] } = useLists();
  const perms = usePermissions();
  const { defaultListId } = useAppSettings();
  const plan = planOf(template.payload);
  // Beim Abrufen ist die feste Zeit nur ein Vorschlag und bleibt änderbar
  const [date, setDate] = useState(day);
  const [start, setStart] = useState(plan.fixed_time ?? time);
  const [steps, setSteps] = useState<PlanStep[]>(plan.steps);
  const writable = lists.filter((l) => perms.canEdit(l.id));
  const [listId, setListId] = useState(defaultListId ?? writable[0]?.id ?? '');

  const validStart = timeToMin(start) !== null && date !== '';
  const segments = useMemo(
    () => (validStart ? planSegments(steps, atTime(date, start)) : []),
    [steps, date, start, validStart],
  );
  const multi = steps.length > 1;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validStart || !listId) return;
    const group = multi ? crypto.randomUUID() : null;
    for (const seg of segments) {
      if (seg.step.kind !== 'work') continue;
      create({
        list_id: listId,
        title: stepTitle(template.name, seg.step, multi),
        notes_md: template.payload.notes_md,
        priority: template.payload.priority,
        effort: template.payload.effort ?? null,
        due_at: seg.start.toISOString(),
        due_all_day: false,
        duration_min: seg.step.minutes,
        ...(group ? { plan_group: group } : {}),
      });
    }
    onClose();
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 pt-2">
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm">
          Datum
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Beginn (Uhr)
          <input
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={input}
          />
        </label>
      </div>
      <ol className="flex flex-col gap-2">
        {steps.map((s, i) => (
          <li
            key={i}
            className="flex items-center gap-2 rounded-xl bg-slate-50 p-2 dark:bg-slate-900"
          >
            <span aria-hidden>{s.kind === 'work' ? '🛠️' : '⏳'}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {s.label || (s.kind === 'wait' ? 'Wartezeit' : template.name)}
              </p>
              {segments[i] && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {formatTime(segments[i].start)}–{formatTime(segments[i].end)} Uhr ·{' '}
                  {s.kind === 'wait' ? 'du bist frei' : 'Aufwand'}
                </p>
              )}
            </div>
            <input
              type="number"
              min={0}
              max={1440}
              step={5}
              inputMode="numeric"
              aria-label={`Minuten von Schritt ${i + 1}`}
              value={s.minutes}
              onChange={(e) =>
                setSteps((x) =>
                  x.map((y, j) =>
                    j === i ? { ...y, minutes: Math.max(1, Number(e.target.value) || 1) } : y,
                  ),
                )
              }
              className="h-11 w-20 rounded-xl border border-slate-300 bg-white px-2 text-slate-900"
            />
            <span className="text-sm">min</span>
          </li>
        ))}
      </ol>
      <label className="flex flex-col gap-1 text-sm">
        Liste
        <select
          value={listId}
          onChange={(e) => setListId(e.target.value)}
          className={input}
          aria-label="Liste"
        >
          {writable.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={!validStart || !listId}
        className="h-12 rounded-xl bg-brand-600 font-medium text-white disabled:opacity-60"
      >
        Einplanen
      </button>
    </form>
  );
}

function ExistingForm({ day, time, onClose }: { day: string; time: string; onClose: () => void }) {
  const { data: tasks = [] } = useTasks();
  const update = useUpdateTask();
  const open = tasks.filter((t) => t.status !== 'done');
  const [taskId, setTaskId] = useState(open[0]?.id ?? '');
  const [date, setDate] = useState(day);
  const [start, setStart] = useState(time);
  const [minutes, setMinutes] = useState(30);
  const task = open.find((t) => t.id === taskId);
  // Dauer der gewählten Pendenz übernehmen, sobald man eine andere wählt
  const [lastId, setLastId] = useState('');
  if (task && lastId !== task.id) {
    setLastId(task.id);
    setMinutes(task.duration_min ?? 30);
  }
  const ok = Boolean(task) && timeToMin(start) !== null && date !== '' && minutes > 0;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!task || !ok) return;
    update.mutate({
      id: task.id,
      patch: {
        due_at: atTime(date, start).toISOString(),
        due_all_day: false,
        duration_min: minutes,
      },
    });
    onClose();
  }

  if (open.length === 0)
    return <p className="py-6 text-center text-slate-600">Keine offenen Pendenzen vorhanden.</p>;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 pt-2">
      <label className="flex flex-col gap-1 text-sm">
        Pendenz
        <select
          value={taskId}
          onChange={(e) => setTaskId(e.target.value)}
          className={input}
          aria-label="Pendenz"
        >
          {open.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-3 flex flex-col gap-1 text-sm sm:col-span-1">
          Datum
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Beginn (Uhr)
          <input
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Dauer (min)
          <input
            type="number"
            min={0}
            max={1440}
            step={5}
            inputMode="numeric"
            value={minutes}
            onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))}
            className={input}
          />
        </label>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        Dauer: {formatMinutes(minutes || 0)}
      </p>
      <button
        disabled={!ok}
        className="h-12 rounded-xl bg-brand-600 font-medium text-white disabled:opacity-60"
      >
        Einplanen
      </button>
    </form>
  );
}

function OwnForm({ day, time, onClose }: { day: string; time: string; onClose: () => void }) {
  const create = useCreateTask();
  const { data: lists = [] } = useLists();
  const perms = usePermissions();
  const { defaultListId } = useAppSettings();
  const writable = lists.filter((l) => perms.canEdit(l.id));
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(day);
  const [start, setStart] = useState(time);
  const [minutes, setMinutes] = useState(30);
  const [effort, setEffort] = useState<number | null>(null);
  const [listId, setListId] = useState(defaultListId ?? writable[0]?.id ?? '');
  const ok =
    title.trim() !== '' && timeToMin(start) !== null && date !== '' && minutes > 0 && listId !== '';

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ok) return;
    create({
      list_id: listId,
      title: title.trim(),
      due_at: atTime(date, start).toISOString(),
      due_all_day: false,
      duration_min: minutes,
      effort,
    });
    onClose();
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 pt-2">
      <input
        autoFocus
        aria-label="Titel der Aufgabe"
        placeholder="Eigene Aufgabe (z. B. Mittagspause, Sport)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className={input}
      />
      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-3 flex flex-col gap-1 text-sm sm:col-span-1">
          Datum
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Beginn (Uhr)
          <input
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Dauer (min)
          <input
            type="number"
            min={0}
            max={1440}
            step={5}
            inputMode="numeric"
            value={minutes}
            onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))}
            className={input}
          />
        </label>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Belastung</p>
        <EffortPicker value={effort} onChange={setEffort} />
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Liste
        <select
          value={listId}
          onChange={(e) => setListId(e.target.value)}
          className={input}
          aria-label="Liste"
        >
          {writable.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={!ok}
        className="h-12 rounded-xl bg-brand-600 font-medium text-white disabled:opacity-60"
      >
        Einplanen
      </button>
    </form>
  );
}

/** «Einplanen»: eine Standardaufgabe (mit Schritten) oder eine vorhandene Pendenz in den Tag legen. */
export function PlanDialog({
  day,
  time,
  templateId,
  onClose,
}: {
  day: string;
  time: string;
  templateId?: string;
  onClose: () => void;
}) {
  const { data = [] } = useTemplates();
  const standards = data;
  const [kind, setKind] = useState<'standard' | 'existing' | 'own'>(
    templateId || standards.length > 0 ? 'standard' : 'existing',
  );
  const [chosen, setChosen] = useState(templateId ?? '');
  const template = standards.find((t) => t.id === (chosen || standards[0]?.id));

  return (
    <Sheet title="Einplanen" onClose={onClose}>
      <div className="flex flex-col gap-3 pt-2">
        <div role="group" aria-label="Was einplanen" className="grid grid-cols-3 gap-2">
          {(
            [
              ['standard', 'Standardaufgabe'],
              ['own', 'Eigene Aufgabe'],
              ['existing', 'Vorhandene Pendenz'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`h-11 rounded-xl text-sm font-medium ${kind === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {kind === 'standard' ? (
          standards.length === 0 ? (
            <p className="py-6 text-center text-slate-600 dark:text-slate-400">
              Noch keine Vorlagen. Lege sie im Reiter «Standardaufgaben» an.
            </p>
          ) : (
            <>
              <select
                aria-label="Standardaufgabe"
                value={template?.id}
                onChange={(e) => setChosen(e.target.value)}
                className={input}
              >
                {standards.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              {template && (
                <StandardForm
                  key={template.id}
                  template={template}
                  day={day}
                  time={time}
                  onClose={onClose}
                />
              )}
            </>
          )
        ) : kind === 'own' ? (
          <OwnForm day={day} time={time} onClose={onClose} />
        ) : (
          <ExistingForm day={day} time={time} onClose={onClose} />
        )}
      </div>
    </Sheet>
  );
}
