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

-- ——— الهوية الشخصية والثقافية (2026-12-12) ———
-- تاريخ الميلاد (يُخفى عن العرض إن شاء العضو) وتاريخ الانضمام إلى مَرقوم
alter table public.profiles add column if not exists birthdate date
  check (birthdate is null or birthdate >= date '1900-01-01');
alter table public.profiles add column if not exists hide_birthdate boolean not null default false;
alter table public.profiles add column if not exists joined_at timestamptz;
update public.profiles p set joined_at = u.created_at from auth.users u where u.id = p.id and p.joined_at is null;
alter table public.profiles alter column joined_at set default now();

-- الإعجاب بالأعلام ومواد العلوم: نوع «topic» واسم المادّة وقسمها محفوظة مع الإعجاب
alter table public.favorites drop constraint if exists favorites_kind_check;
alter table public.favorites add constraint favorites_kind_check check (kind in ('book', 'art', 'person', 'topic'));
alter table public.favorites add column if not exists title text check (title is null or char_length(title) <= 200);
alter table public.favorites add column if not exists section text check (section is null or char_length(section) <= 120);
alter table public.favorites add column if not exists section_href text check (section_href is null or char_length(section_href) <= 200);

-- كتبي: «أرغب في قراءته» و«أتممت قراءته» (و«أقرؤه حالياً» يُعرف من موضع القراءة)
create table if not exists public.book_status (
  user_id uuid not null references auth.users (id) on delete cascade,
  book text not null check (char_length(book) <= 120),
  status text not null check (status in ('want', 'finished')),
  updated_at timestamptz not null default now(),
  primary key (user_id, book)
);
alter table public.book_status enable row level security;
drop policy if exists "own book status" on public.book_status;
create policy "own book status" on public.book_status for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- «في مثل هذا اليوم»: من انضمّ ومن وُلد من الأعضاء في يوم معيّن (اسم العرض والصورة فقط، بلا سنة الميلاد)
create or replace function public.members_on_day(m int, d int)
returns table (id uuid, name text, avatar_url text, kind text, year int)
language sql stable security definer set search_path = '' as $$
  (select p.id, p.display_name, p.avatar_url, 'join'::text,
          extract(year from p.joined_at at time zone 'Asia/Riyadh')::int
     from public.profiles p
    where p.display_name <> '' and p.joined_at is not null
      and extract(month from p.joined_at at time zone 'Asia/Riyadh') = m
      and extract(day from p.joined_at at time zone 'Asia/Riyadh') = d
    order by p.joined_at limit 40)
  union all
  (select p.id, p.display_name, p.avatar_url, 'birth'::text, null::int
     from public.profiles p
    where p.display_name <> '' and p.birthdate is not null and not p.hide_birthdate
      and extract(month from p.birthdate) = m and extract(day from p.birthdate) = d
    limit 40);
$$;
revoke all on function public.members_on_day(int, int) from public;
grant execute on function public.members_on_day(int, int) to anon, authenticated;

-- الهوية الثقافية العامة لعضو: اسمه وصورته وانضمامه وميلاده (يوم وشهر، إن لم يُخفه) وأعلامه ومواضيعه المفضّلة
create or replace function public.member_public(uid uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', p.display_name,
    'avatar', p.avatar_url,
    'joined', p.joined_at,
    'birthday', case when p.hide_birthdate or p.birthdate is null then null else to_char(p.birthdate, 'MM-DD') end,
    -- الأعلام والمواضيع تظهر للأعضاء المسجَّلين فقط (قراره 12 ديسمبر)
    'likes', case when (select auth.uid()) is null then null else coalesce((
      select json_agg(json_build_object('kind', f.kind, 'slug', f.slug, 'title', f.title, 'section', f.section,
                                        'section_href', f.section_href, 'created_at', f.created_at) order by f.created_at desc)
        from public.favorites f where f.user_id = p.id and f.kind in ('person', 'topic')), '[]'::json) end
  )
  from public.profiles p where p.id = uid and p.display_name <> '';
$$;
revoke all on function public.member_public(uuid) from public;
grant execute on function public.member_public(uuid) to anon, authenticated;

-- ——— لقب العضو (2026-12-12): يختاره بدل «نبذة عنك»، ملوّناً أو بلا تلوين ———
alter table public.profiles add column if not exists title_id text not null default 'scholar'
  check (title_id in ('scholar', 'researcher', 'contemplative', 'connoisseur', 'passionate'));
alter table public.profiles add column if not exists title_plain boolean not null default false;

drop function if exists public.members_on_day(int, int);
create function public.members_on_day(m int, d int)
returns table (id uuid, name text, avatar_url text, kind text, year int, title_id text, title_plain boolean)
language sql stable security definer set search_path = '' as $$
  (select p.id, p.display_name, p.avatar_url, 'join'::text,
          extract(year from p.joined_at at time zone 'Asia/Riyadh')::int, p.title_id, p.title_plain
     from public.profiles p
    where p.display_name <> '' and p.joined_at is not null
      and extract(month from p.joined_at at time zone 'Asia/Riyadh') = m
      and extract(day from p.joined_at at time zone 'Asia/Riyadh') = d
    order by p.joined_at limit 40)
  union all
  (select p.id, p.display_name, p.avatar_url, 'birth'::text, null::int, p.title_id, p.title_plain
     from public.profiles p
    where p.display_name <> '' and p.birthdate is not null and not p.hide_birthdate
      and extract(month from p.birthdate) = m and extract(day from p.birthdate) = d
    limit 40);
$$;
revoke all on function public.members_on_day(int, int) from public;
grant execute on function public.members_on_day(int, int) to anon, authenticated;

create or replace function public.member_public(uid uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'name', p.display_name,
    'avatar', p.avatar_url,
    'joined', p.joined_at,
    'title', p.title_id,
    'title_plain', p.title_plain,
    'birthday', case when p.hide_birthdate or p.birthdate is null then null else to_char(p.birthdate, 'MM-DD') end,
    -- الأعلام والمواضيع تظهر للأعضاء المسجَّلين فقط
    'likes', case when (select auth.uid()) is null then null else coalesce((
      select json_agg(json_build_object('kind', f.kind, 'slug', f.slug, 'title', f.title, 'section', f.section,
                                        'section_href', f.section_href, 'created_at', f.created_at) order by f.created_at desc)
        from public.favorites f where f.user_id = p.id and f.kind in ('person', 'topic')), '[]'::json) end
  )
  from public.profiles p where p.id = uid and p.display_name <> '';
$$;
revoke all on function public.member_public(uuid) from public;
grant execute on function public.member_public(uuid) to anon, authenticated;

-- ——— شارات أصحاب المشاركات المنشورة (12 ديسمبر): لون اسم صاحب القصيدة/الخاطرة/اللوحة ———
-- يُستدعى من خادم الموقع فقط بمعرّفات أصحاب المشاركات، ولا يُرجع إلا الشارة ولونها
create or replace function public.member_badges(ids uuid[])
returns table (id uuid, title_id text, title_plain boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.title_id, p.title_plain from public.profiles p
   where p.id = any(ids[1:200]) and p.display_name <> '';
$$;
revoke all on function public.member_badges(uuid[]) from public;
grant execute on function public.member_badges(uuid[]) to anon, authenticated;

-- ——— إحصاءات الزوّار (18 ديسمبر): عدّ بلا كوكيز ولا عنوان IP ولا أي معرّف للزائر ———
-- كل صفّ = يوم + صفحة + مصدر الزيارة + نوع الجهاز + اللغة، ومعه عدد المشاهدات وعدد الزيارات (أول صفحة في الجلسة).
create table if not exists public.page_stats (
  day date not null,
  path text not null,
  ref text not null default '',
  device text not null default '',
  lang text not null default 'ar',
  views integer not null default 0,
  visits integer not null default 0,
  primary key (day, path, ref, device, lang)
);
alter table public.page_stats enable row level security;
-- لا سياسات: لا قراءة ولا كتابة مباشرة؛ الكتابة عبر track_view والقراءة للمالك عبر site_stats

create or replace function public.track_view(p_path text, p_ref text, p_device text, p_lang text, p_new_visit boolean)
returns void language sql volatile security definer set search_path = '' as $$
  insert into public.page_stats as s (day, path, ref, device, lang, views, visits)
  values ((now() at time zone 'Asia/Riyadh')::date, left(coalesce(p_path, '/'), 200), left(coalesce(p_ref, ''), 80),
          case when p_device in ('mobile', 'tablet', 'desktop') then p_device else '' end,
          case when p_lang = 'en' then 'en' else 'ar' end, 1, case when p_new_visit then 1 else 0 end)
  on conflict (day, path, ref, device, lang)
  do update set views = s.views + 1, visits = s.visits + excluded.visits;
$$;
revoke all on function public.track_view(text, text, text, text, boolean) from public;
grant execute on function public.track_view(text, text, text, text, boolean) to anon, authenticated;

-- ملخّص آخر N يوماً للمالك فقط (نفس المعرّف في src/lib/owners.ts)
create or replace function public.site_stats(p_days integer default 30)
returns json language plpgsql stable security definer set search_path = '' as $$
declare since date := (now() at time zone 'Asia/Riyadh')::date - greatest(1, least(p_days, 366)) + 1;
begin
  if (select auth.uid()) is distinct from 'd8e3c946-ad68-47b7-a2fa-0721795ecaa4'::uuid then
    raise exception 'not allowed';
  end if;
  return json_build_object(
    'days', coalesce((select json_agg(d order by d.day) from (select day, sum(views) views, sum(visits) visits from public.page_stats where day >= since group by day) d), '[]'::json),
    'pages', coalesce((select json_agg(d) from (select path, sum(views) views from public.page_stats where day >= since group by path order by 2 desc limit 30) d), '[]'::json),
    'refs', coalesce((select json_agg(d) from (select ref, sum(visits) visits from public.page_stats where day >= since and visits > 0 group by ref order by 2 desc limit 15) d), '[]'::json),
    'devices', coalesce((select json_agg(d) from (select device, sum(visits) visits from public.page_stats where day >= since and visits > 0 group by device order by 2 desc) d), '[]'::json),
    'langs', coalesce((select json_agg(d) from (select lang, sum(views) views from public.page_stats where day >= since group by lang order by 2 desc) d), '[]'::json)
  );
end $$;
revoke all on function public.site_stats(integer) from public;
grant execute on function public.site_stats(integer) to authenticated;

-- ——— سجلّ الزيارات (19 ديسمبر): مكان الزائر (دولة ومدينة من خدمة Netlify) وجهازه ونظامه ومتصفّحه ووقت الزيارة ———
-- بلا عنوان IP ولا كوكيز ولا معرّف للزائر: سطر واحد لكل زيارة (أول صفحة في الجلسة)، يُحذف بعد 400 يوم.
-- يكتبه netlify/functions/visit/visit.mjs عبر log_visit، ويقرؤه المالك فقط عبر site_stats.
create table if not exists public.visit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  path text not null default '/',
  ref text not null default '',
  device text not null default '',
  os text not null default '',
  browser text not null default '',
  lang text not null default 'ar',
  country text not null default '',
  city text not null default '',
  region text not null default '',
  tz text not null default ''
);
create index if not exists visit_log_at on public.visit_log (at desc);
alter table public.visit_log enable row level security;
-- لا سياسات: لا قراءة ولا كتابة مباشرة

create or replace function public.log_visit(p_path text, p_ref text, p_device text, p_os text, p_browser text,
                                            p_lang text, p_country text, p_city text, p_region text, p_tz text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  insert into public.visit_log (path, ref, device, os, browser, lang, country, city, region, tz)
  values (left(coalesce(p_path, '/'), 200), left(coalesce(p_ref, ''), 80),
          case when p_device in ('mobile', 'tablet', 'desktop') then p_device else '' end,
          left(coalesce(p_os, ''), 30), left(coalesce(p_browser, ''), 30),
          case when p_lang = 'en' then 'en' else 'ar' end,
          upper(left(coalesce(p_country, ''), 2)), left(coalesce(p_city, ''), 80),
          left(coalesce(p_region, ''), 80), left(coalesce(p_tz, ''), 60));
  if random() < 0.01 then
    delete from public.visit_log where at < now() - interval '400 days';
  end if;
end $$;
revoke all on function public.log_visit(text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.log_visit(text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- ملخّص المالك مع الأماكن والأنظمة والمتصفّحات وساعات الزيارة وآخر الزيارات
create or replace function public.site_stats(p_days integer default 30)
returns json language plpgsql stable security definer set search_path = '' as $$
declare
  since date := (now() at time zone 'Asia/Riyadh')::date - greatest(1, least(p_days, 366)) + 1;
  since_ts timestamptz := (since::timestamp at time zone 'Asia/Riyadh');
begin
  if (select auth.uid()) is distinct from 'd8e3c946-ad68-47b7-a2fa-0721795ecaa4'::uuid then
    raise exception 'not allowed';
  end if;
  return json_build_object(
    'days', coalesce((select json_agg(d order by d.day) from (select day, sum(views) views, sum(visits) visits from public.page_stats where day >= since group by day) d), '[]'::json),
    'pages', coalesce((select json_agg(d) from (select path, sum(views) views from public.page_stats where day >= since group by path order by 2 desc limit 30) d), '[]'::json),
    'refs', coalesce((select json_agg(d) from (select ref, sum(visits) visits from public.page_stats where day >= since and visits > 0 group by ref order by 2 desc limit 15) d), '[]'::json),
    'devices', coalesce((select json_agg(d) from (select device, sum(visits) visits from public.page_stats where day >= since and visits > 0 group by device order by 2 desc) d), '[]'::json),
    'langs', coalesce((select json_agg(d) from (select lang, sum(views) views from public.page_stats where day >= since group by lang order by 2 desc) d), '[]'::json),
    'countries', coalesce((select json_agg(d) from (select country, count(*) visits from public.visit_log where at >= since_ts group by country order by 2 desc limit 40) d), '[]'::json),
    'cities', coalesce((select json_agg(d) from (select city, country, count(*) visits from public.visit_log where at >= since_ts and city <> '' group by city, country order by 3 desc limit 40) d), '[]'::json),
    'os', coalesce((select json_agg(d) from (select os, count(*) visits from public.visit_log where at >= since_ts group by os order by 2 desc) d), '[]'::json),
    'browsers', coalesce((select json_agg(d) from (select browser, count(*) visits from public.visit_log where at >= since_ts group by browser order by 2 desc) d), '[]'::json),
    'hours', coalesce((select json_agg(d order by d.h) from (select extract(hour from at at time zone 'Asia/Riyadh')::int as h, count(*) visits from public.visit_log where at >= since_ts group by 1) d), '[]'::json),
    'recent', coalesce((select json_agg(d) from (select at, path, ref, device, os, browser, lang, country, city, region, tz from public.visit_log where at >= since_ts order by at desc limit 200) d), '[]'::json)
  );
end $$;
revoke all on function public.site_stats(integer) from public;
grant execute on function public.site_stats(integer) to authenticated;
