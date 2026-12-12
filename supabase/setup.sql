-- حسابات زوّار مَرقوم: الصق هذا الملف كاملاً في Supabase ← SQL Editor ← Run (مرة واحدة).
-- آمن لإعادة التشغيل: كل أمر يتجاهل ما سبق إنشاؤه.

-- ——— الملف الشخصي: اسم العرض والنبذة والصورة ———
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  bio text not null default '' check (char_length(bio) <= 300),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  updated_at timestamptz not null default now()
);

-- ——— المفضّلة: كتب (ولاحقاً لوحات وأعلام) ———
create table if not exists public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'book' check (kind in ('book', 'art', 'person')),
  slug text not null check (char_length(slug) <= 120),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, slug)
);

-- ——— موضع القراءة في كل كتاب (يتزامن بين الأجهزة) ———
create table if not exists public.reading (
  user_id uuid not null references auth.users (id) on delete cascade,
  book text not null check (char_length(book) <= 120),
  page_id text not null check (char_length(page_id) <= 40),
  seconds real not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, book)
);

alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.reading enable row level security;

-- كل عضو يرى ويعدّل صفوفه فقط
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists "own favorites" on public.favorites;
create policy "own favorites" on public.favorites for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "own reading" on public.reading;
create policy "own reading" on public.reading for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ملف شخصي تلقائي عند التسجيل، باسم قوقل/آبل إن وُجد
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60),
    left(new.raw_user_meta_data ->> 'avatar_url', 500)
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- حذف الحساب من صفحة «حسابي»: يحذف العضو نفسه فقط (والجداول أعلاه تُحذف معه؛ صورته تحذفها الصفحة قبلها)
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- ——— الصور الشخصية: حاوية عامة القراءة، وكل عضو يكتب في مجلده فقط ———
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

drop policy if exists "avatar insert own" on storage.objects;
create policy "avatar insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatar update own" on storage.objects;
create policy "avatar update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatar delete own" on storage.objects;
create policy "avatar delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatar select own" on storage.objects;
create policy "avatar select own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ——— فاصل القراءة (Sticky note) واقتباسات العضو (2026-12-12) ———
-- لون الفاصل على موضع القراءة: blue / pink / yellow / green
alter table public.reading add column if not exists color text
  check (color is null or color in ('blue', 'pink', 'yellow', 'green'));

-- الاقتباسات المظلَّلة: موضع النص داخل الصفحة (بالحروف) ولونه ونصّه
create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book text not null check (char_length(book) <= 120),
  page_id text not null check (char_length(page_id) <= 40),
  start_at int not null check (start_at >= 0),
  end_at int not null check (end_at > start_at),
  color text not null check (color in ('blue', 'pink', 'yellow', 'green')),
  quote text not null check (char_length(quote) <= 3000),
  created_at timestamptz not null default now()
);
create index if not exists highlights_user_book on public.highlights (user_id, book, page_id);
alter table public.highlights enable row level security;
drop policy if exists "own highlights" on public.highlights;
create policy "own highlights" on public.highlights for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
