alter table kredo."User" add column if not exists "ratingAskedAt" timestamp(3);
create table if not exists kredo."Rating"("userId" text primary key references kredo."User"(id) on delete cascade, stars int not null check (stars between 1 and 5), comment text, wish text, "mayShow" boolean not null default false, approved boolean not null default false, "updatedAt" timestamp(3) not null default (now() at time zone 'utc'));
alter table kredo."Rating" enable row level security;
do $$ begin
  if exists(select 1 from pg_roles where rolname='kredo_app') then
    grant select,insert,update,delete on kredo."Rating" to kredo_app;
    drop policy if exists kredo_app_all on kredo."Rating";
    create policy kredo_app_all on kredo."Rating" for all to kredo_app using (true) with check (true);
  end if;
end $$;
