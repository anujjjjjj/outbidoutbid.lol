# outbidoutbid.lol

A pay-to-rank leaderboard bolted to a hero slot that only unlocks when someone pays more than
outbid.lol's current #1. See the original brief for tone, copy, and design rules — this file is
setup only.

## Stack

Next.js App Router (Vercel) · Supabase (Postgres + Realtime) · Polar Checkout · Resend ·
Upstash Redis · Vemetric.

## First-time setup

1. **Supabase**
   - Create a project.
   - Run `supabase/migrations/0001_init.sql` against it (SQL editor, or `supabase db push`).
   - Copy the project URL + `service_role` key → `SUPABASE_URL` / `SUPABASE_SERVICE_KEY`.
   - Copy the project URL + `anon` key → `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - Realtime is enabled on `listings`, `outbid_snapshots`, `config`, `reigns` by the migration.

2. **Polar** (live mode — this is real money)
   - Create an organization at [polar.sh](https://polar.sh), then create an access token and set
     `POLAR_ACCESS_TOKEN`.
   - Run `npx tsx scripts/create-polar-product.ts` once — it creates the pay-what-you-want product
     every checkout attaches to (bids don't have a fixed price, so this is a one-time setup step,
     not something checkout creates on the fly). Paste the printed id into `POLAR_PRODUCT_ID`.
   - Add a webhook endpoint pointing at `/api/webhook`, subscribed to `order.paid`. Copy its
     signing secret into `POLAR_WEBHOOK_SECRET`.
   - Fulfilment happens **only** in the webhook, never on the success redirect — see
     `app/api/webhook/route.ts`. It's idempotent on `polar_checkout_id`, so Polar's retries are safe.
   - Set `POLAR_SERVER=sandbox` to test end-to-end against Polar's sandbox environment (and run the
     setup script once for sandbox too — product ids don't carry over) before switching to
     production. Polar's CLI (`polar listen http://localhost:3000/api/webhook`) can relay webhooks
     to your local dev server without deploying anything.
   - Read Polar's acceptable use policy and handle tax registrations before taking real payments —
     this codebase doesn't do either for you.

3. **Resend** — verify a sending domain, set `RESEND_API_KEY`. Without it, emails are skipped with
   a console warning rather than crashing checkout.

4. **Vemetric** — `NEXT_PUBLIC_VEMETRIC_TOKEN` for the client script, `NEXT_PUBLIC_VEMETRIC_PUBLIC_URL`
   for the public dashboard link in the header/footer/stats page. `VEMETRIC_API_KEY` +
   `VEMETRIC_PROJECT_ID` are optional and private — only needed if you want the header's "N online"
   count pulled live from Vemetric's REST API; without them the header just links to the dashboard.

5. **Upstash Redis** — `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`. Optional; rate limiting
   no-ops without it (fine locally, not fine in production).

6. **Admin** — set `ADMIN_PASSWORD`. `/admin` and `/api/admin/*` are gated by HTTP Basic Auth
   (`proxy.ts`), username `admin`.

7. **Cron** — set `CRON_SECRET` (as a Vercel env var) to any long random string. Vercel's Hobby
   plan only allows daily cron jobs, but the tracker needs 5-minute resolution, so
   `.github/workflows/track-cron.yml` pings `/api/cron/track` on a schedule instead of using
   `vercel.json`. It needs two things set on the GitHub repo: the `CRON_SECRET` secret (same
   value as the Vercel env var) and the `SITE_URL` variable (the deployed domain, e.g.
   `https://outbidoutbid.lol`) — `gh secret set CRON_SECRET` / `gh variable set SITE_URL` set
   these. If you upgrade to Vercel Pro later, you can switch back to a `vercel.json` crons entry
   instead.

Copy `.env.example` to `.env.local` and fill in the above for local development.

## How the three systems fit together

- **The tracker** (`lib/tracker.ts`, `app/api/cron/track/route.ts`) scrapes outbid.lol's public
  homepage every 5 minutes and writes `outbid_snapshots`. It never throws the site into a bad
  state: a failed scrape just logs the error and leaves the last good value serving. An admin can
  always override the live value via `config.manual_top_cents` (`/admin`).
- **The hero** (`lib/hero.ts`, `lib/hero-pure.ts`) is derived, not stored: it's whichever live
  listing has the highest amount above the current threshold. `lib/reign.ts` keeps `reigns` as an
  audit trail of who held it and how they lost it (`outbid_by_user` vs `outbid_by_outbidlol`).
- **The board** (`lib/board.ts`, `components/BoardTable.tsx`) is a plain ranked table, computed
  live from `listings` — rank is never stored, always `ORDER BY amount_cents desc, created_at asc`.

Everything reacts to Supabase Realtime: a new bid, a new tracker snapshot, or an admin override
all push through `components/HomeClient.tsx` without a page reload.

## Moderation

New listings land `pending` and are invisible on the board (and can't hold the hero) until
approved at `/admin`. Rejecting a listing issues a full Polar refund and marks it `refunded`.
Re-bidding an existing `live` listing doesn't require re-review; re-bidding a `removed` or
`refunded` one sends it back to `pending`.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev
```

The homepage degrades gracefully with no Supabase configured (falls back to the $1,008 reference
figure from the brief) so you can work on layout without live credentials, but nothing that reads
or writes real data works until Supabase is wired up.

## What this repo does not do for you

- Create the Supabase/Polar/Resend/Vemetric/Upstash accounts — those need your own live
  credentials, per the constraints in the brief (real money, live mode, no simulated infra).
- Business registration, Polar AUP review, or tax registrations.
