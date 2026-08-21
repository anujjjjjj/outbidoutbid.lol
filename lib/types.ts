export type ListingKind = "url" | "handle";
export type ListingStatus = "pending" | "live" | "removed" | "refunded";

export interface Listing {
  id: string;
  kind: ListingKind;
  target: string;
  title: string | null;
  description: string | null;
  favicon_url: string | null;
  amount_cents: number;
  status: ListingStatus;
  edit_token: string;
  email: string | null;
  clicks: number;
  created_at: string;
  last_bid_at: string;
}

export interface Bid {
  id: string;
  listing_id: string;
  amount_cents: number;
  beat_threshold: boolean;
  threshold_at_bid: number | null;
  polar_checkout_id: string;
  polar_order_id: string | null;
  created_at: string;
}

export interface OutbidSnapshot {
  id: number;
  amount_cents: number;
  target: string | null;
  source: "scrape" | "manual";
  captured_at: string;
}

export interface Reign {
  id: string;
  listing_id: string;
  amount_cents: number;
  started_at: string;
  ended_at: string | null;
  ended_reason: "outbid_by_user" | "outbid_by_outbidlol" | null;
}

export interface Config {
  id: number;
  manual_top_cents: number | null;
  absurd_ceiling_cents: number;
  tracker_enabled: boolean;
  last_scrape_ok: boolean;
  last_scrape_at: string | null;
  last_scrape_error: string | null;
}

export type HeroState =
  | { kind: "empty"; thresholdCents: number; bidCents: number; outbidLolTarget: string | null }
  | {
      kind: "held";
      thresholdCents: number;
      holder: Listing;
      leadCents: number;
      bidCents: number;
      outbidLolTarget: string | null;
    }
  | {
      kind: "reclaimed";
      thresholdCents: number;
      lastHolder: { target: string; amount_cents: number } | null;
      bidCents: number;
      outbidLolTarget: string | null;
    }
  | { kind: "absurd"; thresholdCents: number; bidCents: number; outbidLolTarget: string | null };
