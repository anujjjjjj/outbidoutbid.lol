import { supabaseAdmin } from "./supabase/server";
import { sendDethronedByOutbidLolEmail, sendDethronedByUserEmail } from "./email";
import type { Listing, Reign } from "./types";

/** The currently open reign (if any), joined with its listing. */
export async function getActiveReign(): Promise<(Reign & { listing: Listing }) | null> {
  const db = supabaseAdmin();
  const { data } = await db
    .from("reigns")
    .select("*, listing:listings(*)")
    .is("ended_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle<Reign & { listing: Listing }>();
  return data ?? null;
}

/**
 * Called right after a winning bid is recorded (webhook) when that bid beats the
 * current threshold. Closes any prior open reign as outbid_by_user, emails the
 * dethroned holder, and opens a new reign for the winner.
 */
export async function claimHero(listing: Listing): Promise<void> {
  const db = supabaseAdmin();
  const previous = await getActiveReign();

  if (previous && previous.listing_id !== listing.id) {
    await db
      .from("reigns")
      .update({ ended_at: new Date().toISOString(), ended_reason: "outbid_by_user" })
      .eq("id", previous.id);

    if (previous.listing.email) {
      await sendDethronedByUserEmail({
        to: previous.listing.email,
        editToken: previous.listing.edit_token,
        newHolderTarget: listing.target,
        newHolderAmountCents: listing.amount_cents,
      });
    }
  }

  if (!previous || previous.listing_id !== listing.id) {
    await db.from("reigns").insert({
      listing_id: listing.id,
      amount_cents: listing.amount_cents,
    });
  }
}

/**
 * Called by the tracker after every snapshot. If outbid.lol's new #1 has climbed
 * past the current hero's amount, close the reign as outbid_by_outbidlol and email
 * the dethroned holder. This is what flips the site from State B to State C.
 */
export async function settleReignAgainstThreshold(newThresholdCents: number): Promise<void> {
  const db = supabaseAdmin();
  const active = await getActiveReign();
  if (!active) return;
  if (active.listing.amount_cents > newThresholdCents) return;

  const endedAt = new Date().toISOString();
  await db
    .from("reigns")
    .update({ ended_at: endedAt, ended_reason: "outbid_by_outbidlol" })
    .eq("id", active.id);

  if (active.listing.email) {
    await sendDethronedByOutbidLolEmail({
      to: active.listing.email,
      editToken: active.listing.edit_token,
      heroAmountCents: active.listing.amount_cents,
      outbidTopCents: newThresholdCents,
      startedAt: active.started_at,
      endedAt,
    });
  }
}
