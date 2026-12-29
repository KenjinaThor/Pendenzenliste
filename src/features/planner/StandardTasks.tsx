import { useState, type FormEvent } from 'react';
import { Sheet } from '../../components/Sheet';
import { useDeleteTemplate, useSaveTemplate, useTemplates } from '../../lib/api';
import { formatMinutes, normalizePlan, waitMinutes, workMinutes } from '../../lib/planner';
import { PRIORITY_LABEL, type PlanStep, type Priority, type Template } from '../../lib/types';

const field = 'h-12 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900';

function StandardEditor({ template, onClose }: { template: Template | null; onClose: () => void }) {
  const save = useSaveTemplate();
  const plan = template?.payload.plan;
  const [name, setName] = useState(template?.name ?? '');
  const [priority, setPriority] = useState<Priority>(template?.payload.priority ?? 'medium');
  const [fixed, setFixed] = useState(plan?.fixed_time ?? '');
  const [steps, setSteps] = useState<PlanStep[]>(
    plan?.steps ?? [{ label: '', minutes: 30, kind: 'work' }],
  );

  const patch = (i: number, p: Partial<PlanStep>) =>
    setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const valid = normalizePlan({ steps, fixed_time: fixed || null });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !valid) return;
    await save.mutateAsync({
      id: template?.id,
      name: name.trim(),
      payload: {
        title: name.trim(),
        notes_md: '',
        priority,
        duration_min: workMinutes(valid.steps),
        tags: [],
        subtasks: [],
        plan: valid,
      },
    });
    onClose();
  }

  return (
    <Sheet
      title={template ? 'Standardaufgabe bearbeiten' : 'Neue Standardaufgabe'}
      onClose={onClose}
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3 pt-2">
        <input
          autoFocus
          aria-label="Name der Standardaufgabe"
          placeholder="Name (z. B. Wäsche waschen)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
          maxLength={80}
        />
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Priorität">
          {(['high', 'medium', 'low'] as Priority[]).map((p) => (
            <button
              type="button"
              key={p}
              aria-pressed={priority === p}
              onClick={() => setPriority(p)}
              className={`h-11 rounded-xl text-sm font-medium ${priority === p ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-700'}`}
            >
              {PRIORITY_LABEL[p]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3 text-sm">
          Feste Startzeit (optional)
          <input
            type="time"
            aria-label="Feste Startzeit"
            value={fixed}
            onChange={(e) => setFixed(e.target.value)}
            className="h-11 rounded-xl border border-slate-300 bg-white px-2 text-base text-slate-900"
          />
          {fixed && (
            <button
              type="button"
              onClick={() => setFixed('')}
              className="text-indigo-700 underline dark:text-indigo-300"
            >
              entfernen
            </button>
          )}
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Schritte</legend>
          {steps.map((s, i) => (
            <div
              key={i}
              className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2 dark:bg-slate-900"
            >
              <select
                aria-label={`Art von Schritt ${i + 1}`}
                value={s.kind}
                onChange={(e) => patch(i, { kind: e.target.value as PlanStep['kind'] })}
                className="h-11 rounded-xl border border-slate-300 bg-white px-2 text-slate-900"
              >
                <option value="work">🛠️ Aufwand</option>
                <option value="wait">⏳ Wartezeit</option>
              </select>
              <input
                aria-label={`Bezeichnung von Schritt ${i + 1}`}
                placeholder={s.kind === 'wait' ? 'z. B. Waschen' : 'z. B. Wäsche in die Maschine'}
                value={s.label}
                onChange={(e) => patch(i, { label: e.target.value })}
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-slate-900"
              />
              <input
                type="number"
                min={0}
                max={1440}
                step={5}
                inputMode="numeric"
                aria-label={`Minuten von Schritt ${i + 1}`}
                value={s.minutes}
                onChange={(e) => patch(i, { minutes: Math.max(0, Number(e.target.value) || 0) })}
                className="h-11 w-20 rounded-xl border border-slate-300 bg-white px-2 text-slate-900"
              />
              <span className="text-sm">min</span>
              {steps.length > 1 && (
                <button
                  type="button"
                  aria-label={`Schritt ${i + 1} entfernen`}
                  onClick={() => setSteps((x) => x.filter((_, j) => j !== i))}
                  className="h-11 rounded-xl px-2 text-red-700 dark:text-red-300"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSteps((s) => [...s, { label: '', minutes: 15, kind: 'work' }])}
              className="h-10 rounded-xl bg-slate-100 px-3 text-sm font-medium dark:bg-slate-700"
            >
              ＋ Aufwand
            </button>
            <button
              type="button"
              onClick={() => setSteps((s) => [...s, { label: '', minutes: 60, kind: 'wait' }])}
              className="h-10 rounded-xl bg-slate-100 px-3 text-sm font-medium dark:bg-slate-700"
            >
              ＋ Wartezeit
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Aufwand belegt deine Zeit. Während einer Wartezeit bleibst du frei für andere Aufgaben.
          </p>
        </fieldset>
        {!valid && (
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Mindestens ein Schritt «Aufwand» mit mehr als 0 Minuten ist nötig.
          </p>
        )}
        {save.error && (
          <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
            {(save.error as Error).message}
          </p>
        )}
        <button
          disabled={!name.trim() || !valid || save.isPending}
          className="h-12 rounded-xl bg-brand-600 font-medium text-white disabled:opacity-60"
        >
          Speichern
        </button>
      </form>
    </Sheet>
  );
}

/** Verwaltung der Standardaufgaben (Vorlagen mit Schritten) für den Wochenplaner. */
export function StandardTasks({ onPlan }: { onPlan: (templateId: string) => void }) {
  const { data = [], isPending } = useTemplates();
  const del = useDeleteTemplate();
  const [editing, setEditing] = useState<Template | 'new' | null>(null);
  const standards = data.filter((t) => t.payload.plan);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Wiederkehrende Aufgaben mit Dauer, optional mehrteilig (Aufwand, Wartezeit, Aufwand …).
        </p>
        <button
          onClick={() => setEditing('new')}
          className="h-10 shrink-0 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white"
        >
          ＋ Neu
        </button>
      </div>
      {isPending ? (
        <p className="py-8 text-center text-slate-600 dark:text-slate-400">Lade …</p>
      ) : standards.length === 0 ? (
        <p className="py-8 text-center text-slate-600 dark:text-slate-400">
          Noch keine Standardaufgaben. Lege zum Beispiel «Wäsche waschen» an.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {standards.map((t) => {
            const p = t.payload.plan!;
            return (
              <li key={t.id} className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Aufwand {formatMinutes(workMinutes(p.steps))}
                  {waitMinutes(p.steps) > 0 &&
                    ` · Wartezeit ${formatMinutes(waitMinutes(p.steps))}`}
                  {p.fixed_time && ` · fix um ${p.fixed_time} Uhr`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => onPlan(t.id)}
                    className="h-10 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white"
                  >
                    Einplanen
                  </button>
                  <button
                    onClick={() => setEditing(t)}
                    className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-medium dark:bg-slate-700"
                  >
                    Bearbeiten
                  </button>
                  <button
                    onClick={() =>
                      window.confirm(`Standardaufgabe «${t.name}» löschen?`) && del.mutate(t.id)
                    }
                    aria-label={`Standardaufgabe ${t.name} löschen`}
                    className="h-10 rounded-xl px-3 text-sm font-medium text-red-700 dark:text-red-300"
                  >
                    Löschen
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <StandardEditor
          template={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
