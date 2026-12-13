-- TAK · YKS Study OS — Supabase şeması
-- Supabase Dashboard › SQL Editor › New query → bu dosyanın tamamını yapıştır → Run.
-- Tekrar çalıştırmak güvenlidir (idempotent).
--
-- Model: her kullanıcı yalnız kendi satırlarını görür ve yazar (RLS).
-- Uygulama her kaydı (cevap, tekrar, not, video, deneme…) ayrı bir "belge" olarak tutar;
-- cihazlar arası birleştirme belge başına "son yazan kazanır" (updated_at, istemci ms) ile yapılır.

create table if not exists public.tak_docs (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  col         text        not null,
  id          text        not null,
  data        jsonb,
  deleted     boolean     not null default false,
  updated_at  bigint      not null,                         -- istemci zamanı (ms), LWW için
  server_at   timestamptz not null default clock_timestamp(), -- artımlı çekme imleci
  primary key (user_id, col, id),
  constraint tak_docs_col_chk  check (col in ('answers','review','kazanim','videos','watched','notes','hints','denemeler','activity','profile')),
  constraint tak_docs_id_chk   check (char_length(id) between 1 and 200),
  constraint tak_docs_size_chk check (data is null or pg_column_size(data) <= 65536),
  constraint tak_docs_del_chk  check (deleted or data is not null)
);

create index if not exists tak_docs_pull_idx on public.tak_docs (user_id, server_at);

-- Eski bir yazımın yenisini ezmesini engelle (son yazan kazanır) ve imleci ilerlet.
create or replace function public.tak_docs_lww()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null;                       -- daha eski değişiklik: satırı olduğu gibi bırak
    end if;
    new.user_id := old.user_id;          -- sahiplik değiştirilemez
  end if;
  new.server_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists tak_docs_lww on public.tak_docs;
create trigger tak_docs_lww
  before insert or update on public.tak_docs
  for each row execute function public.tak_docs_lww();

-- Satır düzeyi güvenlik
alter table public.tak_docs enable row level security;
alter table public.tak_docs force row level security;

drop policy if exists tak_docs_select on public.tak_docs;
drop policy if exists tak_docs_insert on public.tak_docs;
drop policy if exists tak_docs_update on public.tak_docs;
drop policy if exists tak_docs_delete on public.tak_docs;

create policy tak_docs_select on public.tak_docs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy tak_docs_insert on public.tak_docs for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy tak_docs_update on public.tak_docs for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy tak_docs_delete on public.tak_docs for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Yetkiler: anonim erişim yok, yalnız giriş yapmış kullanıcı
revoke all on public.tak_docs from anon;
grant select, insert, update, delete on public.tak_docs to authenticated;

-- Canlı senkron (Realtime): PC'de yaptığın değişiklik telefona anında düşer
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tak_docs') then
    execute 'alter publication supabase_realtime add table public.tak_docs';
  end if;
end $$;
