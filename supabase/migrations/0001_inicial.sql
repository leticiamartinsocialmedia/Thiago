-- Organizador: cada linha é um registro (espaço, menu, demanda, nota...) de uma única pessoa.
create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  col text not null check (col in ('settings','spaces','menus','items','notes','reminders','files')),
  pos integer not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.records enable row level security;
revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;

create policy "records: só o dono" on public.records for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Avisa os outros aparelhos da mesma conta quando algo muda.
alter publication supabase_realtime add table public.records;

-- Anexos: área privada, uma pasta por pessoa, até 25 MB por arquivo.
insert into storage.buckets (id, name, public, file_size_limit)
values ('anexos', 'anexos', false, 26214400) on conflict (id) do nothing;

create policy "anexos: só o dono" on storage.objects for all to authenticated
  using (bucket_id = 'anexos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'anexos' and (storage.foldername(name))[1] = (select auth.uid())::text);
