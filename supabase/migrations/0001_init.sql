-- outbidoutbid.lol schema
-- Ranks are never stored. Compute them from amount_cents desc, created_at asc.

create extension if not exists pgcrypto;

create table listings (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('url','handle')),
  target        text not null unique,
  title         text,
  description   text,
  favicon_url   text,
  amount_cents  int not null check (amount_cents >= 500),
  status        text not null default 'pending'
                check (status in ('pending','live','removed','refunded')),
  edit_token    uuid not null default gen_random_uuid(),
  email         text,
  clicks        int not null default 0,
  created_at    timestamptz not null default now(),
  last_bid_at   timestamptz not null default now()
);
create index if not exists listings_rank_idx on listings (status, amount_cents desc, created_at asc);
create unique index if not exists listings_edit_token_idx on listings (edit_token);

create table bids (                    -- immutable, one row per successful payment
  id                uuid primary key default gen_random_uuid(),
  listing_id        uuid references listings(id),
  amount_cents      int not null,
  beat_threshold    boolean not null default false,   -- did this bid claim the hero
  threshold_at_bid  int,                              -- their #1 at that moment
  stripe_session_id text unique not null,
  created_at        timestamptz not null default now()
);
create index if not exists bids_listing_idx on bids (listing_id);

create table outbid_snapshots (        -- their #1, every 5 minutes
  id           bigserial primary key,
  amount_cents int not null,
  target       text,
  source       text not null default 'scrape' check (source in ('scrape','manual')),
  captured_at  timestamptz not null default now()
);
create index if not exists outbid_snapshots_captured_idx on outbid_snapshots (captured_at desc);

create table reigns (                  -- hero slot history, for the trophy page
  id            uuid primary key default gen_random_uuid(),
  listing_id    uuid references listings(id),
  amount_cents  int not null,
  started_at    timestamptz not null default now(),
  ended_at      timestamptz,
  ended_reason  text check (ended_reason in ('outbid_by_user','outbid_by_outbidlol'))
);
create index if not exists reigns_active_idx on reigns (ended_at) where ended_at is null;

create table config (
  id                    int primary key default 1,
  manual_top_cents      int,             -- override when the scrape breaks
  absurd_ceiling_cents  int not null default 250000,
  tracker_enabled       boolean not null default true,
  last_scrape_ok        boolean not null default true,
  last_scrape_at        timestamptz,
  last_scrape_error     text,
  check (id = 1)
);
insert into config (id, manual_top_cents, absurd_ceiling_cents, tracker_enabled)
values (1, null, 250000, true)
on conflict (id) do nothing;

-- Row Level Security: public read of live listings & public data, writes only via service role.
alter table listings enable row level security;
alter table bids enable row level security;
alter table outbid_snapshots enable row level security;
alter table reigns enable row level security;
alter table config enable row level security;

create policy "public read live listings" on listings
  for select using (status = 'live');

create policy "public read snapshots" on outbid_snapshots
  for select using (true);

create policy "public read reigns" on reigns
  for select using (true);

create policy "public read config" on config
  for select using (true);

-- bids: no public read policy (amounts are visible via listings.amount_cents instead);
-- service role bypasses RLS for all writes and for admin/stats reads.

-- Realtime
alter publication supabase_realtime add table listings;
alter publication supabase_realtime add table outbid_snapshots;
alter publication supabase_realtime add table config;
alter publication supabase_realtime add table reigns;
