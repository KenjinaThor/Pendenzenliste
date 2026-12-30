import { useMemo, useState } from 'react';
import { PageHeader } from '../../components/PageHeader';
import { useSnackbar } from '../../components/Snackbar';
import { useLists, useSetDone, useTasks } from '../../lib/api';
import { formatDay } from '../../lib/dates';
import { usePermissions } from '../sharing/usePermissions';
import { useEditor } from '../tasks/EditorContext';
import { isDone } from '../../lib/views';

const PAGE = 50;

/** Erledigte Pendenzen (neueste zuerst): versehentlich Abgehaktes lässt sich hier wieder öffnen. */
export function DonePage() {
  const { data: tasks = [], isPending } = useTasks();
  const { data: lists = [] } = useLists();
  const setDone = useSetDone();
  const perms = usePermissions();
  const snackbar = useSnackbar();
  const { openTask } = useEditor();
  const [shown, setShown] = useState(PAGE);

  const done = useMemo(
    () =>
      tasks
        .filter(isDone)
        .sort((a, b) =>
          (b.completed_at ?? b.updated_at).localeCompare(a.completed_at ?? a.updated_at),
        ),
    [tasks],
  );
  const now = new Date();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="✅ Erledigt"
        subtitle="Aus Versehen abgehakt? Mit «Wieder öffnen» ist die Pendenz zurück."
      />
      {isPending ? (
        <p className="px-4 py-12 text-center text-slate-600 dark:text-slate-400">Lade …</p>
      ) : done.length === 0 ? (
        <p className="px-4 py-12 text-center text-slate-600 dark:text-slate-400">
          Noch nichts erledigt.
        </p>
      ) : (
        <ul className="flex flex-col gap-2 px-4 pb-4">
          {done.slice(0, shown).map((t) => {
            const list = lists.find((l) => l.id === t.list_id);
            return (
              <li
                key={t.id}
                className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm dark:bg-slate-800"
              >
                <button
                  onClick={() => openTask(t.id)}
                  className="min-w-0 flex-1 text-left"
                  aria-label={`${t.title} öffnen`}
                >
                  <span className="block truncate text-slate-700 line-through dark:text-slate-300">
                    {t.title}
                  </span>
                  <span className="block truncate text-xs text-slate-600 dark:text-slate-400">
                    {t.completed_at && `Erledigt ${formatDay(new Date(t.completed_at), now)}`}
                    {list && ` · ${list.emoji} ${list.name}`}
                  </span>
                </button>
                {perms.canEdit(t.list_id) && (
                  <button
                    onClick={() => {
                      setDone(t, false);
                      snackbar({ text: `«${t.title}» wieder geöffnet` });
                    }}
                    aria-label={`${t.title} wieder öffnen`}
                    className="shrink-0 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium dark:bg-slate-700"
                  >
                    ↩️ Wieder öffnen
                  </button>
                )}
              </li>
            );
          })}
          {done.length > shown && (
            <li>
              <button
                onClick={() => setShown((n) => n + PAGE)}
                className="h-11 w-full rounded-xl bg-slate-100 text-sm font-medium dark:bg-slate-700"
              >
                Ältere anzeigen ({done.length - shown})
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
