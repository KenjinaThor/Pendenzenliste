-- Phase 13: Gemeinsame Vorlagen (Standardaufgaben). Eine Vorlage kann einer Liste zugeordnet werden und ist dann für
-- alle Mitglieder dieser Liste sichtbar; Bearbeiten dürfen Mitglieder mit der Rolle «editor» oder «owner».
-- Ohne Liste bleibt die Vorlage privat. Dieses Skript darf mehrfach laufen.
alter table public.templates add column if not exists list_id uuid references public.lists (id) on delete cascade;
create index if not exists templates_list_idx on public.templates (list_id);

drop policy if exists templates_all on public.templates;
drop policy if exists templates_select on public.templates;
drop policy if exists templates_insert on public.templates;
drop policy if exists templates_update on public.templates;
drop policy if exists templates_delete on public.templates;

create policy templates_select on public.templates for select to authenticated
  using (owner_id = auth.uid() or (list_id is not null and public.is_list_member(list_id, 'viewer')));
create policy templates_insert on public.templates for insert to authenticated
  with check (owner_id = auth.uid() and (list_id is null or public.is_list_member(list_id, 'editor')));
create policy templates_update on public.templates for update to authenticated
  using (owner_id = auth.uid() or (list_id is not null and public.is_list_member(list_id, 'editor')))
  with check (list_id is null and owner_id = auth.uid() or (list_id is not null and public.is_list_member(list_id, 'editor')));
create policy templates_delete on public.templates for delete to authenticated
  using (owner_id = auth.uid() or (list_id is not null and public.is_list_member(list_id, 'editor')));

notify pgrst, 'reload schema';
