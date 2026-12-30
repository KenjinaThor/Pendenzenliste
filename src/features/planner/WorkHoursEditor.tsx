import { DAY_KEYS, DAY_LABEL, type DayKey, type WorkHours } from '../../lib/planner';

const time = 'h-11 w-28 rounded-xl border border-slate-300 bg-white px-2 text-base text-slate-900';

/** Produktive Zeit pro Wochentag (optional), ähnlich den Betriebszeiten in Outlook. */
export function WorkHoursEditor({
  hours,
  onChange,
}: {
  hours: WorkHours;
  onChange: (h: WorkHours) => void;
}) {
  function toggle(k: DayKey, on: boolean) {
    const next = { ...hours };
    if (on) next[k] = { from: '09:00', to: '17:00' };
    else delete next[k];
    onChange(next);
  }
  function set(k: DayKey, part: 'from' | 'to', value: string) {
    const cur = hours[k];
    if (!cur || !value) return;
    onChange({ ...hours, [k]: { ...cur, [part]: value } });
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Lege fest, wann du pro Wochentag produktiv bist. Diese Zeit wird im Wochenplan
        hervorgehoben, der Rest ist abgedunkelt. Die Angabe ist optional.
      </p>
      {DAY_KEYS.map((k) => {
        const h = hours[k];
        return (
          <div
            key={k}
            className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm dark:bg-slate-800"
          >
            <label className="flex w-36 items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={Boolean(h)}
                onChange={(e) => toggle(k, e.target.checked)}
                className="h-5 w-5 accent-indigo-600"
              />
              {DAY_LABEL[k]}
            </label>
            {h ? (
              <span className="flex items-center gap-2">
                <input
                  type="time"
                  aria-label={`${DAY_LABEL[k]} von`}
                  value={h.from}
                  onChange={(e) => set(k, 'from', e.target.value)}
                  className={time}
                />
                –
                <input
                  type="time"
                  aria-label={`${DAY_LABEL[k]} bis`}
                  value={h.to}
                  onChange={(e) => set(k, 'to', e.target.value)}
                  className={time}
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">Uhr</span>
              </span>
            ) : (
              <span className="text-sm text-slate-600 dark:text-slate-400">nicht festgelegt</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
