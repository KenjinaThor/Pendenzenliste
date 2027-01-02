import { useState } from 'react';
import { useDeleteTemplate, useTemplates } from '../../lib/api';
import { formatMinutes, planOf, waitMinutes, workMinutes } from '../../lib/planner';
import type { Template } from '../../lib/types';
import { TemplateEditor } from '../templates/TemplatesPage';
import { useTemplateAccess } from '../templates/useTemplateAccess';

/** Verwaltung der Standardaufgaben (Vorlagen mit Schritten) für den Wochenplaner. */
export function StandardTasks({ onPlan }: { onPlan: (templateId: string) => void }) {
  const { data = [], isPending } = useTemplates();
  const del = useDeleteTemplate();
  const access = useTemplateAccess();
  const [editing, setEditing] = useState<Template | 'new' | null>(null);
  const standards = data;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Das sind deine Vorlagen: Aufgaben mit Dauer, optional mehrteilig (Aufwand, Wartezeit,
          Aufwand …).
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
          Noch keine Vorlagen. Lege zum Beispiel «Wäsche waschen» an.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {standards.map((t) => {
            const p = planOf(t.payload);
            return (
              <li key={t.id} className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
                <p className="font-medium">{t.name}</p>
                {access.sharedLabel(t) && (
                  <p className="text-xs text-indigo-700 dark:text-indigo-300">
                    {access.sharedLabel(t)}
                  </p>
                )}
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
                  {access.canEdit(t) && (
                    <>
                      <button
                        onClick={() => setEditing(t)}
                        className="h-10 rounded-xl bg-slate-100 px-4 text-sm font-medium dark:bg-slate-700"
                      >
                        Bearbeiten
                      </button>
                      <button
                        onClick={() =>
                          window.confirm(`Vorlage «${t.name}» löschen?`) && del.mutate(t.id)
                        }
                        aria-label={`Vorlage ${t.name} löschen`}
                        className="h-10 rounded-xl px-3 text-sm font-medium text-red-700 dark:text-red-300"
                      >
                        Löschen
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <TemplateEditor
          template={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
