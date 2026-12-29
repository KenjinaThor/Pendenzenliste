import { EFFORT, effortLevel } from '../lib/effort';

/** Belastung wählen: Zahlen 1–5, eingefärbt von Grün (sehr leicht) bis Tiefviolett (extrem). */
export function EffortPicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const level = effortLevel(value);
  return (
    <div>
      <div role="group" aria-label="Belastung" className="grid grid-cols-6 gap-2">
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          className={`h-11 rounded-xl text-sm font-medium ${value === null ? 'bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-700'}`}
        >
          –
        </button>
        {EFFORT.map((e) => (
          <button
            type="button"
            key={e.value}
            aria-pressed={value === e.value}
            aria-label={`Belastung ${e.value}: ${e.label}`}
            onClick={() => onChange(e.value)}
            style={{ backgroundColor: e.bg, color: e.fg }}
            className={`h-11 rounded-xl text-base font-bold ${value === e.value ? 'ring-4 ring-slate-900 ring-offset-2 dark:ring-white' : 'opacity-70'}`}
          >
            {e.value}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
        {level ? `${level.value} – ${level.label}` : 'Keine Angabe'} (1 = sehr leicht, 5 = extreme
        Belastung)
      </p>
    </div>
  );
}

/** Kleine Anzeige der Belastung (farbiger Kreis mit Zahl) */
export function EffortBadge({ value }: { value: number | null | undefined }) {
  const level = effortLevel(value);
  if (!level) return null;
  return (
    <span
      title={`Belastung ${level.value}: ${level.label}`}
      aria-label={`Belastung ${level.value}: ${level.label}`}
      style={{ backgroundColor: level.bg, color: level.fg }}
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold"
    >
      {level.value}
    </span>
  );
}
