-- Tests: gemeinsame Vorlagen (templates.list_id)
\set ON_ERROR_STOP on

insert into auth.users (id, email, raw_user_meta_data) values
  ('d1111111-0000-0000-0000-00000000000a', 'dora@x.ch', '{"full_name":"Dora"}'),
  ('d2222222-0000-0000-0000-00000000000b', 'emil@x.ch', '{"full_name":"Emil"}'),
  ('d3333333-0000-0000-0000-00000000000c', 'fritz@x.ch', '{"full_name":"Fritz"}');
\set dora '\'d1111111-0000-0000-0000-00000000000a\''
\set emil '\'d2222222-0000-0000-0000-00000000000b\''
\set fritz '\'d3333333-0000-0000-0000-00000000000c\''

set role authenticated;
select set_config('request.jwt.claim.sub', :dora, false), set_config('request.jwt.claim.email', 'dora@x.ch', false) \gset
insert into public.lists (name) values ('Haushalt') returning id as list \gset
insert into public.list_members (list_id, user_id, role) values (:'list', :emil, 'editor');
insert into public.templates (name, payload) values ('Privat', '{}') returning id as tpriv \gset
insert into public.templates (name, payload, list_id) values ('Gemeinsam', '{"title":"Wäsche"}', :'list') returning id as tshared \gset

select set_config('request.jwt.claim.sub', :emil, false), set_config('request.jwt.claim.email', 'emil@x.ch', false) \gset
select test.ok('Mitglied sieht die gemeinsame Vorlage', (select count(*) from public.templates where id = :'tshared') = 1);
select test.ok('Mitglied sieht die private Vorlage nicht', (select count(*) from public.templates where id = :'tpriv') = 0);
update public.templates set name = 'Gemeinsam (Emil)' where id = :'tshared';
select test.ok('Editor darf die gemeinsame Vorlage bearbeiten', (select name from public.templates where id = :'tshared') = 'Gemeinsam (Emil)');
select test.ok('Editor darf die private Vorlage nicht ändern', test.rows(format('update public.templates set name = ''x'' where id = %L', :'tpriv')) = 0);
insert into public.templates (name, payload, list_id) values ('Von Emil', '{}', :'list') returning id as temil \gset
select test.ok('Editor darf gemeinsame Vorlagen anlegen', (select count(*) from public.templates where id = :'temil') = 1);

select set_config('request.jwt.claim.sub', :fritz, false), set_config('request.jwt.claim.email', 'fritz@x.ch', false) \gset
select test.ok('Fremde sehen keine Vorlagen', (select count(*) from public.templates) = 0);
select test.ok('Fremde können nicht in fremde Liste schreiben',
  test.throws(format('insert into public.templates (name, payload, list_id) values (''x'', ''{}'', %L)', :'list')));
select test.ok('Fremde können nichts löschen', test.rows(format('delete from public.templates where id = %L', :'tshared')) = 0);

-- Viewer darf lesen, aber nicht ändern
select set_config('request.jwt.claim.sub', :dora, false), set_config('request.jwt.claim.email', 'dora@x.ch', false) \gset
insert into public.list_members (list_id, user_id, role) values (:'list', :fritz, 'viewer');
select set_config('request.jwt.claim.sub', :fritz, false), set_config('request.jwt.claim.email', 'fritz@x.ch', false) \gset
select test.ok('Viewer sieht gemeinsame Vorlagen', (select count(*) from public.templates) = 2);
select test.ok('Viewer darf sie nicht ändern', test.rows(format('update public.templates set name = ''x'' where id = %L', :'tshared')) = 0);
select test.ok('Viewer darf sie nicht löschen', test.rows(format('delete from public.templates where id = %L', :'tshared')) = 0);

-- Emil darf eine Vorlage nicht in eine fremde Liste verschieben
select set_config('request.jwt.claim.sub', :emil, false), set_config('request.jwt.claim.email', 'emil@x.ch', false) \gset
insert into public.lists (name) values ('Emils Liste') returning id as elist \gset
update public.templates set list_id = :'elist' where id = :'temil';
select test.ok('Vorlage lässt sich in eine eigene Liste verschieben', (select list_id = :'elist'::uuid from public.templates where id = :'temil'));

-- Wird die Liste gelöscht, verschwinden ihre Vorlagen
select set_config('request.jwt.claim.sub', :dora, false), set_config('request.jwt.claim.email', 'dora@x.ch', false) \gset
reset role;
delete from public.lists where id = :'list';
select test.ok('Vorlagen einer gelöschten Liste werden mitgelöscht', (select count(*) from public.templates where id = :'tshared') = 0);
