import { supabaseAdmin } from "./supabase/server";
import { getAbsurdCeiling, getCurrentThreshold, type CurrentThreshold } from "./threshold";
import { deriveHeroState } from "./hero-pure";
import type { HeroState, Listing } from "./types";

export interface HeroBundle {
  state: HeroState;
  threshold: CurrentThreshold;
}

export async function computeHeroState(): Promise<HeroBundle> {
  const db = supabaseAdmin();
  const [threshold, ceiling] = await Promise.all([getCurrentThreshold(), getAbsurdCeiling()]);

  const { data: topListing } = await db
    .from("listings")
    .select("*")
    .eq("status", "live")
    .order("amount_cents", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle<Listing>();

  const { data: lastReign } = await db
    .from("reigns")
    .select("ended_reason, amount_cents, listing:listings(target)")
    .not("ended_at", "is", null)
    .order("ended_at", { ascending: false })
    .limit(1)
    .maybeSingle<{
      ended_reason: "outbid_by_user" | "outbid_by_outbidlol";
      amount_cents: number;
      listing: { target: string } | null;
    }>();

  const state = deriveHeroState({
    thresholdCents: threshold.cents,
    ceilingCents: ceiling,
    topListing: topListing ?? null,
    lastEndedReign: lastReign
      ? {
          ended_reason: lastReign.ended_reason,
          amount_cents: lastReign.amount_cents,
          target: lastReign.listing?.target ?? "someone",
        }
      : null,
    outbidLolTarget: threshold.target,
  });

  return { state, threshold };
}
