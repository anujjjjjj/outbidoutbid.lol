import type { HeroState, Listing } from "./types";

export interface DeriveHeroParams {
  thresholdCents: number;
  ceilingCents: number;
  /** The highest live listing, if any — hero derivation checks whether it beats the threshold. */
  topListing: Listing | null;
  lastEndedReign: { ended_reason: "outbid_by_user" | "outbid_by_outbidlol"; amount_cents: number; target: string } | null;
  /** outbid.lol's current #1, e.g. "trycodus.com" — null when we can't name it (manual override, no snapshot yet). */
  outbidLolTarget: string | null;
}

/** Pure function shared by the server (initial render) and the client (realtime updates). */
export function deriveHeroState(params: DeriveHeroParams): HeroState {
  const { thresholdCents, ceilingCents, topListing, lastEndedReign, outbidLolTarget } = params;
  const bidCents = thresholdCents + 100;

  if (topListing && topListing.amount_cents > thresholdCents) {
    return {
      kind: "held",
      thresholdCents,
      holder: topListing,
      leadCents: topListing.amount_cents - thresholdCents,
      bidCents: topListing.amount_cents + 100,
      outbidLolTarget,
    };
  }

  if (thresholdCents > ceilingCents) {
    return { kind: "absurd", thresholdCents, bidCents, outbidLolTarget };
  }

  if (lastEndedReign && lastEndedReign.ended_reason === "outbid_by_outbidlol") {
    return {
      kind: "reclaimed",
      thresholdCents,
      lastHolder: { target: lastEndedReign.target, amount_cents: lastEndedReign.amount_cents },
      bidCents,
      outbidLolTarget,
    };
  }

  return { kind: "empty", thresholdCents, bidCents, outbidLolTarget };
}
