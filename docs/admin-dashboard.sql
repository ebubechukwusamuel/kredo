alter table kredo."User" add column if not exists "lastSeenAt" timestamp(3), add column if not exists "suspendedAt" timestamp(3);

create table if not exists kredo."Activity"(id text primary key default gen_random_uuid()::text, "userId" text, type text not null, detail text not null, "createdAt" timestamp(3) not null default (now() at time zone 'utc'));
create index if not exists "Activity_createdAt_idx" on kredo."Activity"("createdAt");
create index if not exists "Activity_userId_idx" on kredo."Activity"("userId");
create table if not exists kredo."AppError"(id text primary key default gen_random_uuid()::text, kind text not null, message text not null, "createdAt" timestamp(3) not null default (now() at time zone 'utc'));
create table if not exists kredo."Feedback"(id text primary key default gen_random_uuid()::text, "userId" text not null references kredo."User"(id) on delete cascade, message text not null, "createdAt" timestamp(3) not null default (now() at time zone 'utc'), "doneAt" timestamp(3));
create table if not exists kredo."Message"(id text primary key default gen_random_uuid()::text, "userId" text references kredo."User"(id) on delete cascade, title text not null, body text not null, "createdAt" timestamp(3) not null default (now() at time zone 'utc'));
create table if not exists kredo."MessageRead"("messageId" text not null references kredo."Message"(id) on delete cascade, "userId" text not null references kredo."User"(id) on delete cascade, primary key("messageId","userId"));

-- Records what happens, whichever part of the app did it. A failure here never blocks the action itself.
create or replace function kredo.log_activity() returns trigger language plpgsql security definer set search_path = kredo, pg_temp as $$
declare uid text; kind text; what text; n jsonb := to_jsonb(new); o jsonb := case when tg_op='UPDATE' then to_jsonb(old) else '{}'::jsonb end;
begin
  if tg_table_name = 'User' then uid := n->>'id'; kind := 'signup'; what := 'Created an account (' || (n->>'email') || ')';
  elsif tg_table_name = 'Payment' then
    select i."userId", ' on ' || i.number || ' (' || i.currency || ' ' || to_char((n->>'amount')::numeric,'FM999,999,999,990.00') || ')' into uid, what from "Invoice" i where i.id = n->>'invoiceId';
    if tg_op='UPDATE' and n->>'status' = o->>'status' then return new; end if;
    kind := 'payment';
    what := case n->>'status' when 'CONFIRMED' then 'Payment confirmed' when 'REJECTED' then 'Payment marked not found' else 'Client reported a payment' end || what;
  else
    uid := n->>'userId'; kind := lower(tg_table_name);
    if tg_table_name = 'ProjectRequest' then
      if tg_op='UPDATE' then return new; end if; kind := 'request'; what := 'New request from ' || (n->>'clientName');
    elsif tg_table_name = 'Client' then what := 'Added a client: ' || (n->>'name');
    else
      if tg_op='UPDATE' and n->>'status' = o->>'status' then return new; end if;
      what := case tg_table_name when 'Invoice' then 'Invoice ' || (n->>'number') when 'Proposal' then 'Proposal "' || (n->>'title') || '"' else 'Project "' || (n->>'name') || '"' end
        || case when tg_op='INSERT' then ' created' else ' is now ' || replace(lower(n->>'status'),'_',' ') end;
    end if;
  end if;
  insert into "Activity"("userId", type, detail) values (uid, kind, what);
  return new;
exception when others then return new;
end $$;
revoke all on function kredo.log_activity() from public;

do $$ declare t text; begin
  foreach t in array array['User','Client','Invoice','Payment','Proposal','Project','ProjectRequest'] loop
    execute format('drop trigger if exists activity on kredo.%I', t);
    execute format('create trigger activity after insert%s on kredo.%I for each row execute function kredo.log_activity()', case when t in ('User','Client','ProjectRequest') then '' else ' or update' end, t);
  end loop;
  foreach t in array array['Activity','AppError','Feedback','Message','MessageRead'] loop
    execute format('alter table kredo.%I enable row level security', t);
    if exists(select 1 from pg_roles where rolname='kredo_app') then
      execute format('grant select,insert,update,delete on kredo.%I to kredo_app', t);
      execute format('drop policy if exists kredo_app_all on kredo.%I', t);
      execute format('create policy kredo_app_all on kredo.%I for all to kredo_app using (true) with check (true)', t);
    end if;
  end loop;
end $$;

-- What happened before today
insert into kredo."Activity"("userId",type,detail,"createdAt")
select * from (
  select id,'signup','Created an account ('||email||')',"createdAt" from kredo."User"
  union all select "userId",'client','Added a client: '||name,"createdAt" from kredo."Client"
  union all select "userId",'invoice','Invoice '||number||' created',"createdAt" from kredo."Invoice"
  union all select "userId",'proposal','Proposal "'||title||'" created',"createdAt" from kredo."Proposal"
  union all select "userId",'request','New request from '||"clientName","createdAt" from kredo."ProjectRequest"
  union all select i."userId",'payment','Payment '||lower(p.status::text)||' on '||i.number,p."createdAt" from kredo."Payment" p join kredo."Invoice" i on i.id=p."invoiceId"
) x where not exists(select 1 from kredo."Activity");
