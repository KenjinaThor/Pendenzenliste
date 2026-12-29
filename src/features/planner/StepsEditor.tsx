import type { PlanStep } from '../../lib/types';

/** Feste Startzeit und Schritte (Aufwand / Wartezeit) einer Vorlage für den Wochenplaner. */
export function StepsEditor({
  steps,
  setSteps,
  fixed,
  setFixed,
}: {
  steps: PlanStep[];
  setSteps: (f: (s: PlanStep[]) => PlanStep[]) => void;
  fixed: string;
  setFixed: (v: string) => void;
}) {
  const patch = (i: number, p: Partial<PlanStep>) =>
    setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <>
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
    </>
  );
}
