-- Phase 12: Standardaufgaben (Vorlagen), gespeicherte Filter und Profil-Einstellungen live zwischen den Geräten
-- abgleichen. Dieses Skript darf mehrfach laufen.
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['templates', 'saved_filters', 'profiles'] loop
      begin
        execute format('alter publication supabase_realtime add table public.%I', t);
      exception when duplicate_object then null; -- bereits enthalten
      end;
    end loop;
  end if;
end $$;
