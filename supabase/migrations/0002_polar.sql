-- Swap Stripe for Polar. bids has zero rows in production at time of writing, so this
-- is a clean rename — no backfill needed.

alter table bids rename column stripe_session_id to polar_checkout_id;
alter table bids add column polar_order_id text;
