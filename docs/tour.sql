-- Welcome tour: shown once to new accounts. Accounts that already exist are marked as seen.
alter table kredo."User" add column if not exists "tourSeenAt" timestamp(3);
update kredo."User" set "tourSeenAt" = now() where "tourSeenAt" is null and "workType" is not null;
