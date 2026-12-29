-- Phase 10: Wochenplaner. Dieses Skript darf mehrfach laufen.
-- plan_group verbindet die Teile einer mehrteiligen Aufgabe (z. B. «Wäsche waschen»), work_hours speichert
-- die produktive Zeit pro Wochentag.
alter table public.tasks add column if not exists plan_group text;
alter table public.profiles add column if not exists work_hours jsonb;
notify pgrst, 'reload schema';
